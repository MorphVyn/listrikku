# ListrikKu MVP – rancangan

Sumber: PRD ListrikKu (17 Des 2026) dan desain Stitch "ListrikKu Auto Top-Up SaaS".

## Tujuan

Pemilik kos dengan banyak meter bisa membeli token per meter, menyimpan riwayat, mendapat pengingat, dan memantau anggaran dari satu tempat.

**Bukan tujuan MVP:** beli otomatis, tagihan penghuni, pesan WhatsApp, paket langganan, login OTP/Google, saldo.

## Pendekatan

| Cara | Keputusan |
| --- | --- |
| Supabase lokal di Docker, lalu dipasang ke cloud | **Dipakai.** Akun gratis sudah mencapai batas 2 proyek; pemilik memilih "bangun dulu, cloud nanti" |
| Langsung di cloud | Ditunda sampai ada slot proyek |
| Tampilan saja dengan data contoh | Ditolak; alur uang dan keamanan tidak teruji |

## Keputusan

- **Pembayaran:** sandbox Xendit, Payment Sessions (`POST /sessions`). Pemilihan QRIS/VA terjadi di halaman Xendit, bukan tab di aplikasi.
- **PPOB:** simulasi sampai penyedia dipilih. Semua token simulasi diberi label. Sistem menolak kunci Xendit live selama PPOB masih simulasi.
- **Status "dibayar"** hanya dari webhook dengan `x-callback-token` yang cocok. Tombol "Cek status" hanya membaca ulang database.
- **Tidak membeli dua kali:** `idempotency_key` unik per klik beli; pindah `dibayar → diproses` lewat satu UPDATE bersyarat, sehingga hanya satu proses yang menang.
- **Hasil PPOB tidak pasti:** tetap `diproses`; fungsi `reconcile` menanyakan status, tidak membeli ulang.
- **Gagal setelah dibayar:** refund diminta sekali ke Xendit. Kalau kanalnya tidak mendukung, transaksi ditandai perlu refund manual.
- **Antrean:** tabel `transactions` sudah berperan sebagai antrean; Supabase Queues tidak dipakai.
- **Pengingat:** tampil di dalam aplikasi; WhatsApp menyusul di Fase 1.
- **Biaya admin:** Rp 2.500 (angka dari desain Stitch), ditetapkan di server.

## Beda dari desain Stitch

| Desain | MVP |
| --- | --- |
| "Otomatis terisi", "pemantauan real-time" | Diganti "pengingat" dan "perkiraan", sesuai PRD |
| Aturan Auto Top-Up | Menjadi halaman Pengingat & Anggaran |
| Tagihan Penghuni, Paket Langganan, harga | Tidak ditampilkan |
| WhatsApp OTP, Google | Email dan sandi |

## Urutan kerja

1. Skema, RLS, dan tes akses data.
2. Edge Functions: `meters`, `buy-token`, `xendit-webhook`, `reconcile`; tes klik ganda, webhook ganda, gagal, dan timeout.
3. Layar: landing, masuk, dasbor, tambah meter, beli, transaksi/struk, riwayat + CSV, pengingat & anggaran.
4. Uji alur di browser, termasuk lebar 360 px.
