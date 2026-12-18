/* beranda.js — Saldo, promo, layanan, tagihan tersimpan, isi pulsa cepat. */
const ViewBeranda = {
  siap() {
    ViewBeranda.siapKorsel();
    ViewBeranda.siapPulsaCepat();
    $('#beranda').addEventListener('click', (e) => { if (e.target.closest('[data-aksi="isi-saldo"]')) ViewBeranda.isiSaldo(); });
    const v = UI.pasangValidasi($('#saldo-nominal'), (x) => Validasi.nominal(x, 10000, 5000000), (x) => x.replace(/[.\s]/g, ''));
    $('#saldo-cepat').innerHTML = [50000, 100000, 250000, 500000].map((n) => `<button type="button" class="pil-tombol" data-n="${n}">${rupiah(n)}</button>`).join('');
    $('#saldo-cepat').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) v.isi(b.dataset.n); });
    $('#form-saldo').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!v.cek()) return;
      const n = Number(v.nilai());
      $('#dlg-saldo').close();
      v.kosongkan();
      Bayar.buka({ jenis: 'saldo', judul: 'Isi saldo Impas', nama: Store.get().user?.nama || 'Tamu', ref: 'Saldo simulasi', items: [{ desc: 'Isi saldo', amount: n }] });
    });
  },

  /** Banner promo: digeser dengan jari, keyboard, atau tombol panah. */
  siapKorsel() {
    const k = $('#korsel'), titik = $$('#korsel-titik i');
    const posisi = () => Math.round(k.scrollLeft / k.clientWidth) || 0;
    const tandai = () => titik.forEach((t, i) => t.classList.toggle('aktif', i === posisi()));
    k.addEventListener('scroll', tandai, { passive: true });
    $('.korsel-kendali').addEventListener('click', (e) => {
      const b = e.target.closest('[data-geser]');
      if (!b) return;
      const tujuan = (posisi() + Number(b.dataset.geser) + titik.length) % titik.length;
      k.scrollTo({ left: tujuan * k.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    tandai();
  },

  siapPulsaCepat() {
    const v = UI.pasangValidasi($('#c-hp'), Validasi.hp, rapikanHP);
    $('#c-nominal').innerHTML = NOMINAL_PULSA.map((n) => `<option value="${n}">${rupiah(n)}</option>`).join('');
    $('#c-hp').addEventListener('input', () => {
      const p = cariProvider(v.nilai());
      if (p && Validasi.hp(v.nilai()).ok) $('#c-hp-pesan').textContent = `Nomor ${PROVIDER[p].nama}.`;
    });
    $('#form-cepat').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!v.cek()) return;
      const n = Number($('#c-nominal').value);
      ViewPulsa.pesan('pulsa', v.nilai(), { desc: `Pulsa ${rupiah(n)}`, amount: n });
    });
  },

  /** Keterangan jatuh tempo relatif: "5 hari lagi" atau "Terlambat 9 hari". */
  tempo(due) {
    const h = Math.round((new Date(`${due}T00:00:00`) - new Date(`${hariKe(0)}T00:00:00`)) / 864e5);
    if (h < 0) return `<small class="telat">Terlambat ${-h} hari</small>`;
    return `<small>${h ? `Jatuh tempo ${h} hari lagi` : 'Jatuh tempo hari ini'}</small>`;
  },

  isiSaldo() { $('#dlg-saldo').showModal(); },

  render() {
    const { user, saldo, transaksi, tersimpan } = Store.get();
    $('#salam').textContent = `Halo, ${user ? user.nama.split(' ')[0] : 'Tamu'}`;
    $('#saldo-angka').textContent = rupiah(saldo);

    const ada = tersimpan.map((kunci) => { const [k, n] = kunci.split(':'); return { kunci, k, n, d: billData[k]?.[n] }; }).filter((x) => x.d);
    $('#tersimpan').innerHTML = ada.length ? ada.map(({ kunci, k, n, d }) => {
      const lunas = Store.sudahLunas(kunci, d.status);
      return `<li><a href="#tagihan/${k}/${n}">
        <span class="layanan-ikon w-${k}">${ikon(KATEGORI[k].ikon)}</span>
        <span><b>${KATEGORI[k].nama}</b><small>${esc(d.name)}</small>${lunas ? '' : ViewBeranda.tempo(d.due)}</span>
        ${lunas ? `<span class="lencana lencana-sah">${ikon('centang')}Lunas</span>` : `<strong>${rupiah(d.amount + d.denda)}</strong>`}
        ${ikon('kanan')}</a></li>`;
    }).join('') : '<li class="redup">Belum ada. Cek tagihan, lalu tekan Simpan supaya muncul di sini.</li>';

    $('#akses-cepat').innerHTML = [
      ['pln', '#tagihan/pln'], ['pdam', '#tagihan/pdam'], ['internet', '#tagihan/internet'],
      ['seminar', '#tagihan/seminar'], ['spp', '#kuliah'], ['pulsa', '#pulsa'], ['paket', '#pulsa/paket'],
    ].map(([k, href]) => `<li><a href="${href}" class="layanan"><span class="layanan-ikon w-${k}">${ikon(KATEGORI[k].ikon)}</span>${KATEGORI[k].nama}</a></li>`).join('');

    $('#terakhir').innerHTML = transaksi.length
      ? `<div class="panel"><div class="judul-baris"><h2>Transaksi terakhir</h2><a href="#riwayat">Lihat semua</a></div>
         <ul class="daftar-trx">${transaksi.slice(0, 4).map((t) => `
          <li><button type="button" data-struk-id="${t.id}">
            <span class="layanan-ikon w-${t.jenis}">${ikon(KATEGORI[t.jenis].ikon)}</span>
            <span><b>${esc(t.judul)}</b><small>${tanggalJam(t.waktu)}</small></span><strong>${rupiah(t.total)}</strong>
          </button></li>`).join('')}</ul></div>`
      : '';
  },
};
