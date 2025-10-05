window.addEventListener('DOMContentLoaded', () => {
  const { jsPDF } = window.jspdf;

  const urlParams = new URLSearchParams(window.location.search);
  const santriId = urlParams.get('id');

  const namaEl = document.getElementById('namaSantri');
  const alamatEl = document.getElementById('alamatSantri');
  const tglMasukEl = document.getElementById('tglMasuk');
  const riwayatKelasEl = document.getElementById('riwayatKelas');
  const tabelRaportEl = document.getElementById('tabelRaport');
  const rekapAbsenEl = document.getElementById('rekapAbsen');
  const totalProgresEl = document.getElementById('totalProgres');
  const persenKehadiranEl = document.getElementById('persenKehadiran');
  const btnExport = document.getElementById('btnExportPdf');
  const content = document.getElementById('santriDetail');

  if (!santriId) {
    namaEl.textContent = 'ID santri tidak ditemukan.';
    setTimeout(() => window.history.back(), 1500);
    return;
  }

  namaEl.textContent = 'Memuat...';

  let raportList = [];
  let materiList = [];
  let absenList = [];

  Promise.all([
    fetch(`/api/santri/${santriId}`).then(res => res.json()),
    fetch(`/api/absen/${santriId}`).then(res => res.json()),
    fetch(`/api/raport/${santriId}`).then(res => res.json()),
    fetch('/api/materi').then(res => res.json())
  ])
  .then(([santri, absen, raport, materi]) => {
    if (!santri) {
      namaEl.textContent = 'Santri tidak ditemukan.';
      return;
    }

    namaEl.textContent = santri.nama;
    alamatEl.textContent = santri.alamat || '-';
    tglMasukEl.textContent = formatToDDMMYYYY(santri.tgl_masuk) || '-';

    absenList = absen || [];
    raportList = raport || [];
    materiList = materi || [];

    renderAbsensi();
    renderTabelRaport();
  })
  .catch(err => {
    console.error(err);
    namaEl.textContent = 'Gagal memuat data.';
  });

  function formatToDDMMYYYY(dateStr) {
    const date = new Date(dateStr);
    if (isNaN(date)) return '';
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = date.getFullYear();
    return `${d}-${m}-${y}`;
  }

  function renderAbsensi() {
    const rekap = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    absenList.forEach(item => {
      if (rekap[item.status] !== undefined) rekap[item.status]++;
    });

    rekapAbsenEl.innerHTML = `
      <tr>
        <td>${rekap.hadir}</td>
        <td>${rekap.izin}</td>
        <td>${rekap.sakit}</td>
        <td>${rekap.alpa}</td>
      </tr>`;

    const total = rekap.hadir + rekap.izin + rekap.sakit + rekap.alpa;
    persenKehadiranEl.textContent =
      `Persentase Kehadiran = ${total ? ((rekap.hadir / total) * 100).toFixed(2) : '0.00'}%`;
  }

  function getKelasAwalDariRaport() {
    const urutan = ['BacaPegon', 'SMP 1', 'SMP 2', 'SMP 3', 'Lambatan', 'Cepatan', 'Saringan'];
    const ditemukan = raportList.map(r => r.kelas);
    return urutan.find(k => ditemukan.includes(k)) || '';
  }

  function getJalurKelas(kelasAwal) {
    switch (kelasAwal) {
      case 'BacaPegon': return ['BacaPegon', 'Lambatan', 'Cepatan'];
      case 'Lambatan': return ['Lambatan', 'Cepatan'];
      case 'SMP 1': return ['SMP 1', 'SMP 2', 'SMP 3', 'Cepatan'];
      case 'SMP 2': return ['SMP 2', 'SMP 3', 'Cepatan'];
      case 'SMP 3': return ['SMP 3', 'Cepatan'];
      case 'Cepatan': return ['Cepatan'];
      case 'Saringan': return ['Saringan'];
      default: return [];
    }
  }

  function renderTabelRaport() {
    if (!raportList.length || !materiList.length) {
      tabelRaportEl.innerHTML = '<tr><td colspan="4">Tidak ada data.</td></tr>';
      totalProgresEl.textContent = 'Total Progres = 0%';
      return;
    }

    const raportMap = new Map();
    const kelasMap = {};

    raportList.forEach(r => {
      raportMap.set(`${r.kelas}||${r.materi}`, r);
      if (!kelasMap[r.kelas]) {
        kelasMap[r.kelas] = { masuk: r.masuk_tanggal || '', lulus: r.lulus_tanggal || '' };
      } else {
        if (r.masuk_tanggal && (!kelasMap[r.kelas].masuk || r.masuk_tanggal < kelasMap[r.kelas].masuk)) {
          kelasMap[r.kelas].masuk = r.masuk_tanggal;
        }
        if (r.lulus_tanggal && (!kelasMap[r.kelas].lulus || r.lulus_tanggal > kelasMap[r.kelas].lulus)) {
          kelasMap[r.kelas].lulus = r.lulus_tanggal;
        }
      }
    });

    const kelasAwal = getKelasAwalDariRaport();
    const jalurKelas = getJalurKelas(kelasAwal);
    const urutanKelas = ['BacaPegon', 'Lambatan', 'SMP 1', 'SMP 2', 'SMP 3', 'Cepatan', 'Saringan'];

    const filteredMateri = materiList.filter(m => jalurKelas.includes(m.kelas));
    filteredMateri.sort((a, b) => {
      const d = urutanKelas.indexOf(a.kelas) - urutanKelas.indexOf(b.kelas);
      return d !== 0 ? d : a.materi.localeCompare(b.materi);
    });

    tabelRaportEl.innerHTML = '';
    let totalPersen = 0;

    filteredMateri.forEach(m => {
      const key = `${m.kelas}||${m.materi}`;
      const r = raportMap.get(key);
      const persen = r?.persen ?? 0;
      const halaman = r?.halaman || '-';
      const ket = r ? (persen >= 100 ? 'Khatam' : `${persen}%`) : '0%';

      const row = document.createElement('tr');
      row.innerHTML = `<td>${m.kelas}</td><td>${m.materi}</td><td>${halaman}</td><td>${ket}</td>`;
      tabelRaportEl.appendChild(row);

      totalPersen += persen;
    });

    const rataPersen = filteredMateri.length
      ? (totalPersen / filteredMateri.length).toFixed(2)
      : '0.00';
    totalProgresEl.textContent = `Total Progres = ${rataPersen}%`;

    // Riwayat kelas
    riwayatKelasEl.innerHTML = '';
    urutanKelas.forEach(k => {
      if (kelasMap[k]) {
        const { masuk, lulus } = kelasMap[k];
        const p = document.createElement('p');
        p.textContent = `Kelas ${k}: ${formatToDDMMYYYY(masuk) || '-'} s/d ${formatToDDMMYYYY(lulus) || '-'}`;
        riwayatKelasEl.appendChild(p);
      }
    });
  }

  // Export PDF
  btnExport?.addEventListener('click', () => {
    html2canvas(content, { scale: 2 }).then(canvas => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'pt', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pdf.internal.pageSize.height;

      while (heightLeft > 0) {
        position -= pdf.internal.pageSize.height;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdf.internal.pageSize.height;
      }

      pdf.save(`laporan-${namaEl.textContent || 'santri'}.pdf`);
    });
  });
});
