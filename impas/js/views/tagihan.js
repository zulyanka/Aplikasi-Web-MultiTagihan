/* tagihan.js — Listrik, PDAM, Internet, Seminar: cek tagihan lalu bayar. */
const ViewTagihan = (() => {
  const TEKS = {
    pln:      { label: 'ID pelanggan PLN', petunjuk: '8–12 digit angka, tertera di meteran atau struk lama.', ket: 'Periode tagihan' },
    pdam:     { label: 'Nomor pelanggan PDAM', petunjuk: '8–12 digit angka, tertera di rekening air.', ket: 'Periode tagihan' },
    internet: { label: 'Nomor pelanggan internet', petunjuk: '8–12 digit angka, tertera di email tagihan.', ket: 'Periode tagihan' },
    seminar:  { label: 'Nomor referensi pendaftaran', petunjuk: '8–12 huruf dan angka dari email pendaftaran.', ket: 'Lokasi acara' },
  };
  let aktif = 'pln', hasil = null, urutan = 0, v;

  function siap() {
    $('#tab-tagihan').innerHTML = Object.keys(TEKS).map((k) =>
      `<label class="tab"><input type="radio" name="kategori" value="${k}"><span><i class="layanan-ikon w-${k}">${ikon(KATEGORI[k].ikon)}</i>${KATEGORI[k].nama}</span></label>`).join('');
    $('#tab-tagihan').addEventListener('change', (e) => { location.hash = `tagihan/${e.target.value}`; });
    $('#tagihan-nomor').addEventListener('input', () => { if (hasil) bersihkan(); });
    v = UI.pasangValidasi($('#tagihan-nomor'), (x) => (aktif === 'seminar' ? Validasi.seminar(x) : Validasi.pelanggan(x)));
    $('#form-tagihan').addEventListener('submit', cek);
    $('#contoh-tagihan').addEventListener('click', (e) => {
      const b = e.target.closest('[data-n]');
      if (b) { bersihkan(); v.isi(b.dataset.n); $('#form-tagihan').requestSubmit(); }
    });
    $('#hasil-tagihan').addEventListener('click', (e) => { 
      if (e.target.closest('[data-bayar]')) lanjut();
      if (e.target.closest('[data-simpan]')) UI.toast(Store.gantiSimpan(kunci()) ? 'Nomor disimpan. Tagihannya tampil di Beranda.' : 'Nomor dihapus dari daftar tersimpan.', 'sukses');
    });
    document.addEventListener('impas:berubah', () => hasil && tampil());
  }

  function bersihkan() { hasil = null; urutan++; $('#hasil-tagihan').innerHTML = awal(); }
  const awal = () => UI.kosong('struk', 'Tagihan akan muncul di sini', 'Masukkan nomor lalu tekan Cek Tagihan.');

  /** id terisi bila dibuka dari daftar tersimpan, misalnya #tagihan/pln/520011223344 */
  function buka(sub, id) {
    const baru = TEKS[sub] ? sub : 'pln';
    if (baru !== aktif || !$('#contoh-tagihan').innerHTML) {
      aktif = baru;
      v.kosongkan();
      bersihkan();
      UI.tombolSibuk($('#form-tagihan button[type=submit]'), false);
      $('#tagihan-label').textContent = TEKS[aktif].label;
      $('#tagihan-nomor').inputMode = aktif === 'seminar' ? 'text' : 'numeric';
      $('#tagihan-nomor-pesan').textContent = TEKS[aktif].petunjuk;
      $('#contoh-tagihan').innerHTML = Object.entries(billData[aktif]).map(([n, d]) => `<button type="button" class="pil-tombol" data-n="${n}"><b class="mono">${n}</b><small>${esc(d.name)}</small></button>`).join('');
    }
    $(`[name="kategori"][value="${aktif}"]`).checked = true;
    if (id) { bersihkan(); v.isi(id); $('#form-tagihan').requestSubmit(); }
  }

  async function cek(e) {
    e.preventDefault();
    if (!v.cek()) return;
    const nomor = v.nilai().toUpperCase(), kategori = aktif, saya = ++urutan;
    const btn = $('#form-tagihan button[type=submit]');
    UI.tombolSibuk(btn, true, 'Mengecek...');
    $('#hasil-tagihan').innerHTML = UI.skeleton('Mengecek tagihan');
    await tunggu();
    if (saya !== urutan) { if (kategori === aktif) UI.tombolSibuk(btn, false); return; } // pengguna sudah pindah
    UI.tombolSibuk(btn, false);
    const data = billData[kategori][nomor];
    if (!data) {
      hasil = null;
      $('#hasil-tagihan').innerHTML = UI.kosong('awas', 'Nomor tidak ditemukan', `${esc(nomor)} tidak terdaftar di ${KATEGORI[kategori].nama}. Periksa lagi nomornya atau pilih salah satu nomor contoh.`);
      return UI.toast('Nomor tidak ditemukan.', 'gagal');
    }
    hasil = { nomor, kategori, ...data };
    tampil();
    if (lunas()) UI.toast('Tagihan ini sudah lunas.', 'info');
    UI.gulirKe($('#hasil-tagihan'));
  }

  const kunci = () => `${hasil.kategori}:${hasil.nomor}`;
  const lunas = () => Store.sudahLunas(kunci(), hasil.status);
  const keterangan = () => (hasil.kategori === 'seminar' ? hasil.address : tanggal(hasil.due, { month: 'long', year: 'numeric' }));

  function tampil() {
    const h = hasil, disimpan = Store.get().tersimpan.includes(kunci()), sudah = lunas(), telat = !sudah && h.due < hariKe(0);
    const baris = (k, val, kelas = '') => `<div class="${kelas}"><dt>${k}</dt><dd>${val}</dd></div>`;
    $('#hasil-tagihan').innerHTML = `
      <article class="nota">
        <header class="kepala-layanan"><span class="layanan-ikon w-${h.kategori}">${ikon(KATEGORI[h.kategori].ikon)}</span>
          <div><h3>${esc(h.name)}</h3><p><span class="mono">${h.nomor}</span>${h.kategori === 'seminar' ? '' : `<br>${esc(h.address)}`}</p></div>
          <button type="button" class="tombol tombol-kecil tombol-simpan" data-simpan aria-pressed="${disimpan}">${ikon('simpan')}${disimpan ? 'Tersimpan' : 'Simpan'}</button></header>
        <dl>
          ${baris(TEKS[h.kategori].ket, esc(keterangan()))}
          ${baris(h.kategori === 'seminar' ? 'Acara' : 'Pemakaian / paket', esc(h.info))}
          ${baris('Jatuh tempo', `${tanggal(h.due)}${telat ? ' <span class="lencana lencana-awas">Terlambat</span>' : ''}`)}
        </dl>
        <dl>
          ${baris('Tagihan pokok', rupiah(h.amount))}
          ${baris('Denda', h.denda ? rupiah(h.denda) : 'Tidak ada')}
          ${baris('Total yang harus dibayar', sudah ? rupiah(0) : rupiah(h.amount + h.denda), 'total')}
        </dl>
        ${sudah ? `<div class="stempel"><b>LUNAS</b></div><p class="nota-info">Tagihan ini sudah lunas. Tidak ada yang perlu dibayar.</p>`
          : `<p class="nota-info">Biaya admin ${KATEGORI[h.kategori].admin ? rupiah(KATEGORI[h.kategori].admin) : 'gratis'} ditambahkan saat pembayaran.</p>
             <button type="button" class="tombol tombol-utama tombol-besar" data-bayar>Pilih metode pembayaran</button>`}
      </article>`;
  }

  function lanjut() {
    if (lunas()) return UI.toast('Tagihan ini sudah lunas.', 'info');
    const h = hasil;
    Bayar.buka({
      jenis: h.kategori, judul: KATEGORI[h.kategori].nama, nama: h.name, ref: h.nomor,
      rincian: [[h.kategori === 'seminar' ? 'Lokasi' : 'Periode', keterangan()], ['Keterangan', h.info]],
      items: [{ desc: 'Tagihan pokok', amount: h.amount }, ...(h.denda ? [{ desc: 'Denda', amount: h.denda }] : [])],
      kunci: [kunci()],
    });
  }

  return { siap, buka };
})();
