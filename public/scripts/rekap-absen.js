window.addEventListener('DOMContentLoaded', () => {
  const filterKelas = document.getElementById('filterKelas');
  const filterSesi = document.getElementById('filterSesi');
  const tanggalMulai = document.getElementById('tanggalMulai');
  const tanggalSampai = document.getElementById('tanggalSampai');
  const tombolRekap = document.getElementById('tombolRekap');
  const tbody = document.querySelector('#tabelRekap tbody');
  const totalEl = document.getElementById('totalKehadiran');
  const container = document.getElementById('kehadiran-container');

  const formatDate = (date) => date.toISOString().split('T')[0];

  // === 1. Ambil data sesi dari DB
 fetch('/api/absen')
  .then(res => res.json())
  .then(absenList => {
    if (!filterSesi) return;

    filterSesi.innerHTML = '<option value="">Semua Sesi</option>';

    const sesiSet = new Set();

    absenList.forEach(item => {
      const sesiValue = typeof item === 'string' ? item : item.sesi;
      if (sesiValue) sesiSet.add(sesiValue);
    });

    [...sesiSet].sort().forEach(sesi => {
      const opt = document.createElement('option');
      opt.value = sesi;
      opt.textContent = sesi;
      filterSesi.appendChild(opt);
    });
  })
  .catch(err => {
    console.error('Gagal mengambil data sesi:', err);
  });

  // === 2. Ambil data santri
  fetch('/api/santri')
    .then(res => res.json())
    .then(dataSantri => {
      if (filterKelas) {
        const kelasSet = new Set();
        dataSantri.forEach(s => {
          if (s.kelas_utama) kelasSet.add(s.kelas_utama);
          if (s.kelas_extra) kelasSet.add(s.kelas_extra);
        });

        filterKelas.innerHTML = '';
        const defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.textContent = 'Pilih Kelas';
        filterKelas.appendChild(defaultOpt);

        [...kelasSet].sort().forEach(kelas => {
          const opt = document.createElement('option');
          opt.value = kelas;
          opt.textContent = kelas;
          filterKelas.appendChild(opt);
        });
      }

      // === 3. OPSIONAL: Tampilkan rekap per kelas 7 hari terakhir
      if (container) {
        const today = new Date();
        const lastWeek = new Date();
        lastWeek.setDate(today.getDate() - 7);

        const semuaKelas = [...new Set(dataSantri.map(s => s.kelas_utama || '').filter(Boolean))];

        semuaKelas.forEach(kelas => {
          const params = new URLSearchParams({
            kelas,
            dari: formatDate(lastWeek),
            sampai: formatDate(today)
          });

          fetch(`/api/absen/rekap?${params}`)
            .then(res => res.json())
            .then(absenList => tampilkanRekapKelas(absenList, kelas));
        });
      }
    });

  // === 4. Tombol tampilkan rekap per santri
  if (tombolRekap) {
    tombolRekap.addEventListener('click', () => {
      const kelas = filterKelas.value;
      const sesi = filterSesi.value;
      const dari = tanggalMulai.value;
      const sampai = tanggalSampai.value;

      if (!dari || !sampai) {
        alert('Silakan isi rentang tanggal.');
        return;
      }

      const params = new URLSearchParams({ kelas, sesi, dari, sampai });

      fetch(`/api/absen/rekap?${params}`)
        .then(res => res.json())
        .then(tampilkanRekapSantri);
    });
  }

  // === 5. Fungsi tampilkan rekap per santri
  function tampilkanRekapSantri(absenList) {
    if (!tbody) return;

    const rekap = {};

    absenList.forEach(absen => {
      const nama = absen.nama;
      if (!rekap[nama]) {
        rekap[nama] = {
          hadir: 0,
          izin: 0,
          sakit: 0,
          alpa: 0,
          keterangan: [],
        };
      }

      rekap[nama][absen.status]++;
      if (absen.keterangan) {
        rekap[nama].keterangan.push(absen.keterangan);
      }
    });

    tbody.innerHTML = '';
    let totalHadir = 0;
    let totalEntri = 0;

    Object.entries(rekap).forEach(([nama, data]) => {
      const total = data.hadir + data.izin + data.sakit + data.alpa;
      const persentase = total > 0 ? Math.round((data.hadir / total) * 100) : 0;

      totalHadir += data.hadir;
      totalEntri += total;

      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${nama}</td>
        <td>${data.hadir}</td>
        <td>${data.izin}</td>
        <td>${data.sakit}</td>
        <td>${data.alpa}</td>
        <td>${data.keterangan.join('; ')}</td>
        <td>${persentase}%</td>
      `;
      tbody.appendChild(row);
    });

    if (totalEl) {
      const totalPersen = totalEntri > 0 ? ((totalHadir / totalEntri) * 100).toFixed(1) : '0.0';
      totalEl.textContent = `Jumlah persentase kehadiran keseluruhan: ${totalPersen}%`;
    }
  }

  // === 6. Fungsi tampilkan rekap per kelas
  function tampilkanRekapKelas(absenList, kelas) {
    const data = { hadir: 0, total: 0 };

    absenList.forEach(absen => {
      if (absen.status === 'hadir') data.hadir++;
      data.total++;
    });

    const persentase = data.total > 0 ? ((data.hadir / data.total) * 100).toFixed(1) : 0;

    const card = document.createElement('div');
    card.className = 'kelas-card';
    card.innerHTML = `
      <h3>${kelas}</h3>
      <div class="persentase">${persentase}%</div>
      <div class="detail">${data.hadir}/${data.total} hadir</div>
    `;
    container.appendChild(card);
  }
});
