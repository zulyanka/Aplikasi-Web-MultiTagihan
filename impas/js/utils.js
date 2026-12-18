/* =====================================================================
   utils.js — Fungsi bantu murni: format, validasi, pembuat kode.
   Tidak menyentuh DOM maupun localStorage sehingga mudah diuji.
   ===================================================================== */

/* ---------- Format ---------- */
const rupiah = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');

const tanggal = (iso, opsi = { day: 'numeric', month: 'long', year: 'numeric' }) => {
  // 'YYYY-MM-DD' dibaca sebagai waktu lokal agar tidak bergeser satu hari
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return d.toLocaleDateString('id-ID', opsi);
};
const tanggalJam = (iso) =>
  `${tanggal(iso, { day: 'numeric', month: 'short', year: 'numeric' })}, ${new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;

/** Memecah angka panjang per 4 digit supaya mudah dibaca. */
const per4 = (s) => String(s).replace(/(.{4})(?=.)/g, '$1 ');

/** Mencegah XSS: wajib dipakai untuk setiap teks dari pengguna sebelum masuk innerHTML. */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Simulasi pemanggilan API: selesai setelah 800–1500 ms. */
const tunggu = (ms = 800 + Math.random() * 700) => new Promise((ok) => setTimeout(ok, ms));

/* ---------- Validasi ----------
   Setiap fungsi mengembalikan { ok, pesan, belum }.
   belum = true berarti isian belum lengkap (bukan salah), sehingga saat
   mengetik cukup tampil sebagai petunjuk, dan baru jadi error saat submit. */
const sah = () => ({ ok: true, pesan: '' });
const salah = (pesan) => ({ ok: false, pesan });
const belum = (pesan) => ({ ok: false, pesan, belum: true });

const Validasi = {
  pelanggan(v) {
    if (!v) return belum('Isi nomor pelanggan terlebih dahulu.');
    if (/\D/.test(v)) return salah('Nomor pelanggan hanya boleh berisi angka.');
    if (v.length < 8) return belum(`Nomor pelanggan 8–12 digit, baru ${v.length}.`);
    if (v.length > 12) return salah(`Nomor pelanggan maksimal 12 digit, ini ${v.length}.`);
    return sah();
  },
  seminar(v) {
    if (!v) return belum('Isi nomor referensi terlebih dahulu.');
    if (/[^a-z0-9]/i.test(v)) return salah('Nomor referensi hanya boleh berisi huruf dan angka.');
    if (v.length < 8) return belum(`Nomor referensi 8–12 karakter, baru ${v.length}.`);
    if (v.length > 12) return salah(`Nomor referensi maksimal 12 karakter, ini ${v.length}.`);
    return sah();
  },
  nim(v) {
    if (!v) return belum('Isi NIM terlebih dahulu.');
    if (/\D/.test(v)) return salah('NIM hanya boleh berisi angka.');
    if (v.length < 12) return belum(`NIM harus 12 digit, baru ${v.length}.`);
    if (v.length > 12) return salah(`NIM harus 12 digit, ini ${v.length}.`);
    return sah();
  },
  kodeTagihan(v) {
    if (!v) return belum('Isi kode tagihan terlebih dahulu.');
    if (/\D/.test(v)) return salah('Kode tagihan hanya boleh berisi angka.');
    if (v.length < 15) return belum(`Kode tagihan harus 15 digit, baru ${v.length}.`);
    if (v.length > 15) return salah(`Kode tagihan harus 15 digit, ini ${v.length}.`);
    return sah();
  },
  hp(v) {
    if (!v) return belum('Isi nomor HP tujuan.');
    if (/\D/.test(v)) return salah('Nomor HP hanya boleh berisi angka.');
    if (!'08'.startsWith(v.slice(0, 2))) return salah('Nomor HP harus diawali 08.');
    if (v.length >= 4 && !cariProvider(v)) return salah(`Awalan ${v.slice(0, 4)} tidak dikenali sebagai nomor seluler.`);
    if (v.length < 10) return belum(`Nomor HP 10–13 digit, baru ${v.length}.`);
    if (v.length > 13) return salah(`Nomor HP maksimal 13 digit, ini ${v.length}.`);
    return sah();
  },
  nominal(v, min = 5000, maks = 1000000) {
    if (!v) return belum('Isi nominal.');
    const n = Number(v);
    if (!Number.isInteger(n)) return salah('Nominal hanya boleh berisi angka.');
    if (n < min) return belum(`Nominal minimal ${rupiah(min)}.`);
    if (n > maks) return salah(`Nominal maksimal ${rupiah(maks)}.`);
    if (n % 1000) return belum('Nominal harus kelipatan Rp1.000.');
    return sah();
  },
  va(v) {
    if (!v) return belum('Isi nomor Virtual Account.');
    if (/\D/.test(v)) return salah('Nomor VA hanya boleh berisi angka.');
    if (v.length >= 3 && !bankDariVA(v)) return salah(`Awalan ${v.slice(0, 3)} bukan kode bank yang didukung.`);
    if (v.length < 16) return belum(`Nomor VA harus 16 digit, baru ${v.length}.`);
    if (v.length > 16) return salah(`Nomor VA harus 16 digit, ini ${v.length}.`);
    return sah();
  },
  nama(v) {
    if (!v.trim()) return belum('Isi nama kamu.');
    if (v.trim().length < 3) return belum('Nama minimal 3 huruf.');
    if (!/^[\p{L} .'’-]+$/u.test(v.trim())) return salah('Nama hanya boleh berisi huruf, spasi, titik, dan tanda petik.');
    return sah();
  },
  email(v) {
    if (!v) return belum('Isi alamat email.');
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? sah() : belum('Email belum lengkap, contoh: nama@kampus.ac.id.');
  },
};

/** Merapikan nomor tempelan: "+62 812-3456-7890" menjadi "081234567890". */
const rapikanHP = (v) => v.replace(/[\s().-]/g, '').replace(/^\+?62(?=8)/, '0');
/** Membuang spasi dan strip yang sering ikut saat menempel nomor. */
const rapikan = (v) => v.replace(/[\s-]/g, '');

const cariProvider = (hp) => Object.keys(PROVIDER).find((k) => PROVIDER[k].prefix.includes(hp.slice(0, 4))) || null;
const bankDariVA = (va) => Object.keys(BANK).find((k) => va.startsWith(BANK[k].kode)) || null;

/* ---------- Pembuat kode ---------- */
const angkaAcak = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
/** Nomor VA: 3 digit kode bank + 13 digit (8 digit waktu + 5 digit acak) = 16 digit. */
const buatVA = (bank) => BANK[bank].kode + String(Date.now()).slice(-8) + angkaAcak(5);
const buatKodeTeller = () => `${angkaAcak(4)}-${angkaAcak(4)}-${angkaAcak(4)}`;
const buatIdTransaksi = (w = new Date()) =>
  `IMP${w.getFullYear()}${String(w.getMonth() + 1).padStart(2, '0')}${String(w.getDate()).padStart(2, '0')}${angkaAcak(6)}`;
