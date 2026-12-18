/* kuliah.js — Fitur unggulan: cicilan SPP lewat NIM atau kode tagihan. */
const ViewKuliah = (() => {
  let mhs = null;            // { nim, semester } yang sedang tampil
  let tunggal = null;        // { nim, semester, item } hasil cari kode tagihan
  const dipilih = new Set(); // kode tagihan yang dicentang
  let vNim, vKode, urutan = 0;

  const kunci = (kode) => `spp:${kode}`;
  const lunas = (c) => Store.sudahLunas(kunci(c.kode), c.status);
  const lencana = (c) => (lunas(c) ? `<span class="lencana lencana-sah">${ikon('centang')}Lunas</span>` : '<span class="lencana lencana-awas">Belum lunas</span>');
  const daftar = () => sppData[mhs.nim].semester[mhs.semester];

  function siap() {
    vNim = UI.pasangValidasi($('#nim'), Validasi.nim);
    vKode = UI.pasangValidasi($('#kode'), Validasi.kodeTagihan);
    $('#tab-kuliah').addEventListener('change', (e) => gantiMode(e.target.value));
    $('#form-nim').addEventListener('submit', cariNim);
    $('#form-kode').addEventListener('submit', cariKode);

    $('#contoh-nim').innerHTML = Object.entries(sppData).map(([n, d]) => `<button type="button" class="pil-tombol" data-n="${n}"><b class="mono">${n}</b><small>${esc(d.name)}</small></button>`).join('');
    $('#contoh-kode').innerHTML = [['986248962486438', 'Tagihan UTS'], [sppData['202410110002'].semester[20261][2].kode, 'SPP cicilan ke-3']]
      .map(([n, t]) => `<button type="button" class="pil-tombol" data-n="${n}"><b class="mono">${n}</b><small>${t}</small></button>`).join('');
    $('#contoh-nim').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { vNim.isi(b.dataset.n); $('#form-nim').requestSubmit(); } });
    $('#contoh-kode').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { vKode.isi(b.dataset.n); $('#form-kode').requestSubmit(); } });

    const h = $('#hasil-kuliah');
    h.addEventListener('change', (e) => {
      if (e.target.id === 'semester') { mhs.semester = e.target.value; dipilih.clear(); tampilNim(); $('#semester').focus(); }
      if (e.target.id === 'pilih-semua') { daftar().filter((c) => !lunas(c)).forEach((c) => (e.target.checked ? dipilih.add(c.kode) : dipilih.delete(c.kode))); hitung(); }
      if (e.target.name === 'cicilan') { if (e.target.checked) dipilih.add(e.target.value); else dipilih.delete(e.target.value); hitung(); }
    });
    h.addEventListener('click', (e) => { if (e.target.closest('[data-bayar]')) lanjut(); });
    document.addEventListener('impas:berubah', () => {
      if (mhs) { [...dipilih].forEach((k) => kunci(k) in Store.get().lunas && dipilih.delete(k)); tampilNim(); }
      else if (tunggal) tampilKode();
    });
    kosong();
  }

  const kosong = () => { $('#hasil-kuliah').innerHTML = UI.kosong('toga', 'Cicilan akan muncul di sini', 'Cari dengan NIM untuk melihat satu semester, atau dengan kode tagihan untuk satu cicilan.'); };

  function gantiMode(mode) {
    $('#form-nim').hidden = mode !== 'nim';
    $('#form-kode').hidden = mode !== 'kode';
    $(`[name="mode-kuliah"][value="${mode}"]`).checked = true;
    urutan++; mhs = tunggal = null; dipilih.clear(); kosong();
  }

  /** Dipanggil router. NIM dari profil diisikan otomatis bila ada. */
  function buka() { const u = Store.get().user; if (u?.nim && !$('#nim').value && !mhs) vNim.isi(u.nim); }

  /** Pola bersama: tombol sibuk + skeleton + abaikan hasil bila pengguna sudah pindah. */
  async function ambil(form, teks, cari) {
    const saya = ++urutan, btn = $('button[type=submit]', form);
    mhs = tunggal = null; dipilih.clear();
    UI.tombolSibuk(btn, true, 'Mencari...');
    $('#hasil-kuliah').innerHTML = UI.skeleton(teks);
    await tunggu();
    UI.tombolSibuk(btn, false);
    if (saya === urutan) { cari(); UI.gulirKe($('#hasil-kuliah')); }
  }

  function cariNim(e) {
    e.preventDefault();
    if (!vNim.cek()) return;
    const nim = vNim.nilai();
    ambil(e.target, 'Mengambil tagihan semester', () => {
      if (!sppData[nim]) {
        $('#hasil-kuliah').innerHTML = UI.kosong('awas', 'NIM tidak terdaftar', `${esc(nim)} tidak ada di data mahasiswa. Periksa lagi NIM-nya atau pilih salah satu NIM contoh.`);
        return UI.toast('NIM tidak terdaftar.', 'gagal');
      }
      mhs = { nim, semester: Object.keys(sppData[nim].semester).sort().at(-1) };
      tampilNim();
      if (daftar().every(lunas)) UI.toast('Semua tagihan semester ini sudah lunas.', 'sukses');
    });
  }

  function cariKode(e) {
    e.preventDefault();
    if (!vKode.cek()) return;
    const kode = vKode.nilai();
    ambil(e.target, 'Mencari kode tagihan', () => {
      for (const [nim, d] of Object.entries(sppData))
        for (const [semester, list] of Object.entries(d.semester)) {
          const item = list.find((c) => c.kode === kode);
          if (item) tunggal = { nim, semester, item };
        }
      if (!tunggal) {
        $('#hasil-kuliah').innerHTML = UI.kosong('awas', 'Kode tagihan tidak ditemukan', `${esc(kode)} tidak cocok dengan tagihan mana pun. Kode terdiri dari 15 digit dan tertera di daftar cicilan.`);
        return UI.toast('Kode tagihan tidak ditemukan.', 'gagal');
      }
      tampilKode();
      if (lunas(tunggal.item)) UI.toast('Tagihan ini sudah lunas.', 'info');
    });
  }

  function tampilNim() {
    const d = sppData[mhs.nim], list = daftar(), sudah = list.filter(lunas);
    const sisa = list.filter((c) => !lunas(c)).reduce((a, c) => a + c.amount, 0);
    const persen = Math.round((sudah.length / list.length) * 100);
    $('#hasil-kuliah').innerHTML = `
      <article class="nota">
        <header class="mhs">
          <div class="kepala-layanan"><span class="layanan-ikon w-spp">${ikon('toga')}</span><div><h3>${esc(d.name)}</h3><p><span class="mono">${mhs.nim}</span><br>${esc(d.prodi)}</p></div></div>
          <div class="isian"><label for="semester">Semester</label>
            <select id="semester">${Object.keys(d.semester).sort().reverse().map((s) => `<option value="${s}" ${s === mhs.semester ? 'selected' : ''}>${s}, ${NAMA_SEMESTER[s]}</option>`).join('')}</select></div>
        </header>
        <div class="progres"><div role="progressbar" aria-label="Cicilan lunas" aria-valuenow="${persen}" aria-valuemin="0" aria-valuemax="100"><i style="width:${persen}%"></i></div>
          <p>${sudah.length} dari ${list.length} tagihan lunas. ${sisa ? `Sisa ${rupiah(sisa)}.` : 'Tidak ada sisa tagihan.'}</p></div>
        <table class="tabel tabel-cicilan">
          <caption class="sr-only">Daftar cicilan semester ${NAMA_SEMESTER[mhs.semester]}</caption>
          <thead><tr>
            <th scope="col"><input type="checkbox" id="pilih-semua" aria-label="Pilih semua yang belum lunas" ${sisa ? '' : 'disabled'}></th>
            <th scope="col">No</th><th scope="col">Deskripsi</th><th scope="col">Status</th><th scope="col" class="kanan">Jumlah</th></tr></thead>
          <tbody>${list.map((c) => `
            <tr class="${lunas(c) ? 'baris-lunas' : ''}">
              <td><input type="checkbox" name="cicilan" id="c-${c.kode}" value="${c.kode}" ${lunas(c) ? 'disabled' : ''} aria-label="Pilih ${esc(c.desc)}"></td>
              <td>${c.id}</td>
              <td><label for="c-${c.kode}">${esc(c.desc)}<small class="mono">${c.kode}</small></label></td>
              <td>${lencana(c)}</td><td class="kanan angka">${rupiah(c.amount)}</td>
            </tr>`).join('')}</tbody>
        </table>
        ${sisa ? `<div class="bar-total"><p aria-live="polite"><span id="jml-pilih"></span><b id="total-pilih"></b></p>
          <button type="button" class="tombol tombol-utama tombol-besar" data-bayar>Lanjut bayar</button></div>`
          : '<div class="stempel"><b>LUNAS</b></div>'}
      </article>`;
    hitung();
  }

  /** Total otomatis mengikuti pilihan. */
  function hitung() {
    const pilih = daftar().filter((c) => dipilih.has(c.kode)), bisa = daftar().filter((c) => !lunas(c));
    $$('[name="cicilan"]').forEach((i) => { i.checked = dipilih.has(i.value); i.closest('tr').classList.toggle('baris-pilih', i.checked); });
    const semua = $('#pilih-semua');
    semua.checked = bisa.length > 0 && pilih.length === bisa.length;
    semua.indeterminate = pilih.length > 0 && pilih.length < bisa.length;
    if (!$('#total-pilih')) return;
    $('#jml-pilih').textContent = pilih.length ? `${pilih.length} cicilan dipilih` : 'Belum ada pilihan';
    $('#total-pilih').textContent = rupiah(pilih.reduce((a, c) => a + c.amount, 0));
  }

  function tampilKode() {
    const { nim, semester, item } = tunggal, sudah = lunas(item);
    $('#hasil-kuliah').innerHTML = `
      <article class="nota">
        <header class="kepala-layanan"><span class="layanan-ikon w-spp">${ikon('toga')}</span><div><h3>${esc(item.desc)}</h3><p>${esc(sppData[nim].name)}, <span class="mono">${nim}</span></p></div></header>
        <p class="baris-kode"><span class="mono">${item.kode}</span><span>${esc(item.desc)}</span><span>Semester ${semester}</span><span>${sudah ? 'Lunas' : 'Belum Lunas'}</span></p>
        <dl>
          <div><dt>Program studi</dt><dd>${esc(sppData[nim].prodi)}</dd></div>
          <div><dt>Semester</dt><dd>${NAMA_SEMESTER[semester]}</dd></div>
          <div><dt>Status</dt><dd>${lencana(item)}</dd></div>
          <div class="total"><dt>Jumlah tagihan</dt><dd>${rupiah(item.amount)}</dd></div>
        </dl>
        ${sudah ? '<div class="stempel"><b>LUNAS</b></div><p class="nota-info">Tagihan ini sudah lunas. Tidak ada yang perlu dibayar.</p>'
          : '<button type="button" class="tombol tombol-utama tombol-besar" data-bayar>Pilih metode pembayaran</button>'}
      </article>`;
  }

  function lanjut() {
    const { nim, semester } = mhs || tunggal;
    const pilih = mhs ? daftar().filter((c) => dipilih.has(c.kode)) : [tunggal.item];
    if (!pilih.length) return UI.toast('Centang minimal satu cicilan yang mau dibayar.', 'gagal');
    if (pilih.some(lunas)) return UI.toast('Ada cicilan yang sudah lunas. Pilih ulang.', 'gagal');
    Bayar.buka({
      jenis: 'spp', judul: pilih.length > 1 ? `Biaya kuliah (${pilih.length} cicilan)` : pilih[0].desc,
      nama: sppData[nim].name, ref: nim,
      rincian: [['Program studi', sppData[nim].prodi], ['Semester', `${semester} (${NAMA_SEMESTER[semester]})`]],
      items: pilih.map((c) => ({ desc: c.desc, amount: c.amount })), kunci: pilih.map((c) => kunci(c.kode)),
    });
  }

  return { siap, buka };
})();
