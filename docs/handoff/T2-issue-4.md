# Handoff T2 / Issue #4 — Rebrand UI, teks, aset, dokumentasi

## Status T1

- Branch: `main`
- Commit T1: `chore: rebrand build identity and workspace packages to Chordly`
- Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.
- Scope selesai: package `@chordly/*`, desktop `1.9.8`, `appId`
  `com.callmerev95.chordly`, `productName`/executable/artifact `Chordly`,
  title/About/version, metadata extension, icon/tray/icon extension.
- `LICENSE` tidak diubah. Atribusi upstream tetap dipertahankan.

## Hasil verifikasi T1

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Lockfile valid, 5 workspace project |
| `pnpm typecheck` | 0 | `shared`, `app`, `desktop`, `extension` lolos |
| `pnpm test` | 0 | 97 test file, 563 test lolos (`shared` 4, `desktop` 68, `app` 491) |
| `pnpm build` tanpa env | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL` belum di-set |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | `app`, `desktop`, extension Chrome + Firefox sukses |
| `pnpm --dir desktop build:app` lalu `electron-builder --mac --arm64 --publish never` | 0 | `Chordly-1.9.8-mac-arm64.dmg` dan `Chordly-1.9.8-mac-x64.dmg` dibuat |

Bukti identitas build:

- `desktop/release/mac-arm64/Chordly.app/Contents/Info.plist`:
  `CFBundleIdentifier=com.callmerev95.chordly`, `CFBundleName=Chordly`,
  `CFBundleShortVersionString=1.9.8`.
- `app.asar` package: `@chordly/desktop`, `productName=Chordly`, versi `1.9.8`.
- Manifest extension hasil build: `name=Chordly`; Firefox memakai
  `extension@chordly.thevibehosting.com`.
- `app/dist/index.html`: `<title>Chordly</title>`.

## Yang sudah dikerjakan T1

- Scope workspace dan seluruh import menjadi `@chordly/*`.
- `desktop/package.json` versi `1.9.8`, metadata dan `productName`.
- Identitas Electron/extension, title, About/version, tray tooltip, dan artifact
  extension `chordly-extension-*`.
- Ikon build baru di `app/public/favicon.svg`, diregenerasi ke
  `desktop/build/*` dan `extension/public/icon/*`.
- Filter package di `.github/workflows/desktop.yml` disesuaikan; pipeline tidak
  diubah.

## Sengaja belum diubah (scope T2/T3–T6)

- `LICENSE`, `README.md`, `Logo.png`, `app/src/assets/logo-mark.svg`.
- Copy UI lain, teks extension, dokumen di `docs/`, dan aset non-build.
- Endpoint party, target update/model, Connect, logic extension, signing, dan
  perilaku CI/release.
- Internal ID seperti scheme, IPC channel, storage key, mDNS service, nama file
  data, dan env var build. Jangan rename di T2 tanpa tiket terkait.

## Langkah pertama T2 / #4

1. Baca issue #4 dan `docs/adr/0001-desktop-fork.md`.
2. Ganti copy/teks UI dan aset non-build ke Chordly; jangan sentuh identitas
   build yang sudah benar di T1 kecuali diperlukan.
3. Ganti `Logo.png` dan `app/src/assets/logo-mark.svg`; pertahankan ikon build
   yang sudah dihasilkan T1.
4. Tulis ulang `README.md`/dokumentasi dengan identitas Chordly serta
   pertahankan `LICENSE` dan atribusi upstream yang diwajibkan GPLv3.
5. Jangan aktifkan Connect; itu T4.
6. Verifikasi dengan Node 22:

```bash
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build
```

Catatan: `pnpm build` tanpa `VITE_PARTY_SERVER_URL` memang harus tetap gagal.
Jangan commit `node_modules`, output build, `desktop/release`, atau secret.
