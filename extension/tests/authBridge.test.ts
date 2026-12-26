import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BRIDGE_CHANNEL,
  BRIDGE_PROTOCOL,
  type BridgeRequest,
  type DiscordNowPlaying,
  type DiscordPresenceOptions,
} from '@chordly/shared/bridge';
import * as discord from '../lib/discord';
import { createDispatcher } from '../lib/dispatch';
import { grantedOrigins, lyricsFetch } from '../lib/lyricsFetch';
import * as spotify from '../lib/spotify';
import { isSessionCookie, signedFetch } from '../lib/ytAuth';
import { installBrowser } from './helpers';

const broadcast = vi.fn();

function request(method: string, params: Record<string, unknown> = {}, protocol = BRIDGE_PROTOCOL): BridgeRequest {
  return {
    channel: BRIDGE_CHANNEL,
    protocol,
    direction: 'to-extension',
    id: `test-${method}`,
    method,
    params,
  } as BridgeRequest;
}

function dispatcher() {
  return createDispatcher({
    version: '0.4.4',
    browser: 'chromium',
    capabilities: ['yt', 'yt.auth', 'yt.stats', 'lyrics', 'spotify'],
    broadcast,
  });
}

afterEach(() => {
  broadcast.mockReset();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('bridge handler selection', () => {
  it('reports the Chordly extension and protocol capabilities', async () => {
    const response = await dispatcher()(request('ping'));
    expect(response).toMatchObject({
      ok: true,
      result: {
        version: '0.4.4',
        protocol: BRIDGE_PROTOCOL,
        browser: 'chromium',
        capabilities: ['yt', 'yt.auth', 'yt.stats', 'lyrics', 'spotify'],
      },
    });
  });

  it('routes YouTube auth state/connect and broadcasts changes', async () => {
    const { browser } = installBrowser();
    const dispatch = dispatcher();

    const state = await dispatch(request('yt.authState', { refresh: false }));
    expect(state).toMatchObject({
      ok: true,
      result: { browserSignedIn: false, connected: true, signedIn: false, active: null },
    });

    const changed = await dispatch(request('yt.setConnected', { connected: false }));
    expect(changed).toMatchObject({ ok: true, result: { connected: false, signedIn: false } });
    expect(browser.storage.local.set).toHaveBeenCalledWith({ 'yt.prefs': { connected: false, selectedChannelId: null } });
    expect(broadcast).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'yt.authState', data: expect.objectContaining({ connected: false }) }),
    );
  });

  it('routes Spotify sign-in and auth state changes', async () => {
    const { browser } = installBrowser();
    const dispatch = dispatcher();

    const signIn = await dispatch(request('spotify.signIn'));
    expect(signIn).toEqual({
      ok: true,
      channel: BRIDGE_CHANNEL,
      protocol: BRIDGE_PROTOCOL,
      direction: 'to-page',
      id: 'test-spotify.signIn',
      result: {},
    });
    expect(browser.tabs.create).toHaveBeenCalledWith({
      url: 'https://accounts.spotify.com/login?continue=https%3A%2F%2Fopen.spotify.com%2F',
    });

    const changed = await dispatch(request('spotify.setConnected', { connected: false }));
    expect(changed).toMatchObject({ ok: true, result: { browserSignedIn: false, connected: false, signedIn: false } });
    expect(broadcast).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'spotify.authState', data: expect.objectContaining({ connected: false }) }),
    );
  });

  it('treats unknown methods and wrong protocols as bridge errors', async () => {
    const dispatch = dispatcher();
    await expect(dispatch(request('does.not.exist'))).resolves.toMatchObject({ ok: false, error: { code: 'unsupported' } });
    await expect(dispatch(request('ping', {}, 999))).resolves.toMatchObject({ ok: false, error: { code: 'protocol' } });
  });
});

describe('YouTube auth bridge', () => {
  it('signs requests with SAPISIDHASH and selected identity without exposing cookies', async () => {
    const { browser } = installBrowser({ cookies: { SAPISID: 'test-session-secret' } });
    const fetchMock = vi.fn(async () => new Response('{"ok":true}', { headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    await signedFetch(
      'https://music.youtube.com/youtubei/v1/account/account_menu?prettyPrint=false',
      { method: 'POST', headers: { Authorization: 'Bearer page', 'X-Goog-AuthUser': '0' } },
      { authUser: '3', pageId: 'brand-page' },
    );

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(url).toContain('music.youtube.com/youtubei/v1/account/account_menu');
    expect(headers.get('Authorization')).toMatch(/^SAPISIDHASH \d+_[0-9a-f]{40}$/);
    expect(headers.get('X-Goog-AuthUser')).toBe('3');
    expect(headers.get('X-Goog-PageId')).toBe('brand-page');
    expect(headers.get('X-Origin')).toBe('https://music.youtube.com');
    expect(headers.get('Cookie')).toBeNull();
    expect(init.credentials).toBe('include');
    expect(browser.declarativeNetRequest.updateSessionRules).toHaveBeenCalled();
  });

  it('refuses signed requests without a YouTube session and detects session cookies', async () => {
    installBrowser();
    await expect(
      signedFetch('https://music.youtube.com/youtubei/v1/browse', {}, { authUser: '0', pageId: null }),
    ).rejects.toMatchObject({ code: 'unauthenticated' });
    expect(isSessionCookie({ name: 'SAPISID', domain: '.youtube.com' })).toBe(true);
    expect(isSessionCookie({ name: 'SIDCC', domain: '.youtube.com' })).toBe(false);
    expect(isSessionCookie({ name: 'SAPISID', domain: '.example.com' })).toBe(false);
  });
});

describe('Spotify auth bridge', () => {
  it('keeps connection preference and recognises only the sp_dc cookie', async () => {
    const { browser } = installBrowser();
    expect(await spotify.authState()).toEqual({
      browserSignedIn: false,
      connected: true,
      signedIn: false,
      user: null,
      problem: null,
    });

    expect(await spotify.setConnected(false)).toMatchObject({ browserSignedIn: false, connected: false, signedIn: false });
    expect(browser.storage.local.set).toHaveBeenCalledWith({ 'spotify.prefs': { connected: false } });
    expect(spotify.isSessionCookie({ name: 'sp_dc', domain: '.spotify.com' })).toBe(true);
    expect(spotify.isSessionCookie({ name: 'sp_dc', domain: '.example.com' })).toBe(false);
    expect(spotify.isSessionCookie({ name: 'other', domain: '.spotify.com' })).toBe(false);
  });
});

describe('lyrics bridge', () => {
  it('refuses origins outside the allowlist and hosts without permission', async () => {
    installBrowser();
    await expect(lyricsFetch({ url: 'https://example.com/lyrics' })).rejects.toMatchObject({ code: 'forbidden' });
    await expect(lyricsFetch({ url: 'https://lrclib.net/api/get' })).rejects.toMatchObject({ code: 'permission' });
  });

  it('fetches an allowed, granted lyric host and reports only known grants', async () => {
    installBrowser({ grantedOrigins: ['https://lrclib.net'] });
    const fetchMock = vi.fn(async () =>
      new Response('{"lyrics":"ok"}', { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const response = await lyricsFetch({ url: 'https://lrclib.net/api/get' });
    expect(response).toMatchObject({ status: 200, body: '{"lyrics":"ok"}', bodyEncoding: 'text' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe('https://lrclib.net/api/get');
    expect(init.credentials).toBe('omit');
    expect(await grantedOrigins(['https://lrclib.net', 'https://genius.com', 'https://example.com'])).toEqual([
      'https://lrclib.net',
    ]);
  });
});

describe('Discord bridge', () => {
  it('opens the Chordly connect page and labels the presence as Chordly', async () => {
    const { browser } = installBrowser();
    await discord.openConnectPage();
    expect(browser.tabs.create).toHaveBeenCalledWith({
      url: 'chrome-extension://chordly-test/discord.html',
    });

    const track: DiscordNowPlaying = {
      videoId: 'video-id',
      title: 'Song',
      artist: 'Artist',
      album: null,
      artworkUrl: null,
      positionMs: 1000,
      durationMs: 180000,
      playbackRate: 1,
      audioQuality: null,
    };
    const options: DiscordPresenceOptions = {
      activityType: 'listening',
      status: 'online',
      useDetails: false,
      activityName: '',
      button1Text: '',
      button1Visible: true,
      button2Text: '',
      button2Visible: true,
    };
    const presence = await discord.buildPresence('test-token', track, options);
    const activity = presence.activities[0] as unknown as {
      name: string;
      buttons: string[];
      metadata: { button_urls: string[] };
      application_id: string;
    };
    expect(activity.name).toBe('Chordly');
    expect(activity.buttons).toEqual(['Listen on YouTube Music', 'Visit Chordly']);
    expect(activity.metadata.button_urls).toEqual([
      'https://music.youtube.com/watch?v=video-id',
      'https://github.com/Callmerev95/Chordly-Desktop',
    ]);
    expect(activity.application_id).toBe(discord.APPLICATION_ID);
  });
});
