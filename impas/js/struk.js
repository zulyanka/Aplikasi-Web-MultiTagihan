/* =====================================================================
   struk.js — Bukti pembayaran: tampilan nota, cetak, dan unduh PDF.
   ===================================================================== */
const Struk = {
  html(trx) {
    const baris = ([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
    const nomor = trx.metode.nomor ? [[trx.metode.kode === 'va' ? 'Nomor VA' : 'Kode bayar', trx.metode.nomor]] : [];
    return `
      <article class="struk kertas" aria-label="Struk ${esc(trx.id)}">
        <header><strong class="struk-merek">Impas</strong><span>Bukti pembayaran simulasi</span></header>
        <dl>
          ${[['Tanggal', tanggalJam(trx.waktu)], ['No. transaksi', trx.id]].map(baris).join('')}
          ${[['Layanan', KATEGORI[trx.jenis].nama], ['Nama', trx.nama], ['Nomor', trx.ref], ...trx.rincian].map(baris).join('')}
        </dl>
        <dl class="struk-item">
          ${trx.items.map((i) => baris([i.desc, rupiah(i.amount)])).join('')}
          ${baris(['Biaya admin', trx.admin ? rupiah(trx.admin) : 'Gratis'])}
        </dl>
        <dl class="struk-total">${baris(['Total', rupiah(trx.total)])}</dl>
        <div class="stempel" aria-label="Status lunas"><b>LUNAS</b><span>${tanggal(trx.waktu, { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
        <dl>${[['Metode', trx.metode.label], ...nomor].map(baris).join('')}</dl>
        <p class="struk-catatan">Dokumen ini dibuat untuk tugas kuliah dan bukan bukti pembayaran yang sah.</p>
      </article>`;
  },

  /** Menampilkan struk. baru = true memutar animasi kertas keluar + cap stempel. */
  tampilkan(trx, baru = false) {
    const d = $('#dlg-struk');
    $('h2', d).textContent = baru ? 'Pembayaran berhasil' : 'Struk transaksi';
    $('.isi', d).innerHTML = `<div class="printer ${baru ? 'printer-jalan' : ''}">${Struk.html(trx)}</div>`;
    $('[data-struk="cetak"]', d).onclick = () => Struk.cetak(trx);
    $('[data-struk="pdf"]', d).onclick = () => Struk.pdf(trx);
    d.showModal();
    $('.isi', d).scrollTop = 0;
  },

  cetak(trx) {
    $('#area-cetak').innerHTML = Struk.html(trx);
    document.body.classList.add('mencetak');
    window.addEventListener('afterprint', () => document.body.classList.remove('mencetak'), { once: true });
    window.print();
  },

  /** PDF selebar kertas termal 80 mm. Digambar dua kali: pertama untuk mengukur tinggi. */
  pdf(trx) {
    if (!window.jspdf) return UI.toast('Pustaka PDF gagal dimuat. Pakai tombol Cetak lalu pilih “Simpan sebagai PDF”.', 'gagal');
    const L = 80, M = 6;
    const gambar = (doc) => {
      let y = 11;
      const tengah = (t, uk, tebal) => { doc.setFont('courier', tebal ? 'bold' : 'normal').setFontSize(uk); doc.text(t, L / 2, y, { align: 'center' }); y += uk * 0.5; };
      const garis = () => { doc.setLineDashPattern([1, 1], 0); doc.line(M, y - 1.5, L - M, y - 1.5); y += 3; };
      const baris = (k, v, tebal) => {
        doc.setFont('courier', tebal ? 'bold' : 'normal').setFontSize(tebal ? 10 : 8);
        const kiri = doc.splitTextToSize(String(k), 31), kanan = doc.splitTextToSize(String(v), 34);
        doc.text(kiri, M, y); doc.text(kanan, L - M, y, { align: 'right' });
        y += Math.max(kiri.length, kanan.length) * 3.6 + 0.8;
      };
      tengah('IMPAS', 16, true); tengah('Bukti pembayaran simulasi', 8); y += 1; garis();
      [['Tanggal', tanggalJam(trx.waktu)], ['No. transaksi', trx.id], ['Layanan', KATEGORI[trx.jenis].nama], ['Nama', trx.nama], ['Nomor', trx.ref], ...trx.rincian]
        .forEach(([k, v]) => baris(k, String(v).replace(/³/g, '3').replace(/–/g, '-')));
      garis();
      trx.items.forEach((i) => baris(i.desc, rupiah(i.amount)));
      baris('Biaya admin', trx.admin ? rupiah(trx.admin) : 'Gratis');
      garis(); baris('TOTAL', rupiah(trx.total), true); garis();
      baris('Metode', trx.metode.label);
      if (trx.metode.nomor) baris('Kode', trx.metode.nomor);
      y += 4; doc.setTextColor(74, 61, 168); tengah('LUNAS', 18, true); doc.setTextColor(0);
      doc.setFont('courier', 'normal').setFontSize(7);
      doc.text(['Dibuat untuk tugas kuliah,', 'bukan bukti pembayaran yang sah.'], L / 2, y, { align: 'center' });
      return y + 10;
    };
    const { jsPDF } = window.jspdf;
    const tinggi = gambar(new jsPDF({ unit: 'mm', format: [L, 600] }));
    const doc = new jsPDF({ unit: 'mm', format: [L, Math.max(tinggi, L + 1)] });
    gambar(doc);
    doc.save(`struk-${trx.id}.pdf`);
    UI.toast('Struk PDF diunduh.', 'sukses');
  },
};
