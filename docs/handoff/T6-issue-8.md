# Handoff T6 / Issue #8 — CI, packaging, release pipeline

## Status T5

- Branch: `main`.
- Commit T5: `9e8b329bae5c4c415f0aa73fc5573b5e7af38fbf`
  (`feat: finish Chordly extension rebrand and auth bridge`).
- Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.
- Scope selesai: rebrand extension, rotasi dev key extension, rebrand log/teks
  non-ID, origin guard, dan test manifest/auth bridge.
- `LICENSE`, ADR-0001, ADR-0002, handoff T1–T5, identitas build T1, endpoint T3,
  dan perilaku Connect disabled tidak diubah.
- `CONNECT_DESKTOP_ENABLED` tetap `false`.
- CI runner macOS tetap `macos-26-intel`; electron-builder macOS tetap
  menghasilkan target `arm64` dan `x64`.
- Tidak ada perubahan pada bridge desktop (`desktop/src/main.ts`,
  `desktop/src/preload.ts`, `desktop/src/dnr.ts`, `desktop/src/signOut.ts`);
  smoke Electron tidak diperlukan.

## Perubahan T5

- `extension/dev-key/public-key.txt`, `extension/dev-key/extension-id.txt`:
  rotasi dev key extension memakai `extension/scripts/gen-dev-key.mjs`.
  ID dev baru: `jgboofjepadjilmdgoobkgpllfgfdkga`. Private key tidak disimpan.
- `extension/entrypoints/background.ts`: memakai `createOriginGuard`; log rules
  memakai nama Chordly.
- `extension/lib/originGuard.ts`: helper baru validasi origin sender (origin
  Chordly, localhost dev, atau halaman extension sendiri dengan extension id
  yang cocok).
- `extension/lib/discord.ts`, `extension/lib/dispatch.ts`,
  `extension/lib/spotify.ts`, `extension/lib/ytAuth.ts`: rebrand log/komentar
  produk; ID protokol/internal tetap.
- `extension/package.json`, `pnpm-lock.yaml`: tambah script `test` dan Vitest
  workspace untuk package extension.
- Test baru:
  - `extension/tests/manifest.test.ts` — manifest Chrome/Firefox, permission,
    host permission, origin, relay, gecko id, icon, dev key/ID, store build.
  - `extension/tests/originGuard.test.ts` — allowlist origin runtime.
  - `extension/tests/rules.test.ts` — rules YouTube/DNR untuk origin Chordly.
  - `extension/tests/authBridge.test.ts` — routing handler `yt.*`, `spotify.*`,
    `lyrics.*`, `discord.*`, signed YouTube fetch, Spotify, lyrics, Discord.
  - `extension/tests/ytFetch.test.ts` — signed fetch, history stats GET,
    penolakan off-host/method salah, anonymous fetch.
  - `shared/src/bridge/client.test.ts` — external bridge, relay origin,
    deteksi extension.
- Dokumentasi: `docs/handoff/T6-issue-8.md`.

## Hasil verifikasi T5

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Lockfile valid |
| `pnpm typecheck` | 0 | `shared`, `app`, `desktop`, `extension` lolos |
| `pnpm test` | 0 | 107 test file, 598 test lolos (`shared` 2/10, `extension` 5/21, `desktop` 17/71, `app` 83/496) |
| `pnpm build` tanpa env | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL` belum di-set |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | `desktop`, `extension` Chrome + Firefox, `app` sukses |
| `pnpm --filter @chordly/extension zip` | 0 | Zip Chrome, Firefox, dan sources sukses |

Catatan build tanpa env: `app/vite.config.ts` gagal karena
`VITE_PARTY_SERVER_URL` tidak ada; pnpm menghentikan sibling build extension.
Tidak ada error lain yang memicu kegagalan.

Zip yang dihasilkan (di-ignore Git):
- `extension/.output/chordlyextension-0.4.4-chrome.zip`
- `extension/.output/chordlyextension-0.4.4-firefox.zip`
- `extension/.output/chordlyextension-0.4.4-sources.zip`

Manifest di dalam zip Chrome/Firefox sudah diperiksa dan sama dengan manifest
hasil build.

## Audit manifest hasil build

Chrome (`extension/.output/chrome-mv3/manifest.json`):
- `name` Chordly; `description` Chordly; `version` `0.4.4`; `action.default_title`
  Chordly; icon `16/32/48/96/128` tersedia.
- `homepage_url`: `https://web-player.chordly.my.id`.
- Permission: `storage`, `declarativeNetRequest`, `cookies`, `scripting`.
- Host permission memuat Chordly `https://web-player.chordly.my.id/*` dan
  `http://localhost/*`, plus host auth pihak ketiga yang dibutuhkan.
- `externally_connectable.matches`: origin Chordly + `http://localhost/*`.
- `key` adalah public key dev baru; ID turunan sama dengan
  `extension/dev-key/extension-id.txt`.

Firefox (`extension/.output/firefox-mv3/manifest.json`):
- `name`, `description`, `version`, icon, dan `homepage_url` sama dengan Chrome.
- Permission dan host permission sama dengan Chrome.
- `browser_specific_settings.gecko.id`:
  `extension@chordly.thevibehosting.com`; `strict_min_version` `128.0`.
- `content_scripts` relay memiliki `matches` origin Chordly +
  `http://localhost/*`.
- Tidak ada `externally_connectable` dan tidak ada `key`.

Grep output build Chrome/Firefox: tidak ada nama produk upstream, domain
upstream, repo upstream, atau ID aplikasi upstream di manifest. Sisa string
internal `bitchord-bridge`/`bitchord-events` adalah ID protokol deferred.

## Keputusan ID/config auth

- **Extension dev key dirotasi** karena key baseline masih identitas upstream.
  App membaca `extension-id.txt` saat build, jadi ID dev tetap sinkron.
- **Gecko id tetap** `extension@chordly.thevibehosting.com`.
- **Origin web Chordly tetap** `https://web-player.chordly.my.id`; `localhost`
  dev tetap hanya untuk build non-store. Store build menghapus key, localhost,
  scripting/Discord, dan connect page.
- **Discord application ID `1543679166967193620` masih deferred** karena belum
  ada aplikasi Discord milik Chordly. Mengganti dengan ID sembarang atau
  menghapusnya merusak button/artwork rich presence. Penggantian nanti perlu
  aplikasi Discord baru milik Chordly, update konstanta `APPLICATION_ID`, lalu
  uji presence/button/artwork.
- Tidak ada secret/token baru di source, test, manifest, atau commit.

## Verifikasi auth bridge

Test mock/unit membuktikan:
- YouTube: `SAPISIDHASH` signing, `X-Goog-AuthUser`/`X-Goog-PageId`,
  `X-Origin`, `credentials: include`, cookie tidak diekspos, sesi signed-out
  ditolak, dan history stats tetap GET serta ditandatangani untuk YouTube Music.
- Spotify: cookie `sp_dc` dikenali, preferensi connect tersimpan, sign-in
  membuka URL accounts Spotify.
- Discord: connect page extension, default label/URL Chordly, dan
  `application_id` tetap memakai konstanta deferred.
- Lyrics: allowlist origin, permission gate, fetch hanya origin yang diizinkan.
- Origin/manifest/rules: hanya origin Chordly + localhost dev, relay Firefox
  sesuai origin, DNR rules memakai initiator Chordly/localhost.
- Shared bridge: external transport Chrome, relay Firefox, validasi origin dan
  response.

Batasan: tidak ada pengujian live dengan akun Google/Spotify/Discord asli atau
gateway Discord nyata. Itu memerlukan interaksi akun pengguna dan tidak
dijalankan di sesi ini.

## Scope checks

- `LICENSE`, ADR-0001/0002, handoff T1–T5, workflow CI: tidak berubah.
- Identitas T1 tetap: `@chordly/*`, desktop `1.9.8`,
  `com.callmerev95.chordly`, `Chordly`, manifest extension Chordly.
- Endpoint T3 tetap: party/invite `https://chordly-party.thevibehosting.com`,
  update/model `Callmerev95/Chordly-Desktop`, origin extension
  `https://web-player.chordly.my.id`.
- `CONNECT_DESKTOP_ENABLED = false`; guard/route/IPC Connect tidak disentuh.
- Workflow `desktop.yml` tetap `macos-26-intel`; electron-builder macOS tetap
  `arch: [arm64, x64]`.
- `git diff --check` bersih; tidak ada file build/secret yang di-commit.

## Sengaja belum diubah (deferred)

- Internal ID/data/protokol: scheme media/cover/local/thumb/model/extension,
  IPC channel, storage/localStorage key, IndexedDB name, mDNS service
  `_bitchord._tcp`, nama file/data userData, path `Music/BitChord`, env var
  build `BITCHORD_*`, header auth/addon, User-Agent token internal,
  `bitchord://party/...`, `bitchord-bridge`, `bitchord-events`,
  `bitchord-extension`, dan gecko id yang sudah memakai domain Chordly.
- Discord application ID `1543679166967193620` menunggu aplikasi Discord milik
  Chordly.
- CI/release T6: placeholder `https://party.example.com` di workflow, artifact
  `BitChord-*`, signing, dan release pipeline.
- Integrasi pihak ketiga (YouTube, Spotify, Last.fm, ListenBrainz, lyric
  providers) tidak diubah logic-nya.

## Langkah pertama T6 / #8

1. Baca issue #8, ADR-0001, dan handoff ini; jangan mulai T7/T8.
2. Audit `.github/workflows/checks.yml` dan `desktop.yml`: placeholder party
   server, nama artifact, signing, release, checksum/attestation.
3. Pertahankan pin `macos-26-intel` dan target macOS `arm64` + `x64`.
4. Jangan ubah logic extension/auth bridge, endpoint T3, identitas T1, atau
   Connect disabled kecuali diperlukan untuk packaging.
5. Verifikasi dengan Node 22 + pnpm `12.11.2`:
   `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`, `pnpm build`
   (harus exit 1 hanya karena `VITE_PARTY_SERVER_URL`), lalu
   `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build`,
   dan audit artifact/package tanpa publish tag/release.
