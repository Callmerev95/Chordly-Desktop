import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  browse: vi.fn(async () => []),
  gateways: vi.fn(async () => []),
  networkSignature: vi.fn(() => ''),
  onPower: vi.fn(),
  readFile: vi.fn(() => '{}'),
  writeFile: vi.fn(),
  mkdir: vi.fn(),
  rename: vi.fn(),
}));

vi.mock('electron', () => ({
  app: {
    getPath: vi.fn(() => '/tmp/chordly-test'),
    getVersion: vi.fn(() => '1.9.8'),
  },
  powerMonitor: { on: mocks.onPower },
  safeStorage: {
    isEncryptionAvailable: vi.fn(() => false),
    encryptString: vi.fn(() => Buffer.from('')),
    decryptString: vi.fn(() => ''),
  },
}));

vi.mock('node:fs', () => ({
  mkdirSync: mocks.mkdir,
  readFileSync: mocks.readFile,
  renameSync: mocks.rename,
  writeFileSync: mocks.writeFile,
}));

vi.mock('./discovery', () => ({
  browse: mocks.browse,
  gateways: mocks.gateways,
  networkSignature: mocks.networkSignature,
}));

vi.mock('./link', () => ({
  greet: vi.fn(),
  HandshakeError: class extends Error {},
  Link: class {},
}));

const { ConnectManager } = await import('./manager');

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Connect manager when Connect is disabled', () => {
  it('does not load storage, schedule timers, or start discovery', async () => {
    const manager = new ConnectManager(() => {});
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');

    manager.start();
    manager.set({ enabled: true, name: 'Desktop' });
    manager.rescan();
    await Promise.resolve();
    await Promise.resolve();

    expect(mocks.onPower).not.toHaveBeenCalled();
    expect(mocks.readFile).not.toHaveBeenCalled();
    expect(mocks.writeFile).not.toHaveBeenCalled();
    expect(mocks.mkdir).not.toHaveBeenCalled();
    expect(mocks.rename).not.toHaveBeenCalled();
    expect(mocks.browse).not.toHaveBeenCalled();
    expect(mocks.gateways).not.toHaveBeenCalled();
    expect(mocks.networkSignature).not.toHaveBeenCalled();
    expect(setIntervalSpy).not.toHaveBeenCalled();
    setIntervalSpy.mockRestore();
  });
});
