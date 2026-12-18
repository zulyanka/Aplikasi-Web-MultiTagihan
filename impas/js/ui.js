/* =====================================================================
   ui.js — Komponen antarmuka yang dipakai bersama:
   ikon, toast, dialog konfirmasi, loading, validasi form, tema.
   ===================================================================== */
const $ = (sel, akar = document) => akar.querySelector(sel);
const $$ = (sel, akar = document) => [...akar.querySelectorAll(sel)];
const ikon = (nama) => `<svg class="ikon" aria-hidden="true"><use href="#i-${nama}"></use></svg>`;

const UI = {
  /* ---------- Toast: sukses, gagal, info ---------- */
  toast(pesan, jenis = 'info') {
    const wadah = $('#toast');
    const el = document.createElement('div');
    el.className = `toast toast-${jenis}`;
    el.setAttribute('role', jenis === 'gagal' ? 'alert' : 'status');
    el.innerHTML = `${ikon({ sukses: 'centang', gagal: 'awas', info: 'info' }[jenis])}<p>${esc(pesan)}</p>
      <button type="button" class="tombol-ikon" aria-label="Tutup notifikasi">${ikon('silang')}</button>`;
    wadah.append(el);
    // Di ponsel cukup satu toast supaya tidak menutupi tombol di bawahnya
    const maks = window.innerWidth < 720 ? 1 : 3;
    while (wadah.children.length > maks) wadah.firstElementChild.remove();
    // Popover membuat toast tampil di atas <dialog> yang sedang terbuka
    if (wadah.showPopover) { if (wadah.matches(':popover-open')) wadah.hidePopover(); wadah.showPopover(); }
    const tutup = () => { el.remove(); if (!wadah.children.length && wadah.hidePopover && wadah.matches(':popover-open')) wadah.hidePopover(); };
    $('button', el).addEventListener('click', tutup);
    setTimeout(tutup, 4500);
  },

  /* ---------- Dialog konfirmasi: mengembalikan Promise<boolean> ---------- */
  konfirmasi({ judul, isi, ya = 'Lanjutkan', bahaya = false }) {
    const d = $('#dlg-konfirmasi');
    $('h2', d).textContent = judul;
    $('.isi', d).innerHTML = isi;
    const tombol = $('[value="ya"]', d);
    tombol.textContent = ya;
    tombol.className = `tombol ${bahaya ? 'tombol-bahaya' : 'tombol-utama'}`;
    d.returnValue = '';
    d.showModal();
    return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'ya'), { once: true }));
  },

  /* ---------- Layar loading penuh ---------- */
  async muat(teks, kerja) {
    const d = $('#dlg-muat');
    $('p', d).textContent = teks;
    d.showModal();
    try { return await kerja(); } finally { d.close(); }
  },

  /* ---------- Tombol dengan spinner ---------- */
  tombolSibuk(btn, sibuk, teks) {
    if (sibuk) { btn.dataset.asli = btn.innerHTML; btn.innerHTML = `<span class="spinner" aria-hidden="true"></span>${teks}`; }
    else if (btn.dataset.asli) { btn.innerHTML = btn.dataset.asli; delete btn.dataset.asli; }
    btn.disabled = sibuk;
  },

  skeleton: (teks) => `<div class="skeleton" role="status"><span class="sr-only">${teks}</span><i></i><i></i><i></i><i></i></div>`,

  kosong: (namaIkon, judul, isi, aksi = '') =>
    `<div class="kosong">${ikon(namaIkon)}<h3>${judul}</h3><p>${isi}</p>${aksi}</div>`,

  /* ---------- Validasi real-time + saat submit ----------
     input harus punya <p id="{id}-pesan"> di dekatnya.               */
  pasangValidasi(input, aturan, rapi = rapikan) {
    const pesan = $(`#${input.id}-pesan`);
    const petunjuk = pesan.textContent;
    const periksa = (tegas) => {
      const h = aturan(rapi(input.value));
      const error = !h.ok && (!h.belum || tegas);
      input.setAttribute('aria-invalid', String(error));
      pesan.className = `pesan ${error ? 'pesan-salah' : h.ok && input.value ? 'pesan-sah' : ''}`;
      pesan.textContent = error || (input.value && !h.ok) ? h.pesan : h.ok && input.value ? 'Format sudah benar.' : petunjuk;
      return h.ok;
    };
    input.addEventListener('input', () => periksa(false));
    input.addEventListener('blur', () => { if (input.value) periksa(true); });
    return {
      /** Dipanggil saat submit: tampilkan error dan pindahkan fokus bila salah. */
      cek() { const ok = periksa(true); if (!ok) input.focus(); return ok; },
      nilai: () => rapi(input.value),
      isi(v) { input.value = v; periksa(false); },
      kosongkan() { input.value = ''; input.setAttribute('aria-invalid', 'false'); pesan.className = 'pesan'; pesan.textContent = petunjuk; },
    };
  },

  /** Di layar satu kolom, hasil ada di bawah form: gulir ke sana. */
  gulirKe(el) {
    if (window.innerWidth < 1000) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  },

  async salin(teks) {
    try { await navigator.clipboard.writeText(teks); }
    catch { // cadangan untuk file:// atau browser lama
      const t = document.createElement('textarea');
      t.value = teks; (document.activeElement?.closest('dialog') || document.body).append(t); t.select();
      document.execCommand('copy'); t.remove();
    }
    UI.toast('Nomor disalin.', 'sukses');
  },

  terapkanTema() {
    const t = Store.get().tema || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang');
    document.documentElement.dataset.tema = t;
    $('meta[name="theme-color"]').content = t === 'gelap' ? '#1A2029' : '#FFFFFF';
    $$('[data-aksi="tema"]').forEach((b) => {
      b.innerHTML = `${ikon(t === 'gelap' ? 'matahari' : 'bulan')}<span>${t === 'gelap' ? 'Mode terang' : 'Mode gelap'}</span>`;
      b.setAttribute('aria-label', t === 'gelap' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
    });
    return t;
  },
};
const t = Store.get().tema || 'terang';