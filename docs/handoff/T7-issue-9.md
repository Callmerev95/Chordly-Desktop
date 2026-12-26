# Handoff T7 / Issue #9 — Test, smoke, security

## Status T6 / Issue #8

- Branch: `main`; sudah di-push ke `origin/main`.
- Commit implementasi T6:
  `385823e80b82d934d99e8752ba7e6a7f8b2180f6`
  (`ci: finish Chordly CI packaging and release pipeline`).
- Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.
- Scope selesai: CI checks, packaging 3 OS, artifact Chordly, model assets,
  `SHA256SUMS`, attestations, dan draft release manual.
- Tidak ada tag, GitHub release, upload release asset, atau publish yang dibuat
  dari sesi ini. Jalur release tetap hanya berjalan dari event `release:
  [published]` yang dipicu manusia.
- Tidak ada secret/vars yang dikonfigurasi di repo saat sesi ini; release build
  fail-closed di langkah `Check the release settings`.
- `LICENSE`, ADR-0001, ADR-0002, handoff T1–T6, identitas build T1, endpoint T3,
  extension/auth bridge T5, dan perilaku Connect disabled tidak diubah.

## File T6 yang diubah

- `.github/workflows/checks.yml`: placeholder dihapus; build non-release memakai
  party endpoint publik Chordly.
- `.github/workflows/desktop.yml`:
  - artifact installer menjadi `Chordly-Windows`, `Chordly-macOS`,
    `Chordly-Linux`; checksum download pattern `Chordly-*`;
  - komentar/branding workflow memakai Chordly;
  - non-release memakai `https://chordly-party.thevibehosting.com` dan tidak
    mendapat secret build; event release memakai secret/vars dan tetap
    fail-closed bila secret wajib kosong;
  - input manual `version` untuk kandidat draft; manual run tidak membuat atau
    mengunggah ke release;
  - job `Model assets` memverifikasi ukuran/SHA-256 lalu mengunggah
    `Chordly-Models` berisi `model_<file>`;
  - job checksum membuat `SHA256SUMS` untuk installer + model, attestation 8
    subject, dan artifact `SHA256SUMS`;
  - permission `contents: write` hanya di job `Attach release assets`; build job
    `contents: read`, checksum job hanya `id-token`/`attestations`;
  - job release-only mengunggah installer, model, dan `SHA256SUMS` tanpa menimpa
    asset lama;
  - pin runner `macos-26-intel` dan target macOS `arm64+x64` dipertahankan.
- `desktop/model-assets.json`: manifest tunggal file model, ukuran, SHA-256.
- `desktop/src/modelFiles.ts`: tipe/manifest model dan nama asset
  `model_<file>`.
- `desktop/src/models.ts`: memakai manifest bersama; perilaku download, lokasi
  userData, skema `bitchord-model`, dan validasi tidak berubah.
- `desktop/src/packaging.test.ts`: test konfigurasi packaging/workflow dan
  kecocokan file model dengan manifest.
- `desktop/README.md`: dokumentasi model assets, checksum/attestation, draft
  release manual, input `version`, secret/vars, dan batasan signing.

Tidak ada ADR baru: perubahan T6 adalah penyelesaian pipeline, bukan keputusan
arsitektur produk baru.

## Verifikasi lokal

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Lockfile valid, 5 workspace |
| `pnpm typecheck` | 0 | `shared`, `extension`, `app`, `desktop` lolos |
| `pnpm test` | 0 | 108 test file, 601 test lolos (`shared` 2/10, `extension` 5/21, `desktop` 18/74, `app` 83/496) |
| `pnpm build` tanpa env | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL` tidak di-set |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | `desktop`, `extension` Chrome+Firefox, `app` sukses |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm --filter @chordly/desktop build:app` | 0 | `out` dan `renderer` desktop sukses |
| `CSC_IDENTITY_AUTO_DISCOVERY=false pnpm --filter @chordly/desktop exec electron-builder --mac --publish never` | 0 | DMG ad-hoc lokal `Chordly-1.9.8-mac-arm64.dmg` dan `Chordly-1.9.8-mac-x64.dmg` |

Catatan build polos: error berasal dari `app/vite.config.ts`
(`VITE_PARTY_SERVER_URL is not set`); tidak ada error lain. Output build lokal
(`dist`, `.output`, `out`, `renderer`, `release`) tetap di-ignore Git dan tidak
di-commit.

## Status CI

- Checks push: sukses
  `https://github.com/Callmerev95/Chordly-Desktop/actions/runs/51976603893`
- Desktop push: sukses
  `https://github.com/Callmerev95/Chordly-Desktop/actions/runs/51976603926`
- Desktop manual dispatch (`version=1.9.8`, tanpa release/tag): sukses
  `https://github.com/Callmerev95/Chordly-Desktop/actions/runs/51977677654`
  - job build Windows/macOS/Linux: sukses
  - job `Model assets`: sukses
  - job `Checksums and attestations`: sukses, 8 subject di-attest
  - job `Attach release assets`: skipped (tidak ada upload release)

## Audit artifact 3 OS

Run push `51976603926`:

| Artifact | Ukuran zip | Status |
|---|---:|---|
| `Chordly-Windows` | 126.364.367 B | tersedia |
| `Chordly-macOS` | 260.241.711 B | tersedia |
| `Chordly-Linux` | 238.690.517 B | tersedia |

Nama installer dari log package:
- `Chordly-1.9.8-win-x64.exe`
- `Chordly-1.9.8-mac-arm64.dmg`
- `Chordly-1.9.8-mac-x64.dmg`
- `Chordly-1.9.8-linux-x86_64.AppImage`
- `Chordly-1.9.8-linux-amd64.deb`

Run dispatch `51977677654` juga menghasilkan:
- `Chordly-Models` (22.617.817 B)
- `SHA256SUMS` (525 B)

Tidak ada nama artifact brand lama atau placeholder di workflow/artifact yang
relevan. Nama file installer sudah Chordly.

## Audit model assets dan SHA256SUMS

- Installer sengaja tidak membundel model (`desktop/scripts/build.mjs` menghapus
  `renderer/models`); runtime mengunduh `model_<file>` dari
  `Callmerev95/Chordly-Desktop` release terbaru dan memeriksa ukuran/SHA-256.
- File source tracked:
  - `app/public/models/beat_this_final0_q8.onnx` — 23.138.816 B — SHA-256
    `7801f9c1adfd5ff193f37ececa3320bf1fda1ddee2bf7de341cea4c25ffd0acd`
  - `app/public/models/vocals_umxhq_int8.onnx` — 9.054.206 B — SHA-256
    `a2be987b55a29bc149d3a6ae99b08175d81f85ee292a8ea21f96c3a473bc94cb`
- `SHA256SUMS` hasil run dispatch berisi 5 installer + 2
  `model_*.onnx` dengan hash yang cocok dengan manifest dan file source.
- Artifact `Chordly-Models` berisi nama yang diharapkan runtime:
  `model_beat_this_final0_q8.onnx` dan `model_vocals_umxhq_int8.onnx`;
  SHA-256 keduanya cocok setelah download.
- Attestation dibuat untuk installer, model, dan `SHA256SUMS`.
- Tidak ada model atau installer yang diunggah ke GitHub release dari sesi ini.

## Draft release dan batasan signing/secret

Langkah lengkap ada di `desktop/README.md` bagian Package/Draft release. Ringkas:

1. Manusia membuat draft GitHub release dengan tag final (mis. `v1.9.8`) dan
   catatan rilis; jangan lampirkan artifact manual ke draft.
2. Jalankan workflow Desktop manual pada commit rilis dengan input `version`
   yang sama. Hasilnya hanya run artifact: installer unsigned, model,
   `SHA256SUMS`, attestation. Tidak membuat/mengubah release.
3. Download artifact, verifikasi dengan `sha256sum -c SHA256SUMS
   --ignore-missing` dan `gh attestation verify <file> -R
   Callmerev95/Chordly-Desktop`.
4. Manusia mempublikasikan release. Event `release: [published]` membangun versi
   dari tag, menandatangani bila secret tersedia, lalu mengunggah installer,
   model, dan `SHA256SUMS`. Asset yang sudah ada tidak ditimpa.

Secret/vars wajib untuk release build:
- secrets: `VITE_PARTY_SERVER_URL` (atau var), `BITCHORD_ADDON_AUTH_URL`,
  `LASTFM_API_KEY`, `LASTFM_SECRET`.
- signing macOS opsional: `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`,
  `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.
- signing Windows opsional: `SIGNPATH_API_TOKEN`; vars
  `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG`,
  `SIGNPATH_SIGNING_POLICY_SLUG`.

Batasan signing:
- Push, PR, dan manual dispatch unsigned; macOS ad-hoc, Windows unsigned,
  Linux tanpa OS signing.
- macOS hanya signed/notarized bila semua secret Developer ID/notarization
  tersedia; Windows hanya lewat SignPath bila secret/vars tersedia.
- Tidak ada signing, notarization, atau publish release yang dijalankan di sesi
  T6 karena secret asli tidak tersedia.

## Internal ID / deferred yang dipertahankan

Scheme media/cover/local/thumb/model/extension, IPC channel, storage/localStorage
key, IndexedDB name, mDNS `_bitchord._tcp`, path `Music/BitChord`, nama file/data
userData, env var build `BITCHORD_*`, header auth/addon, User-Agent internal,
`bitchord://party/...`, `bitchord-bridge`, `bitchord-events`,
`bitchord-extension`, gecko id `extension@chordly.thevibehosting.com`, dan
Discord application ID deferred. Tidak ada rename internal ID di T6.

## Langkah pertama T7 / #9

1. Baca issue #9, parent #1, ADR-0001/0002, dan handoff ini; jangan mulai T8/#10.
2. Jalankan audit test/smoke/security di atas kondisi T6: typecheck, seluruh test,
   build env, smoke Electron, audit secret/dependency/artifact.
3. Pertahankan T1–T6: identitas Chordly, endpoint T3, Connect disabled,
   extension/auth bridge, pin `macos-26-intel`, target macOS `arm64+x64`, workflow
   artifact Chordly, model/checksum, dan draft release fail-closed.
4. Jangan membuat tag/release atau upload asset release; itu scope T8.
