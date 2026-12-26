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
