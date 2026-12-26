import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BridgeCallError,
  detectExtension,
  externalBridge,
  relayBridge,
} from './client';
import { BRIDGE_CHANNEL, BRIDGE_PROTOCOL, isBridgeRequest } from './protocol';

const origin = 'https://web-player.chordly.my.id';

function pingResult(browser: 'chromium' | 'firefox') {
  return { version: '0.4.4', protocol: BRIDGE_PROTOCOL, browser, capabilities: ['yt', 'yt.auth', 'lyrics'] };
}

class FakeTarget {
  location = { origin };
  posted: { data: any; origin: string }[] = [];
  private listeners = new Map<string, Set<(event: any) => void>>();

  addEventListener(type: string, listener: (event: any) => void) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: (event: any) => void) {
    this.listeners.get(type)?.delete(listener);
  }

  emit(event: any) {
    for (const listener of this.listeners.get(event.type) ?? []) listener(event);
  }

  postMessage(data: any, targetOrigin: string) {
    this.posted.push({ data, origin: targetOrigin });
    if (!isBridgeRequest(data)) return;
    queueMicrotask(() => {
      this.emit({
        type: 'message',
        source: this,
        origin,
        data: {
          channel: BRIDGE_CHANNEL,
          protocol: BRIDGE_PROTOCOL,
          direction: 'to-page',
          id: data.id,
          ok: true,
          result: data.method === 'ping' ? pingResult('firefox') : {},
        },
      });
    });
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('external bridge', () => {
  it('pings the pinned Chromium extension through chrome.runtime', async () => {
    const sendMessage = vi.fn((extensionId: string, message: any, callback: (response: unknown) => void) => {
      expect(extensionId).toBe('chordly-ext');
      callback({
        channel: BRIDGE_CHANNEL,
        protocol: BRIDGE_PROTOCOL,
        direction: 'to-page',
        id: message.id,
        ok: true,
        result: pingResult('chromium'),
      });
    });
    vi.stubGlobal('chrome', { runtime: { sendMessage } });
    const bridge = externalBridge('chordly-ext');
    expect(bridge?.transport).toBe('external');
    await expect(bridge!.call('ping', {})).resolves.toEqual(pingResult('chromium'));
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('rejects malformed answers and times out unanswered calls', async () => {
    vi.stubGlobal('chrome', {
      runtime: {
        sendMessage: (_id: string, _message: unknown, callback: (response: unknown) => void) => callback({ nope: true }),
      },
    });
    const bridge = externalBridge('chordly-ext')!;
    await expect(bridge.call('ping', {})).rejects.toMatchObject({ code: 'protocol' });

    vi.stubGlobal('chrome', { runtime: { sendMessage: vi.fn() } });
    const pendingBridge = externalBridge('chordly-ext')!;
    await expect(pendingBridge.call('ping', {}, { timeoutMs: 10 })).rejects.toMatchObject({
      name: 'BridgeCallError',
      code: 'timeout',
    });
    expect(new BridgeCallError('timeout', 'x')).toBeInstanceOf(Error);
  });
});

describe('Firefox relay bridge', () => {
  it('posts requests to its own origin and accepts the matching response', async () => {
    const target = new FakeTarget();
    const bridge = relayBridge(target as unknown as Window);
    await expect(bridge.call('ping', {})).resolves.toEqual(pingResult('firefox'));
    expect(bridge.transport).toBe('relay');
    expect(target.posted).toHaveLength(1);
    expect(target.posted[0]?.origin).toBe(origin);
    expect(target.posted[0]?.data).toMatchObject({
      channel: BRIDGE_CHANNEL,
      protocol: BRIDGE_PROTOCOL,
      direction: 'to-extension',
      method: 'ping',
    });
  });

  it('delivers events only from its own window and origin', () => {
    const target = new FakeTarget();
    const bridge = relayBridge(target as unknown as Window);
    const received: unknown[] = [];
    const stop = bridge.subscribe((event) => received.push(event));
    const payload = { event: 'yt.authState', data: { signedIn: true } };

    target.emit({ type: 'message', source: target, origin: 'https://example.com', data: { channel: BRIDGE_CHANNEL, direction: 'event', payload } });
    target.emit({ type: 'message', source: target, origin, data: { channel: BRIDGE_CHANNEL, direction: 'event', payload } });
    stop();

    expect(received).toEqual([payload]);
  });
});

describe('detectExtension', () => {
  it('finds the external extension first when Chromium exposes it', async () => {
    vi.stubGlobal('chrome', {
      runtime: {
        sendMessage: (_id: string, message: any, callback: (response: unknown) => void) =>
          callback({
            channel: BRIDGE_CHANNEL,
            protocol: BRIDGE_PROTOCOL,
            direction: 'to-page',
            id: message.id,
            ok: true,
            result: pingResult('chromium'),
          }),
      },
    });
    const found = await detectExtension({ chromiumExtensionId: 'chordly-ext', timeoutMs: 50 });
    expect(found?.bridge.transport).toBe('external');
    expect(found?.info).toEqual(pingResult('chromium'));
  });

  it('falls back to the relay transport', async () => {
    const target = new FakeTarget();
    vi.stubGlobal('window', target);
    const found = await detectExtension({ timeoutMs: 50 });
    expect(found?.bridge.transport).toBe('relay');
    expect(found?.info.browser).toBe('firefox');
  });
});
