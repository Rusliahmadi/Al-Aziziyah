window.addEventListener('DOMContentLoaded', () => {
  const kelasSelect = document.getElementById('kelasSelect');
  const waliKelasEl = document.getElementById('waliKelas');
  const table = document.getElementById('santriTable');
  const tbody = document.getElementById('santriTableBody');
  const jumlahEl = document.getElementById('jumlahSantri');

  let dataKelas = [];
  let dataSantri = [];

  async function fetchData() {
    try {
      const [kelasRes, santriRes] = await Promise.all([
        fetch('/api/kelas'),
        fetch('/api/santri')
      ]);

      if (!kelasRes.ok || !santriRes.ok) {
        throw new Error('Gagal mengambil data dari server');
      }

      dataKelas = await kelasRes.json();
      dataSantri = (await santriRes.json()).filter(s => s.status === 'aktif');

      // Populate select dropdown
      dataKelas.forEach(kelas => {
        const opt = document.createElement('option');
        opt.value = kelas.nama;
        opt.textContent = kelas.nama;
        kelasSelect.appendChild(opt);
      });
    } catch (err) {
      alert('Terjadi kesalahan saat memuat data.');
      console.error(err);
    }
  }

  kelasSelect.addEventListener('change', () => {
    const namaKelas = kelasSelect.value;
    if (!namaKelas) {
      table.style.display = 'none';
      waliKelasEl.textContent = '-';
      tbody.innerHTML = '';
      jumlahEl.textContent = '0';
      return;
    }

    const kelasInfo = dataKelas.find(k => k.nama === namaKelas);
    waliKelasEl.textContent = kelasInfo?.wali_kelas || '-';

    const filteredSantri = dataSantri.filter(s =>
      s.kelas_utama === namaKelas || s.kelas_extra === namaKelas
    );

    // Klasifikasi santri berdasarkan dapukan
    const ketuaList = [], kuList = [], penerobosList = [], lainnyaList = [];

    filteredSantri.forEach(s => {
      if (s.nama === kelasInfo?.ketua) ketuaList.push(s);
      else if (s.nama === kelasInfo?.ku) kuList.push(s);
      else if (s.nama === kelasInfo?.penerobos) penerobosList.push(s);
      else lainnyaList.push(s);
    });

    const urutSantri = [...ketuaList, ...kuList, ...penerobosList, ...lainnyaList];

    tbody.innerHTML = '';

    urutSantri.forEach(s => {
      let dapukanStatus = '-';
      if (kelasInfo) {
        if (s.nama === kelasInfo.ketua) dapukanStatus = 'Ketua';
        else if (s.nama === kelasInfo.ku) dapukanStatus = 'KU';
        else if (s.nama === kelasInfo.penerobos) dapukanStatus = 'Penerobos';
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.nama}</td>
        <td>${s.alamat || '-'}</td>
        <td>${dapukanStatus}</td>
        <td>${s.kelompok || '-'}</td>
      `;
      tbody.appendChild(tr);
    });

    table.style.display = urutSantri.length ? 'table' : 'none';
    jumlahEl.textContent = urutSantri.length;
  });

  fetchData();
});
