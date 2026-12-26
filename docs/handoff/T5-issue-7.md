# Handoff T5 / Issue #7 — Extension & auth bridge

## Status T4

- Branch: `main`.
- Commit T4: `1d964c6b71e0066070b55a9c69c4028ba2c91776`
  (`feat: disable desktop Connect entry points`).
- ADR: `docs/adr/0002-disable-connect-desktop.md`.
- Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.
- Connect desktop dinonaktifkan/disembunyikan lewat satu saklar:
  `CONNECT_DESKTOP_ENABLED = false` di `shared/src/connect/protocol.ts`.
- Guard dipasang di UI, route, session renderer, preload, main IPC, dan
  `ConnectManager`. Saat disabled tidak ada entry Settings/player, route
  `/settings/connect` tidak terdaftar, API Connect tidak diekspos ke renderer,
  dan main tidak memasang IPC/timer/discovery/mDNS atau membuka socket Connect.
- Implementasi Connect, shared protocol, IPC, crypto/discovery, dan test
  perilaku aktif tetap dipertahankan untuk aktivasi nanti.
- `LICENSE`, ADR-0001, handoff T1–T4, identitas build T1, endpoint T3, dan
  extension/auth bridge tidak diubah.

## Perubahan T4

- `shared/src/connect/protocol.ts`: tambah saklar
  `CONNECT_DESKTOP_ENABLED = false`. Konstanta protokol/internal tidak diubah.
- `app/src/connect/session.ts`: semua akses `desktop.connect` lewat helper yang
  menghormati saklar; start/action no-op saat disabled.
- `app/src/connect/DevicesButton.tsx`: tombol devices return `null` saat
  disabled; panel internal tetap ada.
- `app/src/pages/SettingsPage.tsx`: entry/pencarian Connect to Phone digate.
- `app/src/pageRegistry.tsx`: route `/settings/connect` hanya didaftarkan saat
  enabled.
- `app/src/pages/ConnectSettingsPage.tsx`: redirect ke `/settings` saat
  disabled; isi halaman dipertahankan.
- `desktop/src/preload.ts`: `bitchordDesktop.connect` hanya diekspos saat
  enabled.
- `desktop/src/main.ts`: `serveConnect` hanya dipanggil saat enabled.
- `desktop/src/connect/ipc.ts`: `serveConnect` fail-closed, return `null` tanpa
  mendaftarkan handler saat disabled.
- `desktop/src/connect/manager.ts`: `start`, `set`, `run`, `scanSoon`
  fail-closed; tidak load/write storage, timer, `powerMonitor`, discovery, atau
  socket saat disabled.
- Test baru: `app/src/connect/connectDisabled.test.tsx`,
  `desktop/src/preload.connect.test.ts`, `desktop/src/connect/ipc.test.ts`,
  `desktop/src/connect/manager.test.ts`.
- Test diperbarui: `app/src/pages/SettingsPage.test.tsx` menambah bukti entry
  Connect tersembunyi; `session.mute.test.ts` dan `session.playbackStop.test.ts`
  memock saklar `true` agar test perilaku aktif tetap berjalan penuh.
- Dokumentasi: `docs/adr/0002-disable-connect-desktop.md`.

## Hasil verifikasi T4

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Lockfile valid |
| `pnpm typecheck` | 0 | `shared`, `extension`, `app`, `desktop` lolos |
| `pnpm test` | 0 | 101 test file, 571 test lolos (`shared` 4, `app` 496, `desktop` 71) |
| `pnpm build` tanpa env | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL` belum di-set |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | `app`, `desktop`, extension Chrome + Firefox sukses |
| `VITE_PARTY_SERVER_URL=... pnpm --filter @chordly/desktop build:app` | 0 | Renderer desktop untuk smoke sukses |
| Smoke Electron built app dengan `--user-data-dir` sementara | 0 | Proses hidup tanpa crash; tidak ada socket UDP pada PID main; tidak ada `bitchord-connect.json`; log tidak memuat `BitChord: Connect`/`bitchord-connect`/mDNS |

Catatan smoke: smoke memverifikasi startup built app dan ketiadaan file/socket/log
Connect pada main PID. Interaksi pairing lintas perangkat tidak diuji karena
Connect sengaja disabled; perilaku entry/route/API dibuktikan test unit.

## Connect saat ini

- Status: disabled terkunci di `CONNECT_DESKTOP_ENABLED = false`.
- Aktivasi kembali: ikuti langkah di ADR-0002. Test yang menegaskan kondisi
  disabled perlu diperbarui saat saklar diubah ke `true`.
- Jangan mengubah saklar ini di T5.

## Sengaja belum diubah (deferred)

- Internal ID/data/protokol: scheme media/cover/local/thumb/model/extension,
  IPC channel, storage/localStorage key, IndexedDB name, mDNS service
  `_bitchord._tcp`, nama file/data userData (`bitchord-connect.json`), path
  `Music/BitChord`, env var build `BITCHORD_*`, header auth/addon, User-Agent
  token `BitChord`, `bitchord://party/...`, `bitchord-bridge`,
  `bitchord-events`, gecko id `extension@chordly.thevibehosting.com`.
- CI/release T6: placeholder `https://party.example.com` di workflow checks/
  desktop, artifact workflow `BitChord-*`, signing, release pipeline.
- Logic extension/auth bridge, Discord application ID
  `1543679166967193620`, dan integrasi pihak ketiga (YouTube, Spotify, Last.fm,
  ListenBrainz, lyric providers).

## Langkah pertama T5 / #7

1. Baca issue #7 dan ADR-0001/ADR-0002.
2. Kerjakan hanya scope Extension & auth bridge; jangan mulai T6/T7/T8 dan
   jangan aktifkan kembali Connect.
3. Jaga identitas T1, endpoint T3, dan internal ID deferred di atas.
4. Verifikasi dengan Node 22 + pnpm `12.11.2`:
   `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`,
   `pnpm build` (harus exit 1 hanya karena `VITE_PARTY_SERVER_URL`), lalu
   `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build`.
