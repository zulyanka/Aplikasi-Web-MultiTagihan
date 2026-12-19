/* =====================================================================
   store.js — State aplikasi. Satu objek JavaScript yang selalu
   disinkronkan ke localStorage. Modul lain tidak boleh menulis
   localStorage sendiri; semuanya lewat Store.
   ===================================================================== */
const Store = (() => {
  const KUNCI = 'impas:v1';
  const bawaan = () => ({
    user: null,          // { nama, nim, email } setelah login simulasi
    saldo: 1500000,
    tema: null,          // 'terang' | 'gelap' | null (ikut sistem)
    transaksi: [],       // terbaru di indeks 0
    tersimpan: ['pln:520011223344', 'internet:122300451001', 'pdam:1100220044'], // nomor langganan di Beranda
    lunas: {},           // { 'pln:5200…': 'IMP2026…' } tagihan yang dibayar di aplikasi
  });

  let state = muat();

  function muat() {
    try {
      const data = JSON.parse(localStorage.getItem(KUNCI));
      const s = { ...bawaan(), ...(data || {}) };
      if (!Array.isArray(s.transaksi)) s.transaksi = [];
      if (!s.lunas || typeof s.lunas !== 'object') s.lunas = {};
      if (!Array.isArray(s.tersimpan)) s.tersimpan = bawaan().tersimpan;
      if (!Number.isFinite(s.saldo)) s.saldo = bawaan().saldo;
      return s;
    } catch {
      return bawaan(); // data rusak atau localStorage diblokir
    }
  }

  /** Simpan lalu kabari semua tampilan agar merender ulang. */
  function simpan() {
    let tersimpan = true;
    try { localStorage.setItem(KUNCI, JSON.stringify(state)); } catch { tersimpan = false; }
    document.dispatchEvent(new CustomEvent('impas:berubah'));
    return tersimpan;
  }

  // Tab lain mengubah data: ikut memperbarui tab ini
  window.addEventListener('storage', (e) => {
    if (e.key === KUNCI || e.key === null) {
      state = muat();
      document.dispatchEvent(new CustomEvent('impas:berubah'));
    }
  });

  return {
    get: () => state,

    /** Status lunas = lunas dari data dummy ATAU sudah dibayar lewat aplikasi. */
    sudahLunas: (kunci, statusAwal) => statusAwal === 'paid' || kunci in state.lunas,

    /** Mencatat transaksi berhasil. Mengembalikan pesan error bila gagal, null bila sukses. */
    catat(trx, kunciTagihan = []) {
      state = muat(); // baca ulang: mungkin tab lain sudah membayar
      if (kunciTagihan.some((k) => k in state.lunas)) return 'Tagihan ini sudah lunas, jadi tidak dibayar dua kali.';
      if (trx.metode.kode === 'saldo') {
        if (state.saldo < trx.total) return 'Saldo tidak cukup.';
        state.saldo -= trx.total;
      }
      if (trx.jenis === 'saldo') state.saldo += trx.subtotal;
      kunciTagihan.forEach((k) => { state.lunas[k] = trx.id; });
      state.transaksi.unshift(trx);
      return simpan() ? null : 'Browser menolak menyimpan data. Transaksi hanya ada sampai halaman ditutup.';
    },

    /** Menyimpan atau melepas nomor langganan. Mengembalikan true bila sekarang tersimpan. */
    gantiSimpan(kunci) {
      const ada = state.tersimpan.includes(kunci);
      state.tersimpan = ada ? state.tersimpan.filter((k) => k !== kunci) : [...state.tersimpan, kunci];
      simpan();
      return !ada;
    },

    hapusRiwayat() { state.transaksi = []; simpan(); },
    reset() { const { tema } = state; state = { ...bawaan(), tema }; simpan(); },
    setUser(user) { state.user = user; simpan(); },
    setTema(tema) { state.tema = tema; simpan(); },

    /** Contoh riwayat supaya tabel, filter, dan grafik bisa langsung didemokan. */
    isiContoh() {
      const c = [
        [1, 'pulsa', 'Pulsa Telkomsel Rp50.000', '081234567890', 50000, 'qris', 'QRIS'],
        [4, 'pln', 'Listrik PLN', '520099887766', 214300, 'va', 'Virtual Account BCA'],
        [9, 'internet', 'Internet', '122300459999', 289000, 'va', 'Virtual Account Mandiri'],
        [16, 'spp', 'SPP Cicilan ke-2', '202410119999', 450000, 'teller', 'Teller / kasir'],
        [24, 'pdam', 'Air PDAM', '1100229999', 87600, 'qris', 'QRIS'],
        [38, 'paket', 'Paket Tri Internet 20 GB', '089612345678', 60000, 'saldo', 'Saldo Impas'],
        [47, 'spp', 'SPP Cicilan ke-1', '202410119999', 450000, 'va', 'Virtual Account BNI'],
        [55, 'seminar', 'Seminar & event', 'DATA26X001', 75000, 'qris', 'QRIS'],
      ].map(([hari, jenis, judul, ref, amount, kode, label]) => {
        const w = new Date(Date.now() - hari * 864e5);
        const admin = KATEGORI[jenis].admin;
        return {
          id: buatIdTransaksi(w), waktu: w.toISOString(), jenis, judul, nama: 'Data contoh', ref,
          rincian: [], items: [{ desc: judul, amount }], subtotal: amount, admin, total: amount + admin,
          metode: { kode, label, nomor: '' }, status: 'Berhasil',
        };
      });
      state.transaksi = [...state.transaksi, ...c].sort((a, b) => b.waktu.localeCompare(a.waktu));
      simpan();
    },
  };
})();
