/* =====================================================================
   bayar.js — Alur pembayaran bersama untuk semua layanan:
   pilih metode → instruksi → Bayar Sekarang → konfirmasi → proses → struk.

   Bentuk pesanan (order):
   { jenis, judul, nama, ref, rincian: [[label, nilai]],
     items: [{ desc, amount }], kunci: ['pln:5200…'] }
   ===================================================================== */
const Bayar = (() => {
  let order, kode, jam; // kode = nomor VA/teller/QR untuk pesanan yang sedang dibuka
  const dlg = () => $('#dlg-bayar');

  const METODE = {
    va:     { nama: 'Virtual Account', ket: 'Transfer dari BCA, BNI, Mandiri, BRI, atau BSI', ikon: 'bank' },
    qris:   { nama: 'QRIS', ket: 'Pindai sekali, berlaku 5 menit', ikon: 'qr' },
    teller: { nama: 'Teller / kasir', ket: 'Tunjukkan kode di loket terdekat', ikon: 'toko' },
    saldo:  { nama: 'Saldo Impas', ket: '', ikon: 'dompet' },
  };

  function buka(pesanan) {
    const subtotal = pesanan.items.reduce((a, i) => a + i.amount, 0);
    const admin = KATEGORI[pesanan.jenis].admin;
    order = { rincian: [], kunci: [], ...pesanan, subtotal, admin, total: subtotal + admin };
    kode = { va: {}, teller: buatKodeTeller(), qrisSampai: 0 };

    const pilihan = Object.entries(METODE).filter(([k]) => !(k === 'saldo' && order.jenis === 'saldo'));
    $('.isi', dlg()).innerHTML = `
      <ol class="tahap" aria-label="Tahap pembayaran"><li class="tahap-selesai">Detail</li><li aria-current="step">Pembayaran</li><li>Selesai</li></ol>
      <form id="form-bayar" class="bayar-grid" novalidate>
        <fieldset class="metode">
          <legend>Pilih metode pembayaran</legend>
          <p id="metode-salah" class="pesan pesan-salah" role="alert"></p>
          ${pilihan.map(([k, m]) => `
            <div class="metode-opsi">
              <label>
                <input type="radio" name="metode" value="${k}">
                <i class="metode-ikon">${ikon(m.ikon)}</i>
                <span><b>${m.nama}</b><small>${k === 'saldo' ? `Tersedia ${rupiah(Store.get().saldo)}` : m.ket}</small></span>
              </label>
              <div class="metode-panel" id="panel-${k}" hidden></div>
            </div>`).join('')}
        </fieldset>
        <aside class="ringkasan" aria-label="Ringkasan pesanan">
          <div class="kepala-layanan"><span class="layanan-ikon w-${order.jenis}">${ikon(KATEGORI[order.jenis].ikon)}</span>
            <div><h3>${esc(order.judul)}</h3><p>${esc(order.nama)}<br><span class="mono">${esc(order.ref)}</span></p></div></div>
          <dl>
            ${order.items.map((i) => `<div><dt>${esc(i.desc)}</dt><dd>${rupiah(i.amount)}</dd></div>`).join('')}
            <div><dt>Biaya admin</dt><dd>${admin ? rupiah(admin) : 'Gratis'}</dd></div>
            <div class="total"><dt>Total bayar</dt><dd>${rupiah(order.total)}</dd></div>
          </dl>
        </aside>
        <div class="bayar-kaki">
          <span>Total<b>${rupiah(order.total)}</b></span>
          <button class="tombol tombol-utama tombol-besar">Bayar Sekarang</button>
        </div>
      </form>`;
    $('#form-bayar').addEventListener('change', saatBerubah);
    $('#form-bayar').addEventListener('click', saatKlik);
    $('#form-bayar').addEventListener('submit', (e) => { e.preventDefault(); bayar(); });
    dlg().showModal();
    $('.isi', dlg()).scrollTop = 0;
  }

  const metodeTerpilih = () => $('[name="metode"]:checked', dlg())?.value;
  const bankTerpilih = () => $('[name="bank"]:checked', dlg())?.value;
  const galat = (p) => {
    $('#metode-salah').textContent = p;
    if (p) { UI.toast(p, 'gagal'); $('#metode-salah').scrollIntoView({ block: 'center' }); }
  };

  function saatBerubah(e) {
    $('#metode-salah').textContent = '';
    if (e.target.name === 'metode') {
      $$('.metode-panel', dlg()).forEach((p) => { p.hidden = p.id !== `panel-${e.target.value}`; });
      ({ va: panelVA, qris: panelQRIS, teller: panelTeller, saldo: panelSaldo })[e.target.value]();
    }
    if (e.target.name === 'bank') isiVA(e.target.value);
  }

  function saatKlik(e) {
    const s = e.target.closest('[data-salin]');
    if (s) UI.salin(s.dataset.salin);
    if (e.target.closest('[data-qr-baru]')) { kode.qrisSampai = 0; panelQRIS(); }
  }

  const kotakKode = (label, nilai, tampil) => `
    <div class="kode"><span>${label}</span><strong class="mono">${tampil}</strong>
      <button type="button" class="tombol tombol-kecil" data-salin="${nilai}">${ikon('salin')}Salin</button></div>`;

  /* ---------- 1. Virtual Account ---------- */
  function panelVA() {
    const p = $('#panel-va');
    if (p.innerHTML) return;
    p.innerHTML = `
      <div class="pil-grup" role="radiogroup" aria-label="Pilih bank">
        ${Object.entries(BANK).map(([k, b]) => `<label class="pil"><input type="radio" name="bank" value="${k}"><span><i class="titik" style="background:${b.warna}"></i>${b.nama}</span></label>`).join('')}
      </div><div id="isi-va" aria-live="polite"><p class="redup">Pilih bank untuk membuat nomor VA.</p></div>`;
  }
  function isiVA(bank) {
    kode.va[bank] ??= buatVA(bank); // satu nomor per bank, tidak berubah saat bolak-balik
    const b = BANK[bank];
    $('#isi-va').innerHTML = `${kotakKode(`Nomor VA ${b.nama}`, kode.va[bank], per4(kode.va[bank]))}
      <ol class="langkah">
        <li>Buka ${b.app} atau ATM ${b.nama}, lalu pilih menu Transfer ke Virtual Account.</li>
        <li>Masukkan nomor VA di atas. Pastikan nama yang muncul adalah ${esc(order.nama)}.</li>
        <li>Periksa jumlahnya, ${rupiah(order.total)}, lalu masukkan PIN.</li>
        <li>Kembali ke sini dan tekan Bayar Sekarang.</li>
      </ol>`;
  }

  /* ---------- 2. QRIS + hitung mundur 5 menit ---------- */
  function panelQRIS() {
    const p = $('#panel-qris');
    if (kode.qrisSampai) return;
    kode.qrisSampai = Date.now() + DURASI_QRIS * 1000;
    kode.qris = `QR${angkaAcak(10)}`;
    p.innerHTML = `
      <div class="qris">
        <div class="qris-kode"><div id="qr" role="img" aria-label="Kode QR simulasi"></div></div>
        <div><p>Pindai dengan aplikasi bank atau dompet digital, lalu tekan Bayar Sekarang.</p>
          <p class="qris-waktu">Berlaku <b id="qr-sisa" class="mono">05:00</b></p>
          <p class="redup">QR ini hanya simulasi dan tidak terhubung ke rekening mana pun.</p></div>
      </div>`;
    if (window.QRCode) new QRCode($('#qr'), { text: `IMPAS-SIMULASI|${kode.qris}|${order.total}`, width: 168, height: 168, colorDark: '#111827', colorLight: '#ffffff' });
    else $('#qr').textContent = kode.qris;
    $('#qr').removeAttribute('title');
    clearInterval(jam);
    jam = setInterval(detak, 500);
  }
  const qrisHabis = () => kode.qrisSampai && Date.now() >= kode.qrisSampai;
  function detak() {
    const sisa = Math.max(0, Math.ceil((kode.qrisSampai - Date.now()) / 1000));
    const el = $('#qr-sisa');
    if (!el) return clearInterval(jam);
    el.textContent = `${String(Math.floor(sisa / 60)).padStart(2, '0')}:${String(sisa % 60).padStart(2, '0')}`;
    el.classList.toggle('mepet', sisa <= 60);
    if (!sisa) {
      clearInterval(jam);
      $('.qris-kode', dlg()).insertAdjacentHTML('beforeend', `<div class="qris-habis" role="alert"><b>QR kedaluwarsa</b><button type="button" class="tombol tombol-kecil tombol-utama" data-qr-baru>Buat QR baru</button></div>`);
    }
  }

  /* ---------- 3. Teller ---------- */
  function panelTeller() {
    const p = $('#panel-teller');
    if (p.innerHTML) return;
    p.innerHTML = `${kotakKode('Kode pembayaran', kode.teller, kode.teller)}
      <p>Sebutkan kode ini ke petugas di salah satu loket:</p>
      <ul class="lokasi">${LOKASI_TELLER.map((l) => `<li><b>${l.nama}</b>${l.alamat}<small>${l.jam}</small></li>`).join('')}</ul>`;
  }

  /* ---------- 4. Saldo (tambahan) ---------- */
  function panelSaldo() {
    const sisa = Store.get().saldo - order.total;
    $('#panel-saldo').innerHTML = sisa >= 0
      ? `<p>Saldo setelah bayar: <b>${rupiah(sisa)}</b></p>`
      : `<p class="pesan pesan-salah">Saldo kurang ${rupiah(-sisa)}. Pilih metode lain atau isi saldo dulu dari Beranda.</p>`;
  }

  /* ---------- Proses bayar ---------- */
  async function bayar() {
    const m = metodeTerpilih();
    if (!m) return galat('Pilih metode pembayaran dulu.');
    if (m === 'va' && !bankTerpilih()) return galat('Pilih bank untuk Virtual Account.');
    if (m === 'va' && !Validasi.va(kode.va[bankTerpilih()]).ok) return galat('Nomor VA tidak valid. Pilih ulang banknya.');
    if (m === 'qris' && qrisHabis()) return galat('QR sudah kedaluwarsa. Buat QR baru dulu.');
    if (m === 'saldo' && Store.get().saldo < order.total) return galat('Saldo tidak cukup untuk pembayaran ini.');

    const metode = {
      va: () => ({ kode: 'va', label: `Virtual Account ${BANK[bankTerpilih()].nama}`, nomor: kode.va[bankTerpilih()] }),
      qris: () => ({ kode: 'qris', label: 'QRIS', nomor: kode.qris }),
      teller: () => ({ kode: 'teller', label: 'Teller / kasir', nomor: kode.teller }),
      saldo: () => ({ kode: 'saldo', label: 'Saldo Impas', nomor: '' }),
    }[m]();

    const setuju = await UI.konfirmasi({
      judul: `Bayar ${rupiah(order.total)}?`,
      isi: `<p><b>${esc(order.judul)}</b> untuk ${esc(order.nama)} lewat ${metode.label}.</p>`,
      ya: 'Ya, bayar',
    });
    if (!setuju) return;

    await UI.muat('Memproses pembayaran...', () => tunggu(1500));

    const sekarang = new Date();
    const { kunci, ...isi } = order;
    const trx = { id: buatIdTransaksi(sekarang), waktu: sekarang.toISOString(), ...isi, metode, status: 'Berhasil' };
    const gagal = Store.catat(trx, kunci);
    const tercatat = Store.get().transaksi.some((t) => t.id === trx.id);
    if (gagal) UI.toast(gagal, 'gagal');
    dlg().close();
    if (!tercatat) return;
    Struk.tampilkan(trx, true);
    if (!gagal) UI.toast('Pembayaran berhasil dan tersimpan di riwayat.', 'sukses');
  }

  const siap = () => dlg().addEventListener('close', () => { clearInterval(jam); $('.isi', dlg()).innerHTML = ''; });
  return { buka, siap };
})();
