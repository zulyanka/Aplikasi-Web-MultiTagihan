# Impas

Aplikasi web simulasi pembayaran tagihan multi-layanan, biaya kuliah, pulsa, dan paket data. Dibuat untuk UAS Pemrograman Web 2 dengan HTML, CSS, dan Vanilla JavaScript tanpa backend.

"Impas" berarti tidak ada lagi utang di kedua pihak. Logonya tanda sama dengan: yang ditagih sama dengan yang dibayar.

| | |
|---|---|
| Nama | Zulyan |
| NIM | 231011403446 |
| Kelas | TPLE016 |
| Link demo | https://github.com/zulyanka/Aplikasi-Web-MultiTagihan |
| Video YouTube | https://youtu.be/f3AbQb_R6No |

> Semua transaksi hanya simulasi. Nama, nomor, VA, dan QR di aplikasi ini fiktif.


Tidak perlu instalasi atau server. Tanpa internet pun aplikasi tetap jalan, karena salinan pustaka CDN ada di `assets/vendor`.

## Tampilan

| Desktop | Mobile |
|---|---|
| ![Beranda desktop](docs/screenshots/desktop-beranda.png) | ![Beranda mobile](docs/screenshots/mobile-beranda.png) |
| ![Biaya kuliah desktop](docs/screenshots/desktop-kuliah.png) | ![Biaya kuliah mobile](docs/screenshots/mobile-kuliah.png) |
| ![Tagihan desktop](docs/screenshots/desktop-tagihan.png) | ![Pulsa mobile](docs/screenshots/mobile-pulsa.png) |
| ![Pembayaran desktop](docs/screenshots/desktop-bayar.png) | ![Pembayaran mobile](docs/screenshots/mobile-bayar.png) |
| ![Riwayat mode gelap](docs/screenshots/desktop-riwayat-gelap.png) | ![Struk mobile](docs/screenshots/mobile-struk.png) |

## Fitur

### Wajib

- **Beranda:** saldo simulasi, banner promo yang bisa digeser, akses cepat 7 layanan, tagihan tersimpan, isi pulsa cepat.
- **Bayar tagihan:** Listrik (5 nomor), PDAM (3), Internet (3), Seminar (3), lengkap dengan denda dan jatuh tempo.
- **Biaya kuliah:** cari dengan NIM (4 mahasiswa, 6–8 tagihan per semester), centang beberapa cicilan, total otomatis. Bisa juga dicari dengan kode tagihan 15 digit.
- **Pulsa dan paket data:** 6 provider, deteksi otomatis dari awalan nomor, nominal bebas, pratinjau langsung.
- **Tiga metode pembayaran:** Virtual Account (5 bank, nomor unik), QRIS (hitung mundur 5 menit), Teller (kode dan lokasi loket).
- **Alur pembayaran:** pilih metode, konfirmasi, loading, struk, tersimpan ke localStorage.
- **Riwayat:** tabel, pencarian, filter layanan dan waktu, lihat ulang struk, hapus riwayat.
- **Pendukung:** validasi real-time dan saat submit, toast, skeleton dan spinner, modal, cetak struk, responsif.

### Tambahan

- Mode gelap dan terang, mengikuti pengaturan perangkat lalu bisa diganti manual.
- Unduh struk PDF (jsPDF) dan grafik pengeluaran per layanan (Chart.js).
- Saldo yang bisa diisi dan dipakai membayar.
- Simpan nomor langganan, lengkap dengan pengingat jatuh tempo di Beranda.
- Login simulasi, halaman bantuan, dan pengecek nomor VA.
- Animasi struk keluar dari printer dan cap LUNAS. Otomatis mati bila perangkat memakai "kurangi gerakan".
- Aksesibilitas: HTML semantik, label dan ARIA, navigasi keyboard, fokus terlihat.

## Nomor untuk uji coba

| Layanan | Nomor | Kondisi |
|---|---|---|
| PLN | `520011223344` | Belum lunas |
| PLN | `520033445566` | Terlambat, ada denda |
| PLN | `520055667788` | Sudah lunas |
| PDAM | `1100220044` | Ada denda |
| Internet | `122300451001` | Belum lunas |
| Seminar | `WEBDEV2026` | Belum lunas |
| NIM | `202410110001` | 2 semester, 8 dan 6 tagihan |
| NIM | `202210110004` | Semua lunas |
| Kode tagihan | `986248962486438` | Tagihan UTS, semester 20252, belum lunas |

Daftar lengkap ada di halaman Bantuan. Untuk mengulang dari awal, buka Profil lalu **Reset semua data**.

## Edge case yang ditangani

| Kondisi | Hasil |
|---|---|
| NIM atau nomor pelanggan tidak terdaftar | Pesan jelas dan saran memakai nomor contoh |
| Membayar tagihan yang sudah lunas | Tombol bayar hilang, cap LUNAS tampil, dan pencatatan ganda ditolak |
| Nomor HP salah awalan, kurang, atau terlalu panjang | Pesan error sesuai masalahnya |
| Provider tidak cocok dengan nomor | Ditolak, disebutkan provider yang benar |
| Bayar tanpa memilih metode atau bank | Pesan error, pembayaran tidak diproses |
| QR kedaluwarsa | Pembayaran diblokir sampai QR baru dibuat |
| Saldo kurang | Ditolak, ditampilkan kekurangannya |
| Pindah kategori saat data dimuat | Hasil lama diabaikan |
| Data localStorage rusak | Kembali ke data awal, aplikasi tetap jalan |
| Hapus riwayat | Minta konfirmasi, tagihan yang sudah dibayar tetap lunas |

## Struktur kode

```
index.html            Kerangka semua halaman dan dialog
css/dasar.css         Token warna, huruf, kerangka responsif
css/komponen.css      Tombol, isian, struk, dialog, toast
css/halaman.css       Gaya khusus tiap halaman
css/cetak.css         Gaya saat struk dicetak
js/data.js            Data dummy
js/utils.js           Format, validasi, pembuat kode (tanpa DOM)
js/store.js           State dan localStorage
js/ui.js              Toast, konfirmasi, loading, tema
js/struk.js           Struk, cetak, PDF
js/bayar.js           Alur pembayaran bersama
js/views/             Satu berkas per halaman
js/app.js             Router dan inisialisasi
```

Alur data: pengguna berinteraksi di `views`, `bayar.js` memproses, `store.js` menyimpan lalu mengirim event `impas:berubah`, dan halaman yang tampil merender ulang.

## Pustaka

qrcodejs 1.0.0, jsPDF 2.5.2, dan Chart.js 4.4.9 lewat CDN. Huruf Plus Jakarta Sans dan Spline Sans Mono disimpan lokal.
