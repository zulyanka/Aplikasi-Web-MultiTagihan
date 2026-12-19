/* pulsa.js — Pulsa dan paket data, provider terdeteksi dari awalan nomor. */
const ViewPulsa = (() => {
  let provider = null, mode = 'pulsa', produk = null; // produk = { desc, amount }
  let vHp, vNominal;

  function siap() {
    vHp = UI.pasangValidasi($('#hp'), Validasi.hp, rapikanHP);
    vNominal = UI.pasangValidasi($('#nominal'), Validasi.nominal, (x) => x.replace(/[.\s]/g, ''));
    $('#provider').innerHTML = Object.entries(PROVIDER).map(([k, p]) => `
      <label class="kartu-pilih"><input type="radio" name="provider" value="${k}">
        <span><i class="logo-provider" style="background:${p.bg};color:${p.fg}" aria-hidden="true">${p.inisial}</i>${p.nama}</span></label>`).join('');

    $('#hp').addEventListener('input', () => {
      const k = cariProvider(vHp.nilai()); // provider mengikuti 4 digit pertama
      if (k && k !== provider) pilihProvider(k);
      cekCocok(); ringkas();
    });
    $('#provider').addEventListener('change', (e) => { pilihProvider(e.target.value); cekCocok(); });
    $('#tab-pulsa').addEventListener('change', (e) => { location.hash = e.target.value === 'paket' ? 'pulsa/paket' : 'pulsa'; });
    $('#produk').addEventListener('change', (e) => {
      const { desc, amount } = e.target.dataset;
      produk = { desc, amount: Number(amount) };
      vNominal.kosongkan(); ringkas();
    });
    $('#nominal').addEventListener('input', () => {
      $$('[name="produk"]').forEach((i) => { i.checked = false; });
      const n = vNominal.nilai();
      produk = Validasi.nominal(n).ok ? { desc: `Pulsa ${rupiah(n)}`, amount: Number(n) } : null;
      ringkas();
    });
    $('#form-pulsa').addEventListener('submit', kirim);
  }

  function pilihProvider(k) {
    provider = k;
    $(`[name="provider"][value="${k}"]`).checked = true;
    if (mode === 'paket') { produk = null; isiProduk(); }
    ringkas();
  }

  /** Provider yang dipilih manual harus cocok dengan awalan nomor. */
  function cekCocok() {
    const asli = cariProvider(vHp.nilai());
    const beda = asli && provider && asli !== provider;
    $('#provider-pesan').textContent = beda ? `Awalan ${vHp.nilai().slice(0, 4)} adalah nomor ${PROVIDER[asli].nama}, bukan ${PROVIDER[provider].nama}.` : '';
    return !beda;
  }

  function buka(sub) {
    const baru = sub === 'paket' ? 'paket' : 'pulsa';
    if (baru !== mode || !$('#produk').innerHTML) { mode = baru; produk = null; vNominal.kosongkan(); isiProduk(); }
    $(`[name="mode-pulsa"][value="${mode}"]`).checked = true;
    $('#nominal-bebas').hidden = mode === 'paket';
    ringkas();
  }

  function isiProduk() {
    const kartu = (desc, amount, atas, bawah) => `<label class="kartu-pilih kartu-produk"><input type="radio" name="produk" data-desc="${esc(desc)}" data-amount="${amount}"><span><b>${atas}</b><small>${bawah}</small></span></label>`;
    if (mode === 'pulsa') $('#produk').innerHTML = NOMINAL_PULSA.map((n) => kartu(`Pulsa ${rupiah(n)}`, n, rupiah(n), `Harga ${rupiah(n + KATEGORI.pulsa.admin)}`)).join('');
    else $('#produk').innerHTML = provider
      ? PAKET_DATA[provider].map(([n, masa, harga]) => kartu(`${n} (${masa})`, harga, n, `${masa}, ${rupiah(harga)}`)).join('')
      : '<p class="redup">Isi nomor HP atau pilih provider untuk melihat paket.</p>';
  }

  /** Preview sebelum bayar, selalu diperbarui. */
  function ringkas() {
    const hp = vHp.nilai(), admin = KATEGORI[mode].admin;
    const b = (k, v, kelas = '') => `<div class="${kelas}"><dt>${k}</dt><dd>${v}</dd></div>`;
    $('#preview-pulsa').innerHTML = `
      ${b('Nomor tujuan', hp ? `<span class="mono">${esc(per4(hp))}</span>` : 'Belum diisi')}
      ${b('Provider', provider ? PROVIDER[provider].nama : 'Belum dipilih')}
      ${b(mode === 'paket' ? 'Paket' : 'Nominal', produk ? esc(produk.desc) : 'Belum dipilih')}
      ${b('Harga', produk ? rupiah(produk.amount) : rupiah(0))}${b('Biaya admin', produk ? rupiah(admin) : rupiah(0))}
      ${b('Total', rupiah(produk ? produk.amount + admin : 0), 'total')}`;
    $('#produk-pesan').textContent = '';
  }

  function kirim(e) {
    e.preventDefault();
    if (!vHp.cek()) return UI.toast('Periksa lagi nomor HP-nya.', 'gagal');
    if (!provider || !cekCocok()) return UI.toast('Provider tidak cocok dengan nomor HP.', 'gagal');
    if (!produk) {
      if ($('#nominal').value && !vNominal.cek()) return;
      $('#produk-pesan').textContent = mode === 'paket' ? 'Pilih paket data dulu.' : 'Pilih nominal atau isi nominal sendiri.';
      return UI.toast($('#produk-pesan').textContent, 'gagal');
    }
    pesan(mode, vHp.nilai(), produk);
  }

  /** Membuka pembayaran. Dipakai juga oleh isi pulsa cepat di Beranda. */
  function pesan(jenis, hp, { desc, amount }) {
    const nama = PROVIDER[cariProvider(hp)].nama;
    Bayar.buka({
      jenis, judul: `${jenis === 'paket' ? 'Paket' : 'Pulsa'} ${nama} ${desc.replace('Pulsa ', '')}`, nama, ref: hp,
      rincian: [['Provider', nama], ['Nomor seri (SN)', angkaAcak(16)]],
      items: [{ desc, amount }],
    });
  }

  return { siap, buka, pesan };
})();
