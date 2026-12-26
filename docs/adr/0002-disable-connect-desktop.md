# ADR-0002: Disable desktop Connect until Android supports it

- Status: Accepted
- Tanggal: 2026-12-26
- Tiket: #6 (T4)

## Konteks

Chordly Desktop mewarisi fitur Connect dari baseline upstream. Connect membuat
desktop mencari phone Chordly lewat mDNS/UDP, mendial port Connect, menyimpan
identitas/pairing di userData, dan menampilkan entry di Settings serta player.

Android Chordly belum memport Connect. Menampilkan entry yang tidak punya rekan
kompatibel membuat fitur tampak tersedia padahal tidak dapat dipakai, sekaligus
menjalankan discovery jaringan dan membuka socket yang tidak diperlukan.

ADR-0001 menetapkan Connect desktop dinonaktifkan/disembunyikan sementara, tetapi
implementasinya dipertahankan agar dapat diaktifkan kembali.

## Keputusan

1. **Satu saklar pusat:** `CONNECT_DESKTOP_ENABLED = false` di
   `shared/src/connect/protocol.ts`.
2. **UI disembunyikan dan route ditutup:**
   - Settings tidak menampilkan atau mencocokkan entry Connect to Phone.
   - Route `/settings/connect` tidak didaftarkan saat disabled.
   - Halaman Connect tetap ada, tetapi melakukan redirect ke `/settings` bila
     diakses langsung saat disabled.
   - Tombol devices di player mengembalikan `null`.
3. **Renderer tidak memulai sesi Connect:** akses ke `desktop.connect` melalui
   helper di `app/src/connect/session.ts` yang menghormati saklar. `startConnect`
   dan action Connect menjadi no-op saat disabled.
4. **Preload tidak mengekspos API Connect:** `bitchordDesktop.connect` tidak
   dibuat saat disabled.
5. **Main process tidak memasang IPC atau manager:** `main.ts` hanya memanggil
   `serveConnect` saat enabled; `serveConnect` sendiri fail-closed dan tidak
   mendaftarkan handler saat disabled.
6. **Manager fail-closed:** `ConnectManager.start`, `set`, `run`, dan `scanSoon`
   tidak melakukan apa pun saat disabled. Tidak ada load/write storage,
   `powerMonitor`, timer, panggilan discovery `browse`/`gateways`, atau socket.
7. **Kode dan protokol dipertahankan:** implementasi Connect, shared protocol,
   IPC, dan test perilaku aktif tidak dihapus. Nama internal tidak diubah:
   `_bitchord._tcp`, port `47231`, channel `bitchord-connect:*`,
   `bitchord-connect.json`, `bitchord://`, dan env/header internal lain.

## Konsekuensi

- Desktop tidak menawarkan Connect dan tidak menjalankan discovery/mDNS atau
  koneksi Connect selama saklar `false`.
- Data Connect lama di userData tidak dibaca atau diubah saat disabled. Jika
  fitur diaktifkan kembali, data lama dapat dipakai lagi.
- Fitur Connect tidak dapat diaktifkan dari UI, preload, maupun IPC saat
  disabled; empat lapisan guard memakai saklar yang sama.
- Perubahan perilaku ini sengaja mengunci produk pada kondisi "Connect belum
  tersedia". Test disabled akan gagal bila saklar diubah tanpa memperbarui
  ekspektasi produk.

## Aktivasi kembali

1. Pastikan Android Chordly sudah memport Connect dengan `CONNECT_VERSION = 1`,
   service `_bitchord._tcp`, port `47231`, path `/connect`, dan crypto yang
   kompatibel.
2. Ubah `CONNECT_DESKTOP_ENABLED` menjadi `true` di
   `shared/src/connect/protocol.ts`.
3. Perbarui test yang menegaskan kebijakan disabled agar menguji kondisi enabled
   (route terdaftar, entry Settings tampil, devices button tersedia, preload/IPC
   terdaftar, manager berjalan).
4. Jalankan typecheck, test, build dengan `VITE_PARTY_SERVER_URL`, dan smoke
   Electron. Uji pairing, reconnect, mDNS di Wi-Fi/hotspot/USB tether, serta
   konflik port `5353`/`47231`.
5. Periksa ulang izin firewall dan perilaku storage `bitchord-connect.json`.

## Risiko

- Mengaktifkan kembali Connect membuka lagi socket UDP mDNS dan koneksi ke port
  Connect; firewall atau layanan mDNS lain dapat menimbulkan prompt/konflik.
- Perbedaan protokol atau crypto dengan Android dapat membuat pairing gagal atau
  tidak kompatibel.
- Test aktif Connect memakai mock saklar `true`; saat re-enable, mock tersebut
  harus diselaraskan dengan nilai produksi agar tidak menyesatkan.
- Saklar ini bukan mekanisme keamanan untuk melindungi rahasia; ia adalah
  kontrol rilis/produk. Validasi input IPC dan boundary tetap wajib dipertahankan.
