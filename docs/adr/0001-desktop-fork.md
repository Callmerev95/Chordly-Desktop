# ADR-0001: Fork desktop Chordly dari upstream PC v1.12

- Status: Accepted
- Tanggal: 2026-12-26
- Tiket: #2 (T0)

## Konteks

Chordly Desktop adalah fork dari baseline upstream PC tag `v1.12`
(commit `8d66c75b695f1b9fc340c89d3c8dd0fe41493ddc`). Source baseline diimpor
ke branch `main` repo `Callmerev95/Chordly-Desktop` sebagai satu commit awal,
tanpa membawa history Git upstream.

Baseline berupa workspace pnpm dengan aplikasi Electron + TypeScript + React,
paket `app`, `desktop`, `extension`, dan `shared`. Rebrand dan perubahan
perilaku dikerjakan bertahap di tiket lanjutan; T0 hanya menyediakan baseline
dan keputusan arsitektur.

## Keputusan

1. **Versi awal desktop:** `1.9.8`.
   - Baseline source masih membawa versi upstream; perubahan versi dilakukan
     di T1.
2. **Connect desktop:** dinonaktifkan/disembunyikan dulu sampai Android Chordly
   memport Connect. Implementasi ada di T4.
3. **Extension:** ikut dibundle bersama desktop dan di-rebrand pada tiket
   terkait.
4. **Party server:** `https://chordly-party.thevibehosting.com`.
5. **Release/update/model target:** `Callmerev95/Chordly-Desktop`.
6. **Lisensi dan atribusi:** proyek tetap GPLv3. `LICENSE` dan atribusi upstream
   pada baseline wajib dipertahankan. Source baseline tidak diubah di T0.
7. **Strategi rebrand:** identitas build/package dikerjakan di T1, UI/teks/aset
   di T2, endpoint/layanan di T3, Connect di T4, extension/auth bridge di T5,
   CI/packaging di T6, lalu test/smoke/security dan release 1.9.8.

## Baseline check

Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.

| Perintah | Exit | Ringkasan |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | 5 workspace project, 462 package terpasang, lockfile valid |
| `pnpm typecheck` | 0 | `shared`, `app`, `desktop`, `extension` lolos |
| `pnpm test` | 0 | 97 test file, 563 test lolos (`shared` 4, `app` 491, `desktop` 68) |
| `pnpm build` | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL` belum di-set di `app/vite.config.ts` |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | Build `app`, `desktop`, dan `extension` (Chrome + Firefox) sukses |

Catatan: `pnpm build` tanpa env memang dirancang gagal oleh baseline karena
party server harus disetel saat build. Tidak ada source yang diubah untuk
melewati baseline check.

## Konsekuensi dan risiko

- Source baseline masih memuat identitas, teks, aset, endpoint, dan package
  upstream sampai T1–T6 selesai.
- Fitur Connect masih tersedia di baseline; harus dinonaktifkan sebelum rilis
  desktop pertama (T4).
- Build produksi membutuhkan `VITE_PARTY_SERVER_URL`. Fitur addon auth dan
  Last.fm membutuhkan build-time secret; tanpa itu fitur terkait nonaktif.
- Toolchain dikunci ke Node 22 dan pnpm `12.11.2` sesuai `packageManager`.
- Release/update/model target dan endpoint pihak ketiga harus diaudit ulang
  sebelum distribusi.
- Distribusi wajib mematuhi GPLv3: sertakan source yang sesuai dan pertahankan
  `LICENSE` serta atribusi upstream.
