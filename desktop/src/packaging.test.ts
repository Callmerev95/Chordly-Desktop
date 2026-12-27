import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MODELS, modelAssetName } from './modelFiles';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('desktop packaging', () => {
  it('keeps Chordly identity and all three OS targets', () => {
    const builder = read('desktop/electron-builder.yml');
    expect(builder).toContain('appId: com.callmerev95.chordly');
    expect(builder).toContain('productName: Chordly');
    expect(builder).toContain('artifactName: ${productName}-${version}-${os}-${arch}.${ext}');
    expect(builder).toMatch(/target: dmg\s+arch: \[arm64, x64\]/);
    expect(builder).toMatch(/target: nsis\s+arch: \[x64\]/);
    expect(builder).toMatch(/target: AppImage\s+arch: \[x64\]/);
    expect(builder).toMatch(/target: deb\s+arch: \[x64\]/);
  });

  it('uploads Chordly-named installers and keeps model assets in checksums', () => {
    const checks = read('.github/workflows/checks.yml');
    const desktop = read('.github/workflows/desktop.yml');

    expect(checks).toContain('VITE_PARTY_SERVER_URL: https://chordly-party.thevibehosting.com');
    expect(checks).not.toContain('party.example.com');
    expect(desktop).not.toContain('party.example.com');
    expect(desktop).not.toContain('BitChord-');
    expect(desktop).toContain('os: macos-26-intel');
    expect(desktop).toContain('name: Chordly-${{ matrix.name }}');
    expect(desktop).toContain('name: Chordly-Models');
    expect(desktop).toContain('pattern: Chordly-*');
    expect(desktop).toContain('model_*.onnx');
    expect(desktop).toContain('desktop/model-assets.json');
    expect(desktop).not.toContain('gh release create');
    expect(desktop).not.toContain('gh release edit');
  });

  it('keeps the release workflow fail-closed and least-privilege', () => {
    const checks = read('.github/workflows/checks.yml');
    const desktop = read('.github/workflows/desktop.yml');

    expect(checks).toContain('permissions:\n  contents: read');
    expect(desktop).toContain('permissions:\n  contents: read');
    expect(desktop).toContain('Check the release settings');
    expect(desktop).toContain('exit $missing');
    expect(desktop).toContain('secrets.VITE_PARTY_SERVER_URL || vars.VITE_PARTY_SERVER_URL');
    expect(desktop).toContain('secrets.BITCHORD_ADDON_AUTH_URL');
    expect(desktop).toContain('secrets.LASTFM_API_KEY');
    expect(desktop).toContain('secrets.LASTFM_SECRET');
    const releaseCheck = desktop.match(/- name: Check the release settings[\s\S]*?exit \$missing/)?.[0] ?? '';
    expect(releaseCheck).toContain('if [ -z "$PARTY" ]');
    expect(releaseCheck).toContain('if [ -z "$AUTH" ]');
    expect(releaseCheck).not.toMatch(/if \[ -z "\$LASTFM_KEY" \].*missing=1/);
    expect(desktop).toContain("if: github.event_name == 'release'");
    expect(desktop).toContain('--publish never');
    expect(desktop).not.toContain('pull_request_target');
    expect(desktop.match(/contents: write/g)).toHaveLength(1);
    expect(desktop).toContain('name: Attach release assets');
  });

  it('pins Chordly endpoints, package identity and shipped runtime branding', () => {
    const pkg = JSON.parse(read('desktop/package.json')) as { name: string; version: string; productName: string };
    expect(pkg.name).toBe('@chordly/desktop');
    expect(pkg.version).toBe('1.9.8');
    expect(pkg.productName).toBe('Chordly');

    const update = read('desktop/src/updateRelease.ts');
    expect(update).toContain("export const UPDATE_REPO = 'Callmerev95/Chordly-Desktop'");
    expect(read('desktop/src/models.ts')).toContain(
      'https://github.com/Callmerev95/Chordly-Desktop/releases/latest/download/',
    );
    expect(read('app/src/party/invite.ts')).toContain(
      "export const INVITE_ORIGIN = 'https://chordly-party.thevibehosting.com'",
    );
    expect(read('extension/site.config.ts')).toContain(
      "export const PRODUCTION_ORIGIN = 'https://web-player.chordly.my.id'",
    );
    expect(read('app/src/styles/global.css')).toContain("font-family: 'Chordly SF Pro Display'");
    expect(read('app/src/shell/LyricsPanel.tsx')).toContain("'Chordly SF Pro Display'");

    const shipped = [
      'app/src/config.ts',
      'app/src/party/invite.ts',
      'desktop/src/models.ts',
      'desktop/src/updateRelease.ts',
      'extension/site.config.ts',
      '.github/workflows/checks.yml',
      '.github/workflows/desktop.yml',
    ]
      .map(read)
      .join('\n');
    expect(shipped).not.toContain('https://github.com/bitchord');
    expect(shipped).not.toMatch(/bitchord\.in|bitchord-8bw\.pages\.dev|bitchord\.kushagrasingh\.in/);
  });

  it('matches the checked-in model files to the release manifest', () => {
    expect(MODELS.map((model) => modelAssetName(model.file))).toEqual([
      'model_beat_this_final0_q8.onnx',
      'model_vocals_umxhq_int8.onnx',
    ]);
    for (const model of MODELS) {
      const bytes = readFileSync(join(root, 'app/public/models', model.file));
      expect(bytes.byteLength).toBe(model.bytes);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(model.sha256);
    }
  });
});
