# Handoff T1 / Issue #3 — Rebrand identitas build & package

## Status T0

- Branch: `main`
- Commit baseline: `27deed70e7b17a42f4ff2fb7d5cfd55680259c4b`
  (`chore: import baseline upstream PC v1.12`)
- ADR: `docs/adr/0001-desktop-fork.md`
- Source: upstream PC tag `v1.12`, commit
  `8d66c75b695f1b9fc340c89d3c8dd0fe41493ddc`, diimpor tanpa `.git`, `node_modules`,
  atau artifact build.
- `LICENSE` dan atribusi baseline dipertahankan.

## Lingkungan dan hasil check

Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Sukses, 462 package terpasang |
| `pnpm typecheck` | 0 | Semua workspace lolos |
| `pnpm test` | 0 | 563 test lolos (97 file) |
| `pnpm build` | 1 | Gagal karena `VITE_PARTY_SERVER_URL` belum di-set |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | Sukses untuk `app`, `desktop`, `extension` Chrome + Firefox |

## Langkah pertama T1 / #3

1. Ganti scope package workspace menjadi `@chordly/*` dan sesuaikan seluruh
   referensi `workspace:*`/import.
2. Ganti nama, deskripsi, author, homepage, dan identitas package.
3. Set versi desktop ke `1.9.8`.
4. Ganti `appId`, `productName`, executable/artifact name, dan konfigurasi
   `electron-builder`.
5. Ganti icon, logo, window title, About/version, dan aset identitas build.
6. Pertahankan keputusan ADR: Connect desktop tetap belum diaktifkan (T4),
   extension tetap bundled, party server Chordly, release/update/model target
   `Callmerev95/Chordly-Desktop`.
7. Verifikasi ulang dengan:
   `pnpm install --frozen-lockfile`,
   `pnpm typecheck`,
   `pnpm test`,
   `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build`.

Jangan commit `node_modules`, output build, atau secret.
