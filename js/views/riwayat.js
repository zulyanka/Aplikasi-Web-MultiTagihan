/* riwayat.js — Tabel transaksi, filter, statistik pengeluaran, hapus riwayat. */
const ViewRiwayat = (() => {
  let grafik = null;

  function siap() {
    $('#f-jenis').insertAdjacentHTML('beforeend', Object.entries(KATEGORI).map(([k, v]) => `<option value="${k}">${v.nama}</option>`).join(''));
    $('#filter').addEventListener('input', render);
    $('#filter').addEventListener('submit', (e) => e.preventDefault());
    $('#hapus-riwayat').addEventListener('click', async () => {
      const n = Store.get().transaksi.length;
      if (await UI.konfirmasi({ judul: 'Hapus semua riwayat?', isi: `<p>${n} transaksi akan dihapus dari browser ini dan tidak bisa dikembalikan. Tagihan yang sudah dibayar tetap lunas.</p>`, ya: 'Hapus riwayat', bahaya: true })) {
        Store.hapusRiwayat();
        UI.toast('Riwayat dihapus.', 'sukses');
      }
    });
    $('#riwayat').addEventListener('click', (e) => {
      if (e.target.closest('[data-aksi="contoh"]')) { Store.isiContoh(); UI.toast('8 transaksi contoh ditambahkan.', 'sukses'); }
      if (e.target.closest('[data-aksi="reset-filter"]')) { $('#filter').reset(); render(); }
    });
  }

  function tersaring() {
    const cari = $('#f-cari').value.trim().toLowerCase(), jenis = $('#f-jenis').value, hari = Number($('#f-waktu').value);
    const batas = hari ? Date.now() - hari * 864e5 : 0;
    return Store.get().transaksi.filter((t) =>
      (!jenis || t.jenis === jenis) && new Date(t.waktu) >= batas &&
      (!cari || [t.id, t.judul, t.nama, t.ref, t.metode.label].join(' ').toLowerCase().includes(cari)));
  }

  function render() {
    const semua = Store.get().transaksi, data = tersaring(), ada = semua.length > 0;
    $('#filter').hidden = !ada;
    $('#hapus-riwayat').hidden = !ada;
    $('#statistik').hidden = !data.length;
    if (!data.length) {
      grafik?.destroy(); grafik = null;
      $('#isi-riwayat').innerHTML = ada
        ? UI.kosong('cari', 'Tidak ada yang cocok', 'Ubah kata kunci atau filternya.', '<button type="button" class="tombol" data-aksi="reset-filter">Hapus filter</button>')
        : UI.kosong('riwayat', 'Belum ada transaksi', 'Bayar satu tagihan, dan struknya akan tersimpan di sini. Mau lihat tampilannya dulu? Isi dengan data contoh.', '<div class="baris-tombol"><a class="tombol tombol-utama" href="#tagihan">Bayar tagihan</a><button type="button" class="tombol" data-aksi="contoh">Isi data contoh</button></div>');
      return;
    }
    $('#isi-riwayat').innerHTML = `
      <table class="tabel tabel-riwayat">
        <caption class="sr-only">Riwayat transaksi</caption>
        <thead><tr><th scope="col">Tanggal</th><th scope="col">Transaksi</th><th scope="col">Metode</th><th scope="col">Status</th><th scope="col" class="kanan">Total</th><th scope="col"><span class="sr-only">Aksi</span></th></tr></thead>
        <tbody>${data.map((t) => `<tr>
          <td data-kol="Tanggal">${tanggalJam(t.waktu)}</td>
          <td data-kol="Transaksi"><b>${esc(t.judul)}</b><small>${esc(t.nama)}, <span class="mono">${esc(t.ref)}</span></small></td>
          <td data-kol="Metode">${esc(t.metode.label)}</td>
          <td data-kol="Status"><span class="lencana lencana-sah">${ikon('centang')}${esc(t.status)}</span></td>
          <td data-kol="Total" class="kanan angka">${rupiah(t.total)}</td>
          <td><button type="button" class="tombol tombol-kecil" data-struk-id="${t.id}" aria-label="Lihat struk ${esc(t.judul)}">Lihat struk</button></td></tr>`).join('')}</tbody>
      </table>`;
    statistik(data);
  }

  /** Isi saldo bukan pengeluaran, jadi tidak ikut dihitung. */
  function statistik(data) {
    const keluar = data.filter((t) => t.jenis !== 'saldo');
    const total = keluar.reduce((a, t) => a + t.total, 0);
    $('#stat-total').textContent = rupiah(total);
    $('#stat-ket').textContent = `dari ${keluar.length} transaksi yang tampil`;
    const per = {};
    keluar.forEach((t) => { per[t.jenis] = (per[t.jenis] || 0) + t.total; });
    const urut = Object.entries(per).sort((a, b) => b[1] - a[1]);
    grafik?.destroy(); grafik = null;
    const kotak = $('#kotak-grafik');
    kotak.hidden = !window.Chart || !urut.length;
    if (kotak.hidden) return;
    kotak.style.height = `${urut.length * 38 + 10}px`;
    const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const font = { family: 'Plus Jakarta Sans', size: 13 };
    grafik = new Chart($('#grafik'), {
      type: 'bar',
      data: { labels: urut.map(([k]) => KATEGORI[k].nama), datasets: [{ data: urut.map(([, v]) => v), backgroundColor: css('--utama'), borderRadius: { topRight: 4, bottomRight: 4 }, borderSkipped: false, barThickness: 16 }] },
      options: {
        indexAxis: 'y', maintainAspectRatio: false, animation: { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500 },
        layout: { padding: { right: 104 } },
        scales: { x: { display: false, beginAtZero: true }, y: { grid: { display: false }, border: { display: false }, ticks: { color: css('--tinta'), font } } },
        plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: (c) => `${rupiah(c.raw)} (${Math.round((c.raw / total) * 100)}%)` } } },
      },
      plugins: [{ // tulis nilai rupiah di ujung batang
        id: 'nilai',
        afterDatasetsDraw(c) {
          const x = c.ctx; x.save(); x.fillStyle = css('--tinta'); x.font = '600 13px "Plus Jakarta Sans"'; x.textBaseline = 'middle';
          c.getDatasetMeta(0).data.forEach((b, i) => x.fillText(rupiah(urut[i][1]), b.x + 8, b.y));
          x.restore();
        },
      }],
    });
    $('#grafik').setAttribute('aria-label', `Pengeluaran per layanan: ${urut.map(([k, v]) => `${KATEGORI[k].nama} ${rupiah(v)}`).join(', ')}`);
  }

  return { siap, render };
})();
