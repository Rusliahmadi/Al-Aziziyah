document.addEventListener('DOMContentLoaded', () => {
  const tabelBody = document.querySelector('#tabel-jurnal tbody');
  const filterGuru = document.getElementById('filterGuru');
  const filterKelas = document.getElementById('filterKelas');
  const exportButton = document.getElementById('export-excel');

  let dataJurnal = [];

  // Ambil nama kolom dari <thead>
  const columnHeaders = Array.from(document.querySelectorAll('#tabel-jurnal thead th')).map(th =>
    th.textContent.trim().toLowerCase()
  );

  const formatTanggal = (str) => {
    if (!str) return '-';
    const tgl = new Date(str);
    return isNaN(tgl) ? '-' : tgl.toLocaleDateString('id-ID', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const hitungDurasi = (jm = '00:00', js = '00:00') => {
    if (!jm || !js || !jm.includes(':') || !js.includes(':')) return '-';
    const [h1, m1] = jm.split(':').map(Number);
    const [h2, m2] = js.split(':').map(Number);
    let durasi = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (durasi < 0) durasi += 24 * 60;
    return `${Math.floor(durasi / 60)}j ${durasi % 60}m`;
  };

  const tampilkanNilai = (val) => val !== undefined && val !== null && val !== '' ? val : '-';

  function renderTabel(data) {
    tabelBody.innerHTML = '';
    if (!data.length) {
      tabelBody.innerHTML = `<tr><td colspan="${columnHeaders.length}">Tidak ada data yang tersedia.</td></tr>`;
      return;
    }

    data.forEach(item => {
      const tr = document.createElement('tr');
      const row = columnHeaders.map(col => {
        switch (col) {
          case 'tanggal': return formatTanggal(item.tanggal);
          case 'kelas': return tampilkanNilai(item.kelas);
          case 'sesi': return tampilkanNilai(item.sesi);
          case 'guru': return tampilkanNilai(item.guru);
          case 'mulai': return tampilkanNilai(item.jam_mulai);
          case 'selesai': return tampilkanNilai(item.jam_selesai);
          case 'durasi': return hitungDurasi(item.jam_mulai, item.jam_selesai);
          case 'materi': return tampilkanNilai(item.materi_nama);
          case 'hal': return tampilkanNilai(item.mulai_hal && item.sampai_hal ? `${item.mulai_hal}-${item.sampai_hal}` : '');
          case 'ayat': return tampilkanNilai(item.mulai_ayat && item.sampai_ayat ? `${item.mulai_ayat} - ${item.sampai_ayat}` : '');
          case 'target': return tampilkanNilai(item.target);
          case 'tercapai': return tampilkanNilai(item.tercapai);
          case 'status': return tampilkanNilai(item.status);
          default: return '-';
        }
      });
      tr.innerHTML = row.map(cell => `<td>${cell}</td>`).join('');
      tabelBody.appendChild(tr);
    });
  }

  function isiFilterGuru(data) {
    if (!filterGuru) return;
    filterGuru.innerHTML = '<option value="">-- Semua Guru --</option>';
    const guruSet = new Set(data.map(i => i.guru).filter(Boolean));
    [...guruSet].sort().forEach(guru => {
      const opt = document.createElement('option');
      opt.value = guru;
      opt.textContent = guru;
      filterGuru.appendChild(opt);
    });
  }

  function isiFilterKelas(data) {
    if (!filterKelas) return;
    filterKelas.innerHTML = '<option value="">-- Semua Kelas --</option>';
    const kelasSet = new Set(data.map(i => i.kelas).filter(Boolean));
    [...kelasSet].sort().forEach(kelas => {
      const opt = document.createElement('option');
      opt.value = kelas;
      opt.textContent = kelas;
      filterKelas.appendChild(opt);
    });
  }

  function applyFilters() {
    const selectedGuru = filterGuru?.value || '';
    const selectedKelas = filterKelas?.value || '';
    let filtered = [...dataJurnal];
    if (selectedGuru) filtered = filtered.filter(i => i.guru === selectedGuru);
    if (selectedKelas) filtered = filtered.filter(i => i.kelas === selectedKelas);
    renderTabel(filtered);
  }

  if (exportButton) {
    exportButton.addEventListener('click', () => {
      const sheetData = [columnHeaders.map(h => h[0].toUpperCase() + h.slice(1))];

      const selectedGuru = filterGuru?.value || '';
      const selectedKelas = filterKelas?.value || '';
      let filtered = [...dataJurnal];
      if (selectedGuru) filtered = filtered.filter(i => i.guru === selectedGuru);
      if (selectedKelas) filtered = filtered.filter(i => i.kelas === selectedKelas);

      filtered.forEach(item => {
        const row = columnHeaders.map(col => {
          switch (col) {
            case 'tanggal': return item.tanggal || '';
            case 'kelas': return item.kelas || '';
            case 'sesi': return item.sesi || '';
            case 'guru': return item.guru || '';
            case 'mulai': return item.jam_mulai || '';
            case 'selesai': return item.jam_selesai || '';
            case 'durasi': return hitungDurasi(item.jam_mulai, item.jam_selesai);
            case 'materi': return item.materi_nama || '';
            case 'hal': return item.mulai_hal && item.sampai_hal ? `${item.mulai_hal}-${item.sampai_hal}` : '';
            case 'ayat': return item.mulai_ayat && item.sampai_ayat ? `${item.mulai_ayat} - ${item.sampai_ayat}` : '';
            case 'target': return item.target !== undefined ? item.target : '';
            case 'tercapai': return item.tercapai !== undefined ? item.tercapai : '';
            case 'status': return item.status || '';
            default: return '';
          }
        });
        sheetData.push(row);
      });

      const ws = XLSX.utils.aoa_to_sheet(sheetData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Jurnal");
      XLSX.writeFile(wb, "rekap_jurnal.xlsx");
    });
  }

  if (filterGuru) filterGuru.addEventListener('change', applyFilters);
  if (filterKelas) filterKelas.addEventListener('change', applyFilters);

  async function loadData() {
    try {
      const res = await fetch('/api/jurnal');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      dataJurnal = data || [];
      renderTabel(dataJurnal);
      isiFilterGuru(dataJurnal);
      isiFilterKelas(dataJurnal);
    } catch (err) {
      console.error('Gagal ambil data jurnal:', err);
      tabelBody.innerHTML = `<tr><td colspan="${columnHeaders.length}">Gagal memuat data.</td></tr>`;
    }
  }

  loadData();
});
