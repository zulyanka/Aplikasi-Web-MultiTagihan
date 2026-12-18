/* =====================================================================
   app.js — Titik masuk: router SPA berbasis hash dan inisialisasi.
   Contoh alamat: index.html#tagihan/pdam, index.html#pulsa/paket
   ===================================================================== */
(() => {
  const HALAMAN = {
    beranda: { judul: 'Beranda', buka: ViewBeranda.render },
    tagihan: { judul: 'Bayar Tagihan', buka: ViewTagihan.buka },
    kuliah:  { judul: 'Biaya Kuliah', buka: ViewKuliah.buka },
    pulsa:   { judul: 'Pulsa & Paket', buka: ViewPulsa.buka },
    riwayat: { judul: 'Riwayat', buka: ViewRiwayat.render },
    profil:  { judul: 'Profil', buka: ViewProfil.render },
    bantuan: { judul: 'Bantuan', buka: () => {} },
  };
  let aktif = null;

  function rute() {
    const [nama, sub, id] = location.hash.slice(1).split('/');
    const tujuan = Object.hasOwn(HALAMAN, nama) ? nama : 'beranda';
    $$('dialog[open]').forEach((d) => d.close()); // tombol Back menutup dialog
    $$('main > section').forEach((s) => { s.hidden = s.id !== tujuan; });
    $$('[data-nav]').forEach((a) => (a.dataset.nav === tujuan ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    document.title = `${HALAMAN[tujuan].judul} | Impas`;
    HALAMAN[tujuan].buka(sub, id);
    if (aktif && aktif !== tujuan) { window.scrollTo(0, 0); $(`#${tujuan} h1`).focus({ preventScroll: true }); }
    aktif = tujuan;
  }

  // Inisialisasi setiap modul satu kali
  [Bayar, ViewBeranda, ViewTagihan, ViewKuliah, ViewPulsa, ViewRiwayat, ViewProfil, ViewBantuan].forEach((m) => m.siap());

  // Data berubah: render ulang bagian yang bergantung pada state
  document.addEventListener('impas:berubah', () => {
    UI.terapkanTema();
    ViewProfil.render();
    if (aktif === 'beranda') ViewBeranda.render();
    if (aktif === 'riwayat') ViewRiwayat.render();
  });

  // Aksi global
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-aksi="tema"]')) Store.setTema(document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap');
    const s = e.target.closest('[data-struk-id]');
    if (s) { const t = Store.get().transaksi.find((x) => x.id === s.dataset.strukId); if (t) Struk.tampilkan(t); }
    if (e.target.closest('[data-tutup]')) e.target.closest('dialog').close();
    if (e.target.matches('dialog[data-klik-luar]')) e.target.close(); // klik area gelap
  });
  $('#lewati').addEventListener('click', (e) => { e.preventDefault(); $('main > section:not([hidden]) h1').focus(); });
  $('#dlg-muat').addEventListener('cancel', (e) => e.preventDefault()); // Esc tidak membatalkan proses
  $('#dlg-muat').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { UI.terapkanTema(); if (aktif === 'riwayat') ViewRiwayat.render(); });
  window.addEventListener('hashchange', rute);

  UI.terapkanTema();
  ViewProfil.render();
  rute();
  document.fonts?.ready.then(() => { if (aktif === 'riwayat') ViewRiwayat.render(); });
})();
