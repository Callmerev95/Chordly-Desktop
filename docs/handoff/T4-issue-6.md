# Handoff T4 / Issue #6 — Disable/hide Connect desktop

## Status T3

- Branch: `main`.
- Commit T3: `chore: point desktop services to Chordly infrastructure`.
- Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.
- Scope selesai: party/invite origin, update checker, model download,
  extension origin/host permission, audit endpoint/URL, dokumentasi env/audit.
- `LICENSE` tidak diubah. ADR dan handoff T1/T2 tetap.
- Identitas build T1 tidak diubah: `@chordly/*`, desktop `1.9.8`, `appId`
  `com.callmerev95.chordly`, `productName`/artifact `Chordly`, manifest
  extension `Chordly`.
- Connect desktop belum disentuh; masih tersedia di baseline. Itu scope T4.

## Perubahan T3

- Party/invite: `INVITE_ORIGIN` → `https://chordly-party.thevibehosting.com`;
  test party memakai origin Chordly. Party server build tetap dari
  `VITE_PARTY_SERVER_URL` dan build tanpa env tetap gagal.
- Android banner default → rilis `Callmerev95/Chordly-release`.
- `app/index.html`: redirect host lama dihapus.
- Update checker: `UPDATE_REPO` → `Callmerev95/Chordly-Desktop`; test repo/tag/
  asset diperbarui tanpa melemahkan assertion.
- Model download: source → rilis `Callmerev95/Chordly-Desktop`; source upstream
  dihapus.
- Extension: `PRODUCTION_ORIGIN` → `https://web-player.chordly.my.id`; origin
  `pages.dev` lama dihapus. Manifest Chrome/Firefox hasil build hanya memuat
  origin Chordly (plus `localhost` dev).
- Audit: URL repo di User-Agent/komentar diperbarui ke
  `Callmerev95/Chordly-Desktop`; endpoint live presence memakai party server
  Chordly; tidak ada secret baru.

## Hasil verifikasi T3

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Lockfile valid |
| `pnpm typecheck` | 0 | `shared`, `app`, `desktop`, `extension` lolos |
| `pnpm test` | 0 | 97 test file, 563 test lolos (`shared` 4, `desktop` 68, `app` 491) |
| `pnpm build` tanpa env | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL` belum di-set |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | `app`, `desktop`, extension Chrome + Firefox sukses |

Manifest extension hasil build:
- Chrome: `homepage_url=https://web-player.chordly.my.id`, host permission,
  `externally_connectable.matches` berisi origin Chordly + `localhost`.
- Firefox: `homepage_url=https://web-player.chordly.my.id`, host permission dan
  relay `content_scripts.matches` berisi origin Chordly + `localhost`.
- Tidak ada `bitchord.in`, `bitchord-8bw.pages.dev`, atau
  `bitchord.kushagrasingh.in` di manifest.

Audit grep source: nol domain/repo upstream lama. Sisa hanya internal ID yang
memang deferred di bawah.

## Sengaja belum diubah (deferred)

- Connect desktop: masih aktif di baseline; T4 menangani disable/hide.
- Internal ID/data/protokol: scheme media/cover/local/thumb/model/extension,
  IPC channel, storage/localStorage key, IndexedDB name, mDNS service
  `_bitchord._tcp`, nama file/data userData, path `Music/BitChord`, env var
  build `BITCHORD_*`, header auth/addon, User-Agent token `BitChord`,
  `bitchord://party/...`, `bitchord-bridge`, `bitchord-events`, gecko id
  `extension@chordly.thevibehosting.com`.
- CI/release T6: placeholder `https://party.example.com` di workflow checks/
  desktop, artifact workflow `BitChord-*`, signing, release pipeline.
- Logic extension/auth bridge, Discord application ID
  `1543679166967193620`, dan integrasi pihak ketiga (YouTube, Spotify,
  Last.fm, ListenBrainz, lyric providers).

## Langkah pertama T4 / #6

1. Baca issue #6 dan `docs/adr/0001-desktop-fork.md`.
2. Disable/hide Connect desktop tanpa mengubah identitas build T1, endpoint T3,
   atau logic extension/auth bridge.
3. Cari entry UI/bridge Connect di `app/src/connect/**`, `app/src/desktop.ts`,
   `desktop/src/connect/**`, dan settings/UI terkait; pastikan fitur tidak
   dapat diaktifkan dari UI desktop.
4. Tambah/perbarui test yang membuktikan Connect tidak ditawarkan/aktif di
   desktop tanpa melemahkan test lain.
5. Jangan sentuh T5/T6/T7/T8, jangan commit `node_modules`, output build,
   `desktop/release`, atau secret.
6. Verifikasi dengan Node 22 dan pnpm `12.11.2`:

```bash
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build
```

Catatan: `pnpm build` tanpa `VITE_PARTY_SERVER_URL` tetap harus gagal hanya
karena env tersebut.
