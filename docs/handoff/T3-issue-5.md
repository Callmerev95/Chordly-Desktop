# Handoff T3 / Issue #5 — Konfigurasi endpoint & layanan desktop

## Status T2

- Branch: `main`.
- Commit T2: `chore: rebrand UI, assets, and documentation to Chordly`.
- Scope selesai: teks UI, settings, About/footer, tray, dialog, extension UI, aset non-build, README, `desktop/README.md`, `fixtures/README.md`, dan `docs/*.md`.
- `LICENSE` tidak diubah. Provenance ADR dan atribusi pihak ketiga tetap dipertahankan.
- Identitas build T1 tidak diubah: `@chordly/*`, desktop `1.9.8`, `appId` `com.callmerev95.chordly`, `productName` `Chordly`, manifest extension `Chordly`.
- `app/public/favicon.svg`, `desktop/build/*`, dan `extension/public/icon/*` tidak diubah di commit T2; aset build diselaraskan dengan ikon resmi Chordly app pada follow-up `chore: align brand assets with Chordly app`.

## Perubahan utama T2

- Semua copy UI yang terlihat pengguna memakai Chordly atau copy netral.
- Copy path download netral: "folder Musik" / "the Music folder"; path runtime tidak diubah.
- Footer Settings hanya menautkan `https://github.com/Callmerev95/Chordly-Desktop`; tautan donasi, website, Discord, developer, dan badge/repo lama dihapus.
- `Logo.png` diganti lockup Chordly.
- `app/src/assets/logo-mark.svg` diganti mark Chordly dari favicon, tetap `currentColor`, footprint komponen dipertahankan.
- `upi_support.jpg` dihapus.
- Fallback banner remote di `VersionNotesDialog.tsx` dihapus; dialog hanya memakai banner dari release notes.
- `README.md` ditulis ulang untuk Chordly.
- Test UI yang relevan diperbarui tanpa melemahkan assertion.

## Hasil verifikasi T2

Lingkungan: Node `v22.24.0`, pnpm `12.11.2`, macOS.

| Perintah | Exit | Hasil |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | Lockfile valid |
| `pnpm typecheck` | 0 | `shared`, `app`, `desktop`, `extension` lolos |
| `pnpm test` | 0 | 97 test file, 563 test lolos (`shared` 4, `desktop` 68, `app` 491) |
| `pnpm build` tanpa env | 1 | Gagal hanya karena `VITE_PARTY_SERVER_URL` belum di-set |
| `VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build` | 0 | `app`, `desktop`, extension Chrome + Firefox sukses |

Audit:
- Teks UI/docs untuk identitas lama: nol, kecuali identifier internal yang memang deferred.
- Referensi `upi_support.jpg` dan fallback banner remote: nol.
- `LICENSE`, ADR, handoff T1, aset build T1: tidak berubah.

## Sengaja belum diubah (scope T3–T6)

Jangan ubah di T2. Ticket berikutnya perlu menangani:

1. **Endpoint party dan invite**
   - `VITE_PARTY_SERVER_URL` dan default server di `app/src/config.ts`.
   - `INVITE_ORIGIN` di `app/src/party/invite.ts` (masih origin lama; itu endpoint, bukan copy UI).
2. **Extension origin**
   - Origin produksi/pages/dev di `extension/site.config.ts`; host permission hasil manifest masih memuat origin lama.
3. **Update checker**
   - `desktop/src/updateRelease.ts` dan test terkait masih menunjuk repo upstream.
4. **Model download**
   - URL model di `desktop/src/models.ts` masih menunjuk rilis upstream.
5. **Internal identifier**
   - Scheme media/cover/local/thumb/model/extension.
   - IPC channel, storage/localStorage key, IndexedDB name, mDNS service, nama file data/userData, path `Music/...`, env var build, header auth/addon, dan User-Agent.
   - Jangan rename tanpa tiket yang memadai karena menyentuh kompatibilitas data/protokol.
6. **Connect**
   - Masih ada di baseline; jangan diaktifkan/diimplementasikan sebelum T4.

## Langkah pertama T3 / #5

1. Baca issue #5 dan `docs/adr/0001-desktop-fork.md`.
2. Arahkan party server dan invite ke infrastruktur Chordly.
3. Arahkan update checker dan model download ke `Callmerev95/Chordly-Desktop`.
4. Audit URL, host permission, auth endpoint, Discord config, dan hapus endpoint upstream yang tidak dipakai.
5. Jangan sentuh logic extension/auth bridge di luar scope T3.
6. Verifikasi dengan Node 22 dan pnpm `12.11.2`:

```bash
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build
```

Catatan: `pnpm build` tanpa `VITE_PARTY_SERVER_URL` tetap harus gagal hanya karena env tersebut.
