import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LYRIC_ORIGINS } from '../lib/lyricHosts';
import { matchPatternsFor, PRODUCTION_ORIGIN } from '../site.config';

type Manifest = Record<string, any>;
type Config = {
  manifest: (context: { browser: 'chrome' | 'firefox' }) => Manifest;
  hooks: Record<string, (wxt: unknown, manifest: Manifest) => void>;
};

async function loadConfig() {
  return (await import('../wxt.config')).default as unknown as Config;
}

async function loadConfigFresh() {
  vi.resetModules();
  return loadConfig();
}

function pngSize(path: URL) {
  const bytes = readFileSync(path);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('extension manifest', () => {
  it('keeps the Chordly page identity and dev key consistent', async () => {
    const config = await loadConfigFresh();
    const chrome = config.manifest({ browser: 'chrome' });
    const firefox = config.manifest({ browser: 'firefox' });
    const publicKey = readFileSync(new URL('../dev-key/public-key.txt', import.meta.url), 'utf8').trim();
    const extensionId = readFileSync(new URL('../dev-key/extension-id.txt', import.meta.url), 'utf8').trim();
    const derivedId = [...createHash('sha256').update(Buffer.from(publicKey, 'base64')).digest('hex').slice(0, 32)]
      .map((char) => String.fromCharCode('a'.charCodeAt(0) + parseInt(char, 16)))
      .join('');

    expect(extensionId).toMatch(/^[a-p]{32}$/);
    expect(extensionId).toBe(derivedId);
    expect(chrome.key).toBe(publicKey);
    for (const manifest of [chrome, firefox]) {
      expect(manifest.name).toBe('Chordly');
      expect(manifest.description).toBe('Connects the Chordly web player to YouTube Music, Spotify and Discord.');
      expect(manifest.homepage_url).toBe(PRODUCTION_ORIGIN);
      for (const size of [16, 32, 48, 96, 128]) {
        expect(pngSize(new URL(`../public/icon/${size}.png`, import.meta.url))).toEqual({ width: size, height: size });
      }
      expect(manifest.permissions).toEqual(['storage', 'declarativeNetRequest', 'cookies', 'scripting']);
      expect(manifest.host_permissions).toEqual([
        'https://music.youtube.com/*',
        'https://www.youtube.com/*',
        'https://*.youtube.com/*',
        'https://*.googlevideo.com/*',
        'https://open.spotify.com/*',
        'https://accounts.spotify.com/*',
        'https://api-partner.spotify.com/*',
        'https://clienttoken.spotify.com/*',
        'https://open.spotifycdn.com/*',
        'https://web-player.chordly.my.id/*',
        'http://localhost/*',
      ]);
      expect(manifest.optional_host_permissions).toEqual([
        ...LYRIC_ORIGINS.map((origin) => `${origin}/*`),
        'https://discord.com/*',
      ]);
    }
  });

  it('allows only Chordly and dev origins for Chrome externally_connectable and Firefox relay', async () => {
    const config = await loadConfigFresh();
    const chrome = config.manifest({ browser: 'chrome' });
    const firefox = config.manifest({ browser: 'firefox' });
    const patterns = matchPatternsFor([PRODUCTION_ORIGIN, 'http://localhost:5173']);

    expect(chrome.externally_connectable).toEqual({ matches: patterns });
    expect(chrome.externally_connectable.matches).toEqual([
      'https://web-player.chordly.my.id/*',
      'http://localhost/*',
    ]);
    expect(firefox.externally_connectable).toBeUndefined();
    expect(firefox.browser_specific_settings.gecko).toEqual({
      id: 'extension@chordly.thevibehosting.com',
      strict_min_version: '128.0',
      data_collection_permissions: { required: ['none'] },
    });

    firefox.content_scripts = [{ matches: ['http://localhost/*'], js: ['content-scripts/relay.js'] }];
    config.hooks['build:manifestGenerated']!({}, firefox);
    expect(firefox.content_scripts[0].matches).toEqual(patterns);
  });

  it('leaves localhost, the dev key and Discord out of store builds', async () => {
    vi.stubEnv('BITCHORD_STORE_BUILD', '1');
    const config = await loadConfigFresh();
    const chrome = config.manifest({ browser: 'chrome' });
    const firefox = config.manifest({ browser: 'firefox' });

    expect(chrome.key).toBeUndefined();
    expect(chrome.permissions).toEqual(['storage', 'declarativeNetRequest', 'cookies']);
    expect(chrome.host_permissions).not.toContain('http://localhost/*');
    expect(chrome.externally_connectable).toEqual({
      matches: matchPatternsFor([PRODUCTION_ORIGIN]),
    });
    expect(chrome.optional_host_permissions).not.toContain('https://discord.com/*');
    expect(firefox.optional_host_permissions).not.toContain('https://discord.com/*');
    expect((config as unknown as { filterEntrypoints?: string[] }).filterEntrypoints).toEqual([
      'background',
      'popup',
      'grant',
      'relay',
    ]);
  });
});
