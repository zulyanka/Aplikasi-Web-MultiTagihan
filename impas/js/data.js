/* =====================================================================
   data.js — Seluruh data dummy aplikasi (tidak ada API / database nyata).
   Semua nama, alamat, dan nomor di berkas ini FIKTIF.
   ===================================================================== */

/** Tanggal relatif terhadap hari ini (format ISO YYYY-MM-DD).
 *  Dipakai agar jatuh tempo selalu masuk akal kapan pun aplikasi didemokan. */
const hariKe = (selisih) => {
  const t = new Date();
  t.setDate(t.getDate() + selisih);
  return [t.getFullYear(), String(t.getMonth() + 1).padStart(2, '0'), String(t.getDate()).padStart(2, '0')].join('-');
};

/* ---------- Kategori layanan ----------
   Warna ikon tiap layanan diatur di css/dasar.css lewat kelas .w-{kunci}. */
const KATEGORI = {
  pln:      { nama: 'Listrik PLN',    ikon: 'petir', admin: 2500 },
  pdam:     { nama: 'Air PDAM',       ikon: 'tetes', admin: 2500 },
  internet: { nama: 'Internet',       ikon: 'wifi', admin: 2500 },
  seminar:  { nama: 'Seminar & event', ikon: 'tiket', admin: 0 },
  spp:      { nama: 'Biaya kuliah',   ikon: 'toga',  admin: 0 },
  pulsa:    { nama: 'Pulsa',          ikon: 'hp',  admin: 1500 },
  paket:    { nama: 'Paket data',     ikon: 'sinyal',  admin: 1500 },
  saldo:    { nama: 'Isi saldo',      ikon: 'dompet',  admin: 0 },
};

/* ---------- Tagihan umum ----------
   status 'paid' = sudah lunas sejak awal (untuk menguji edge case).     */
const billData = {
  pln: {
    '520011223344': { name: 'Ratna Wulandari', address: 'Jl. Melati No. 12, Pamulang', info: 'R-1 / 1.300 VA, 186 kWh', amount: 268700, denda: 0, due: hariKe(6), status: 'unpaid' },
    '520022334455': { name: 'Hendra Gunawan', address: 'Jl. Kenanga Raya No. 7, Ciputat', info: 'R-1 / 900 VA, 121 kWh', amount: 163600, denda: 0, due: hariKe(3), status: 'unpaid' },
    '520033445566': { name: 'Toko Sumber Rejeki', address: 'Ruko Anggrek Blok B2, Serpong', info: 'B-1 / 2.200 VA, 402 kWh', amount: 580900, denda: 5000, due: hariKe(-4), status: 'unpaid' },
    '520044556677': { name: 'Maya Puspitasari', address: 'Perum Griya Asri C5/9, Depok', info: 'R-2 / 3.500 VA, 515 kWh', amount: 875300, denda: 0, due: hariKe(9), status: 'unpaid' },
    '520055667788': { name: 'Agus Prasetyo', address: 'Jl. Cempaka No. 31, Bogor', info: 'R-1 / 1.300 VA, 98 kWh', amount: 141600, denda: 0, due: hariKe(5), status: 'paid' },
  },
  pdam: {
    '1100220033': { name: 'Siti Rahmawati', address: 'Jl. Flamboyan No. 4, Tangerang', info: 'Rumah tangga A, 18 m³', amount: 92500, denda: 0, due: hariKe(8), status: 'unpaid' },
    '1100220044': { name: 'Bambang Sutrisno', address: 'Gg. Mawar III No. 15, Ciputat', info: 'Rumah tangga B, 27 m³', amount: 148200, denda: 10000, due: hariKe(-9), status: 'unpaid' },
    '1100220055': { name: 'Warung Bu Ning', address: 'Jl. Surya Kencana No. 88, Pamulang', info: 'Niaga kecil, 41 m³', amount: 263400, denda: 0, due: hariKe(2), status: 'unpaid' },
  },
  internet: {
    '122300451001': { name: 'Dewi Anggraini', address: 'Jl. Teratai No. 21, Serpong', info: 'Fiber 30 Mbps', amount: 289000, denda: 0, due: hariKe(4), status: 'unpaid' },
    '122300451002': { name: 'Kos Putra Mandiri', address: 'Jl. Pelajar No. 3, Pamulang', info: 'Fiber 100 Mbps', amount: 485000, denda: 0, due: hariKe(11), status: 'unpaid' },
    '122300451003': { name: 'Fajar Ramadhan', address: 'Jl. Dahlia No. 17, Depok', info: 'Fiber 50 Mbps', amount: 355000, denda: 25000, due: hariKe(-6), status: 'unpaid' },
  },
  seminar: {
    'WEBDEV2026': { name: 'Nadia Kusuma', address: 'Auditorium Gedung A, lantai 3', info: 'Seminar Frontend Modern', amount: 75000, denda: 0, due: hariKe(7), status: 'unpaid' },
    'UIUX26A014': { name: 'Rizky Maulana', address: 'Daring lewat Zoom', info: 'Workshop UI/UX Mobile', amount: 125000, denda: 0, due: hariKe(12), status: 'unpaid' },
    'CYBER26B07': { name: 'Lina Marlina', address: 'Aula Perpustakaan', info: 'Kuliah Umum Keamanan Siber', amount: 50000, denda: 0, due: hariKe(1), status: 'unpaid' },
  },
};

/* ---------- Biaya kuliah ---------- */
const NAMA_SEMESTER = { 20261: 'Ganjil 2026/2027', 20252: 'Genap 2025/2026' };

/** Membuat daftar cicilan satu semester beserta kode tagihan 15 digit yang unik. */
const buatCicilan = (nim, semester, daftar) =>
  daftar.map(([desc, amount, status], i) => ({
    id: i + 1,
    kode: `98${semester}${nim.slice(-6)}${String(i + 1).padStart(2, '0')}`,
    desc: desc.startsWith('SPP') ? `SPP Semester ${NAMA_SEMESTER[semester]} - ${desc.slice(4)}` : desc,
    amount,
    status,
  }));

const sppData = {
  '202410110001': {
    name: 'Arif Budiman', prodi: 'Teknik Informatika S1',
    semester: {
      20261: buatCicilan('202410110001', 20261, [
        ['SPP Cicilan ke-1', 450000, 'paid'], ['SPP Cicilan ke-2', 450000, 'paid'],
        ['SPP Cicilan ke-3', 450000, 'unpaid'], ['SPP Cicilan ke-4', 450000, 'unpaid'],
        ['SPP Cicilan ke-5', 450000, 'unpaid'], ['Tagihan UTS', 200000, 'paid'],
        ['Tagihan UAS', 200000, 'unpaid'], ['Praktikum Pemrograman Web', 150000, 'unpaid'],
      ]),
      20252: buatCicilan('202410110001', 20252, [
        ['SPP Cicilan ke-1', 425000, 'paid'], ['SPP Cicilan ke-2', 425000, 'paid'],
        ['SPP Cicilan ke-3', 425000, 'paid'], ['SPP Cicilan ke-4', 425000, 'paid'],
        ['Tagihan UTS', 200000, 'unpaid'], ['Tagihan UAS', 200000, 'paid'],
      ]),
    },
  },
  '202410110002': {
    name: 'Putri Ayu Lestari', prodi: 'Sistem Informasi S1',
    semester: {
      20261: buatCicilan('202410110002', 20261, [
        ['SPP Cicilan ke-1', 500000, 'paid'], ['SPP Cicilan ke-2', 500000, 'unpaid'],
        ['SPP Cicilan ke-3', 500000, 'unpaid'], ['SPP Cicilan ke-4', 500000, 'unpaid'],
        ['Tagihan UTS', 225000, 'unpaid'], ['Tagihan UAS', 225000, 'unpaid'],
        ['Praktikum Basis Data', 175000, 'unpaid'],
      ]),
    },
  },
  '202310110003': {
    name: 'Dimas Saputra', prodi: 'Teknik Informatika S1',
    semester: {
      20261: buatCicilan('202310110003', 20261, [
        ['SPP Cicilan ke-1', 450000, 'unpaid'], ['SPP Cicilan ke-2', 450000, 'unpaid'],
        ['SPP Cicilan ke-3', 450000, 'unpaid'], ['Tagihan UTS', 200000, 'unpaid'],
        ['Tagihan UAS', 200000, 'unpaid'], ['Bimbingan Kerja Praktik', 350000, 'unpaid'],
      ]),
    },
  },
  '202210110004': {
    name: 'Intan Permatasari', prodi: 'Akuntansi S1', // seluruhnya lunas
    semester: {
      20261: buatCicilan('202210110004', 20261, [
        ['SPP Cicilan ke-1', 475000, 'paid'], ['SPP Cicilan ke-2', 475000, 'paid'],
        ['SPP Cicilan ke-3', 475000, 'paid'], ['Tagihan UTS', 200000, 'paid'],
        ['Tagihan UAS', 200000, 'paid'], ['Bimbingan Skripsi', 750000, 'paid'],
      ]),
    },
  },
};
// Kode contoh persis seperti di lembar soal: 986248962486438 | tagihan UTS | Semester 20252 | Belum Lunas
sppData['202410110001'].semester[20252][4].kode = '986248962486438';

/* ---------- Pulsa & paket data ----------
   Logo resmi adalah merek dagang, jadi memakai lencana inisial buatan sendiri. */
const PROVIDER = {
  telkomsel: { nama: 'Telkomsel', inisial: 'T', bg: '#D3122A', fg: '#fff', prefix: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'] },
  xl:        { nama: 'XL Axiata', inisial: 'XL', bg: '#1C3F94', fg: '#fff', prefix: ['0817', '0818', '0819', '0859', '0877', '0878'] },
  indosat:   { nama: 'Indosat Ooredoo', inisial: 'IO', bg: '#FFC629', fg: '#2B2200', prefix: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'] },
  tri:       { nama: 'Tri', inisial: '3', bg: '#3A3F47', fg: '#fff', prefix: ['0895', '0896', '0897', '0898', '0899'] },
  smartfren: { nama: 'Smartfren', inisial: 'SF', bg: '#C2185B', fg: '#fff', prefix: ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'] },
  axis:      { nama: 'Axis', inisial: 'AX', bg: '#6B2FA0', fg: '#fff', prefix: ['0831', '0832', '0833', '0838'] },
};
const NOMINAL_PULSA = [10000, 25000, 50000, 100000, 200000];
const PAKET_DATA = {
  telkomsel: [['Internet 5 GB', '7 hari', 32000], ['Internet 14 GB', '30 hari', 78000], ['Internet 30 GB', '30 hari', 125000], ['Nonton 10 GB', '30 hari', 60000]],
  xl:        [['Internet 6 GB', '7 hari', 28000], ['Internet 16 GB', '30 hari', 69000], ['Internet 35 GB', '30 hari', 110000], ['Malam 12 GB', '30 hari', 35000]],
  indosat:   [['Internet 7 GB', '7 hari', 27000], ['Internet 18 GB', '30 hari', 65000], ['Internet 40 GB', '30 hari', 105000], ['Pelajar 10 GB', '30 hari', 30000]],
  tri:       [['Internet 8 GB', '7 hari', 25000], ['Internet 20 GB', '30 hari', 60000], ['Internet 45 GB', '30 hari', 99000], ['Harian 2 GB', '1 hari', 7000]],
  smartfren: [['Internet 8 GB', '7 hari', 24000], ['Internet 22 GB', '30 hari', 62000], ['Internet 50 GB', '30 hari', 100000], ['Harian 1 GB', '1 hari', 5000]],
  axis:      [['Internet 5 GB', '7 hari', 22000], ['Internet 15 GB', '30 hari', 55000], ['Internet 30 GB', '30 hari', 89000], ['Gim 4 GB', '30 hari', 18000]],
};

/* ---------- Metode pembayaran ---------- */
const BANK = {
  bca:     { nama: 'BCA', warna: '#1560BD', kode: '014', app: 'm-BCA' },
  bni:     { nama: 'BNI', warna: '#D9560B', kode: '009', app: 'aplikasi BNI' },
  mandiri: { nama: 'Mandiri', warna: '#1B3A6B', kode: '008', app: 'Livin’' },
  bri:     { nama: 'BRI', warna: '#0A5CA8', kode: '002', app: 'BRImo' },
  bsi:     { nama: 'BSI', warna: '#0B8A83', kode: '451', app: 'BSI Mobile' },
};
const LOKASI_TELLER = [
  { nama: 'Loket Impas Pamulang', alamat: 'Jl. Surya Raya No. 10, Pamulang', jam: 'Senin–Sabtu, 08.00–16.00' },
  { nama: 'Loket Impas Serpong', alamat: 'Ruko Taman Niaga Blok C3, Serpong', jam: 'Senin–Jumat, 08.00–15.00' },
  { nama: 'Kasir Kampus', alamat: 'Gedung Rektorat lantai 1, loket 4', jam: 'Senin–Jumat, 09.00–15.00' },
];
const DURASI_QRIS = 5 * 60; // detik

const FAQ = [
  ['Apakah uang saya benar-benar terpotong?', 'Tidak. Impas adalah tugas kuliah. Saldo, tagihan, nomor VA, dan QR semuanya simulasi, jadi jangan mentransfer uang sungguhan.'],
  ['Di mana data transaksi saya disimpan?', 'Di localStorage browser ini saja. Kalau pindah browser, pindah perangkat, atau menghapus data situs, riwayatnya tidak ikut.'],
  ['Kenapa tagihan saya tidak ditemukan?', 'Aplikasi hanya mengenali nomor contoh. Pakai nomor dari tabel “Nomor untuk uji coba” di halaman ini.'],
  ['QR saya kedaluwarsa, bagaimana?', 'QR berlaku 5 menit. Tekan “Buat QR baru” untuk mendapat kode baru dengan waktu penuh.'],
  ['Kalau riwayat dihapus, apakah tagihan jadi belum lunas lagi?', 'Tidak. Menghapus riwayat hanya mengosongkan daftar transaksi. Untuk mengulang dari awal, pakai “Reset semua data” di halaman Profil.'],
];
