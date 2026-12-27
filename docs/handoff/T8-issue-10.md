# Handoff T8 / Issue #10 — Release desktop pertama 1.9.8

## Status T7 / Issue #9

- Branch: `main`; sudah di-push ke `origin/main`.
- Commit implementasi T7:
  `451aa6f9618a7caf5bb7c8186cc6c416ca1f974b`
  (`test: finish T7 tests smoke and security audit`).
- Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS arm64.
- Scope selesai: verifikasi lokal penuh, smoke Electron macOS untuk app
  packaged, audit brand/endpoint/secret/artifact/dependency, test T7, dan
  perbaikan branding non-ID + advisory dependency produksi.
- Tidak ada tag, GitHub release, upload asset release, atau publish yang dibuat
  dari sesi ini. T8/#10 belum dimulai.

## File T7 yang diubah

- `app/package.json`, `pnpm-lock.yaml`: update dependency yang sudah ada
  `react-router` `8.4.0` → `8.5.5`; tidak ada dependency baru.
- Branding runtime/artifact:
  - `app/src/styles/global.css`, `app/src/shell/LyricsPanel.tsx`: nama font
    internal `Chordly SF Pro Display`.
  - `app/src/styles/tokens.css`, `scripts/capture-fixtures.mjs`: teks/URL repo
    lama dibersihkan.
  - `desktop/src/main.ts`, `desktop/src/addons.ts`, `desktop/src/appPaths.ts`,
    `desktop/src/connect/*`, `desktop/src/exclusiveAudio.ts`,
    `desktop/src/memory.ts`, `desktop/src/scrobble.ts`,
    `desktop/src/storage.ts`, `desktop/src/tray.ts`: prefix log/komentar produk
    menjadi Chordly; logic, guard, dan ID deferred tidak diubah.
  - Komentar/teks produk lama di `app/src/**`, `shared/src/**`,
    `app/src/playback/automix/**`: dibersihkan tanpa mengubah kode/perilaku.
- Test:
  - `desktop/src/packaging.test.ts`: menambah assertion fail-closed/permission
    workflow, identitas/endpoint T1/T3, dan branding runtime.
  - `desktop/src/updates.test.ts`: test baru untuk respons 404 GitHub tanpa
    throw/retry.
  - `desktop/src/downloads.test.ts`: fixture vendor disesuaikan; test path
    deferred tetap dipertahankan.
- Dokumentasi: `docs/handoff/T8-issue-10.md` (file ini).

Tidak diubah: `LICENSE`, ADR-0001/0002, handoff T1–T7, workflow CI,
`desktop/electron-builder.yml`, manifest/origin/permission extension, dev key
extension, `desktop/src/preload.ts`, logika extension/auth bridge, dan test
T1–T6.

## Verifikasi lokal final

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Lockfile valid, 5 workspace project |
| `pnpm typecheck` | 0 | `shared`, `app`, `desktop`, `extension` lolos |
| `pnpm test` | 0 | 109 test file, 604 test lolos (`shared` 2/10, `desktop` 19/77, `extension` 5/21, `app` 83/496) |
| `pnpm build` tanpa env | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL is not set` |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | `desktop`, `extension` Chrome + Firefox, `app` sukses |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm --filter @chordly/desktop build:app` | 0 | `out`, `preload`, `trayPreload`, `renderer` sukses |
| `CSC_IDENTITY_AUTO_DISCOVERY=false pnpm --filter @chordly/desktop exec electron-builder --mac --publish never` | 0 | DMG ad-hoc `Chordly-1.9.8-mac-arm64.dmg` dan `Chordly-1.9.8-mac-x64.dmg` |
| Smoke Electron packaged (`node` script CDP) | 0 | Semua check yang dijalankan lolos; detail di bawah |

Artifact macOS:
- `desktop/release/Chordly-1.9.8-mac-arm64.dmg` — 121 MB, binary arm64.
- `desktop/release/Chordly-1.9.8-mac-x64.dmg` — 128 MB, binary x86_64.
- `Info.plist` kedua app: `com.callmerev95.chordly`, `Chordly`, `1.9.8`.
- `app.asar`: `@chordly/desktop` `1.9.8` `Chordly`.

## Smoke Electron macOS

Dijalankan pada `Chordly.app` arm64 hasil package, dengan
`--user-data-dir` sementara dan CDP loopback:

- Startup/renderer: `app://bitchord/home`, title `Chordly`, renderer
  `complete`, root ter-render, proses hidup tanpa crash.
- Preload: `window.bitchordDesktop` ada; `connect` tidak ada di preload.
- Bridge: `ping` lewat jalur `window.postMessage` membalas `ok: true`, versi
  `0.4.4`, protocol `1`, browser `chromium`, capabilities `yt`, `yt.auth`,
  `yt.stats`, `addon`, `lyrics`, `spotify`, `discord`.
- Auth bridge signed-out: `yt.authState` membalas `browserSignedIn:false`,
  `signedIn:false`, `accounts:[]`, `active:null`, tanpa credential.
- Login: UI signed-out tampil (`Continue with Google`); login akun asli tidak
  dijalankan karena butuh akun/credential pihak ketiga.
- Settings: `/settings` memuat Settings, entry `Connect to Phone` tidak ada,
  link `/settings/connect` nol.
- Connect route: `/settings/connect` menampilkan Page not found, tidak ada
  heading/kontrol Connect.
- Connect runtime: preload tanpa API Connect, tidak ada socket UDP/port
  `47231`/`5353`, tidak ada TCP Connect, tidak ada `bitchord-connect.json` di
  userData/temp HOME, log proses hanya DevTools listening.
- Downloads: halaman Downloads termuat (`0 songs`); IPC menyimpan file WAV
  smoke sementara, `exists:true`, `list` memuatnya, sidecar LRC terbaca
  (`ext:lrc`, isi `[00:00.00]Smoke`), lalu `remove:true` dan `exists:false`.
  File smoke sudah dihapus; tidak ada sisa `smoke-fixture*`.
- Catatan isolasi: di macOS `app.getPath('music')` tetap `~/Music/BitChord`
  walau `HOME` diarahkan ke temp; `--user-data-dir` tetap terisolasi. IPC
  downloads memakai folder app asli `~/Music/BitChord` lalu menghapus file
  smoke setelah tes.
- Update: snapshot/check sebelum-sesudah `currentVersion:1.9.8`,
  `available:null`, `download.idle`, `installKind:dmg`; API GitHub
  `releases/latest` mengembalikan 404. Tidak ada release dibuat.
- Model assets: `models.snapshot()` menunjukkan kedua model `present:false`
  dengan ukuran manifest; URL download `releases/latest/download/model_*.onnx`
  mengembalikan 404.
- Party Chordly: GET read-only `https://chordly-party.thevibehosting.com/`
  HTTP 200 JSON `service: chordly-listen-together`; `/api/stats/live` HTTP 200;
  `/api/parties/000000/preview` HTTP 404 `no_such_party`; TLS verify `0`.
  Tidak ada POST/create party palsu.

Bagian yang tidak dijalankan:
- Login/akun asli Google/YouTube Music, Spotify, Discord: butuh credential
  pengguna; tidak ada credential yang ditulis/dipakai di smoke/test.
- Playback stream dan lookup lyrics dari track nyata: tidak dijalankan tanpa
  track/akses publik yang dapat diverifikasi pada sesi ini; bridge/auth dan
  lyrics UI/parser tetap tercakup unit test T5/app.
- Party create/join/WebSocket penuh: tidak dijalankan karena butuh akun
  signed-in dan akan membuat data server; hanya endpoint publik read-only
  yang diuji.
- Download live update/model: belum ada release GitHub; jalur 404 diverifikasi
  dan checksum/manifest model diverifikasi test.
- Signing/notarization macOS: tidak ada secret signing; build lokal ad-hoc.

## Audit brand, endpoint, secret, artifact, dependency

- Branding produk lama di area runtime/artifact dibersihkan: font CSS/JS,
  prefix log, komentar/script produk, URL repo lama di script fixture.
- Scan artifact (`app/dist`, `desktop/out`, `desktop/renderer`,
  `extension/.output`, `app.asar`): nol nama font/repo/domain lama, nol
  placeholder party. Sisa `BitChord` di source/artifact hanya ID deferred:
  header auth/addon `X-BitChord-*`, challenge `WWW-Authenticate: BitChord`,
  User-Agent token internal, path `Music/BitChord`, scheme/IPC/storage/protocol
  internal, dan atribusi legal di header automix/handoff/ADR.
- Endpoint tetap:
  - party/invite: `https://chordly-party.thevibehosting.com`
  - update/model: `Callmerev95/Chordly-Desktop`
  - extension origin: `https://web-player.chordly.my.id`
- Identitas T1 tetap: `@chordly/*`, desktop `1.9.8`,
  `com.callmerev95.chordly`, `Chordly`, artifact/installer Chordly, manifest
  extension Chordly.
- Connect tetap disabled: `CONNECT_DESKTOP_ENABLED = false`; tidak ada
  perubahan perilaku Connect.
- Secret/artifact: tidak ada `.env.local`, private key, token, atau file
  `node_modules`/`dist`/`.output`/`out`/`renderer`/`release` ter-track di Git;
  `git diff --check` bersih. Secret scanning GitHub 0 open alert; repo tidak
  punya secret/vars terkonfigurasi saat T7.
- Dependency tanpa dependency baru:
  - `pnpm audit --prod` exit 0, 0 vulnerability produksi setelah update
    `react-router` ke `8.5.5`.
  - `pnpm audit` penuh exit 1: 41 advisory dev/toolchain (2 critical, 28 high,
    11 moderate) di `vite`/`cross-spawn`/`tar`/`domutils`/`happy-dom`/`ws`/
    `minimatch`/`css-what`/`semver`; tidak ikut ke installer packaged
    (installer hanya `out/**`, `renderer/**`, icon, package.json).
  - Dependabot alerts disabled (HTTP 403); code scanning belum tersedia
    (HTTP 404); secret scanning API tersedia (0 alert).

## Status CI

Commit implementasi `451aa6f9618a7caf5bb7c8186cc6c416ca1f974b`:
- Checks sukses:
  `https://github.com/Callmerev95/Chordly-Desktop/actions/runs/52056899240`
- Desktop sukses (Windows, macOS, Linux):
  `https://github.com/Callmerev95/Chordly-Desktop/actions/runs/52056899278`
  - job build 3 OS sukses
  - job Model assets / Checksums and attestations / Attach release assets
    skipped pada event push (tidak boleh upload release)

Handoff T8 di-commit setelah ini; CI commit handoff diverifikasi setelah push
dan dilaporkan di komentar issue #9.

## Status T1–T6 yang tetap utuh

- T1: package `@chordly/*`, versi desktop `1.9.8`, appId/productName/artifact
  Chordly, manifest extension Chordly.
- T2: UI/teks/aset/docs Chordly dipertahankan; tidak ada revert branding.
- T3: endpoint party/invite, update/model, extension origin tidak berubah.
- T4: Connect disabled di UI/route/session/preload/IPC/manager; smoke runtime
  juga membuktikan tidak ada API/socket/file Connect.
- T5: extension/auth bridge, dev key, origin guard, manifest, permission tidak
  berubah; test extension 5 file/21 test tetap lolos.
- T6: pin runner `macos-26-intel`, target macOS `arm64+x64`, workflow artifact
  Chordly, model assets/manifest/checksum, attestation, dan draft release
  fail-closed tidak berubah; test packaging/workflow lolos.

## Internal ID deferred yang dipertahankan

Scheme media/cover/local/thumb/model/extension, IPC channel, storage/
localStorage key, IndexedDB name, mDNS `_bitchord._tcp`, path
`Music/BitChord`, nama file/data userData, env var build `BITCHORD_*`, header
auth/addon, User-Agent internal, `bitchord://party/...`, `bitchord-bridge`,
`bitchord-events`, `bitchord-extension`, gecko id
`extension@chordly.thevibehosting.com`, dan Discord application ID deferred.

## Langkah pertama T8 / #10

1. Baca issue #10, parent #1, ADR-0001, handoff T6/T7, dan handoff ini;
   jangan mulai tiket lain.
2. Verifikasi `main` bersih, CI commit T7/handoff hijau, dan belum ada tag/
   release `v1.9.8`.
3. Siapkan secret/vars release yang diwajibkan T6 (`VITE_PARTY_SERVER_URL`,
   `BITCHORD_ADDON_AUTH_URL`, `LASTFM_API_KEY`, `LASTFM_SECRET`; signing
   opsional) tanpa menulis nilainya ke repo/log.
4. Ikuti prosedur draft release T6: draft GitHub release dengan tag final,
   jalankan workflow Desktop manual `version=1.9.8`, verifikasi artifact
   Chordly + model + `SHA256SUMS` + attestations, lalu publish manual untuk
   memicu build release bertanda tangan/notarized bila secret tersedia.
5. Verifikasi asset release, checksum, attestation, dan tidak ada nama brand
   lama; jangan mengunggah artifact manual ke draft.
