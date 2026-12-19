/* lainnya.js — Profil (login simulasi) dan Bantuan. */
const ViewProfil = {
  siap() {
    const vNama = UI.pasangValidasi($('#p-nama'), Validasi.nama, (x) => x);
    const vNim = UI.pasangValidasi($('#p-nim'), Validasi.nim);
    const vEmail = UI.pasangValidasi($('#p-email'), Validasi.email, (x) => x.trim());
    $('#form-profil').addEventListener('submit', (e) => {
      e.preventDefault();
      // cek dari bawah ke atas agar fokus berakhir di isian salah yang paling atas
      const ok = [vEmail, vNim, vNama].map((v) => v.cek()).every(Boolean);
      if (!ok) return;
      Store.setUser({ nama: vNama.nilai().trim(), nim: vNim.nilai(), email: vEmail.nilai() });
      [vNama, vNim, vEmail].forEach((v) => v.kosongkan());
      UI.toast('Kamu sudah masuk.', 'sukses');
      $('#profil h1').focus();
    });
    $('#profil').addEventListener('click', async (e) => {
      if (e.target.closest('[data-aksi="keluar"]')) { Store.setUser(null); UI.toast('Kamu sudah keluar.', 'info'); }
      if (e.target.closest('[data-aksi="reset"]') && await UI.konfirmasi({ judul: 'Reset semua data?', isi: '<p>Profil, riwayat, saldo, dan status lunas kembali seperti awal. Ini tidak bisa dibatalkan.</p>', ya: 'Reset semua data', bahaya: true })) {
        Store.reset(); UI.toast('Semua data kembali seperti awal.', 'sukses');
      }
    });
  },
  render() {
    const { user, transaksi, saldo } = Store.get();
    $('#form-profil').hidden = !!user;
    $('#kartu-profil').hidden = !user;
    if (user) $('#kartu-profil').innerHTML = `
      <div class="profil-atas"><span class="avatar">${esc(user.nama[0].toUpperCase())}</span><div><h2>${esc(user.nama)}</h2><p>${esc(user.email)}</p></div></div>
      <dl class="rinci"><div><dt>NIM</dt><dd class="mono">${esc(user.nim)}</dd></div><div><dt>Saldo simulasi</dt><dd>${rupiah(saldo)}</dd></div><div><dt>Transaksi tersimpan</dt><dd>${transaksi.length}</dd></div></dl>
      <button type="button" class="tombol" data-aksi="keluar">Keluar</button>`;
    $$('[data-inisial]').forEach((el) => { el.innerHTML = user ? `<span class="avatar avatar-kecil" data-huruf="${esc(user.nama[0].toUpperCase())}"></span>` : ikon('orang'); });
  },
};

const ViewBantuan = {
  siap() {
    $('#faq').innerHTML = FAQ.map(([t, j]) => `<details><summary>${t}</summary><p>${j}</p></details>`).join('');
    const grup = [
      ...['pln', 'pdam', 'internet', 'seminar'].map((k) => [KATEGORI[k].nama, Object.entries(billData[k]).map(([n, d]) => [n, d.name, d.status === 'paid' ? 'Sudah lunas' : d.denda ? 'Ada denda' : 'Belum lunas'])]),
      ['NIM mahasiswa', Object.entries(sppData).map(([n, d]) => [n, d.name, Object.values(d.semester).flat().every((c) => c.status === 'paid') ? 'Semua lunas' : `${Object.keys(d.semester).length} semester`])],
      ['Kode tagihan kuliah', [['986248962486438', 'Tagihan UTS, semester 20252', 'Belum lunas']]],
    ];
    $('#nomor-uji').innerHTML = grup.map(([j, isi]) => `<tbody><tr><th colspan="3" scope="rowgroup">${j}</th></tr>${isi.map(([n, a, s]) => `<tr><td class="mono">${n}</td><td>${esc(a)}</td><td>${s}</td></tr>`).join('')}</tbody>`).join('');

    const v = UI.pasangValidasi($('#va'), Validasi.va);
    $('#form-va').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!v.cek()) { $('#hasil-va').textContent = ''; return; }
      const t = Store.get().transaksi.find((x) => x.metode.nomor === v.nilai());
      $('#hasil-va').innerHTML = `VA ${BANK[bankDariVA(v.nilai())].nama}. ${t ? `Sudah dibayar: ${esc(t.judul)}, ${rupiah(t.total)}.` : 'Formatnya benar, tetapi belum ada pembayaran dengan nomor ini.'}`;
    });
  },
};
