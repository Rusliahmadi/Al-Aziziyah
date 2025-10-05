document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;
  const isIndexPage = path.includes('index.html');
  const isRekapPage = path.includes('rekap-materi.html');

  const tbody = document.querySelector('#rekap-table tbody');
  const canvas = document.getElementById('rekapMateriChart');

  // Base URL API
  const baseUrl = 'http://localhost:3000/api';

  let semuaMateri = [];
  let dataRekap = [];

  // Ambil daftar materi
  fetch(`${baseUrl}/materi`)
    .then(res => {
      if (!res.ok) throw new Error(`Gagal fetch materi: HTTP ${res.status}`);
      return res.json();
    })
    .then(data => {
      semuaMateri = data;

      // Jika sudah ada data rekap, langsung render tabel
      if (isRekapPage && dataRekap.length > 0) {
        renderTabel(dataRekap);
      }
    })
    .catch(err => {
      console.error('Gagal ambil materi:', err);
      if (isRekapPage && tbody) {
        tbody.innerHTML = `<tr><td colspan="6">Gagal memuat daftar materi.</td></tr>`;
      }
    });

  // Ambil data rekap capaian materi
  fetch(`${baseUrl}/materi/rekap`)
    .then(res => {
      if (!res.ok) throw new Error(`Gagal fetch rekap: HTTP ${res.status}`);
      return res.json();
    })
    .then(resData => {
      if (!resData.success) {
        console.error(resData.error || 'Gagal mengambil data rekap');
        if (isRekapPage && tbody) {
          tbody.innerHTML = `<tr><td colspan="6">${resData.error || 'Gagal mengambil data rekap'}</td></tr>`;
        }
        return;
      }

      dataRekap = resData.data;

      // Tampilkan di tabel jika di halaman rekap
      if (isRekapPage && tbody && semuaMateri.length > 0) {
        renderTabel(dataRekap);
      }

      // Tampilkan chart jika di halaman index
      if (isIndexPage && canvas) {
        renderChart(dataRekap);
      }
    })
    .catch(err => {
      console.error('Gagal ambil rekap materi:', err);
      if (isRekapPage && tbody) {
        tbody.innerHTML = `<tr><td colspan="6">Gagal memuat data rekap.</td></tr>`;
      }
    });

  // Fungsi render tabel rekap materi
  function renderTabel(data) {
    if (!data?.length) {
      tbody.innerHTML = `<tr><td colspan="6">Tidak ada data rekap tersedia.</td></tr>`;
      return;
    }

    tbody.innerHTML = '';
    data.forEach(row => {
      const relatedMateri = semuaMateri.filter(m =>
        m.jenis === row.jenis && m.kelas === row.kelas
      );
      const totalHari = relatedMateri.reduce((sum, m) =>
        sum + (m.hari_diperlukan || 0), 0
      );

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${row.jenis}</td>
        <td>${row.kelas}</td>
        <td>${row.jumlah_halaman}</td>
        <td>${totalHari}</td>
        <td>${row.tercapai}</td>
        <td>${row.persentase_tercapai}%</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Fungsi render chart rekap capaian materi
  function renderChart(data) {
    const ctx = canvas.getContext('2d');
    const labels = data.map(item => `${item.kelas} - ${item.jenis}`);
    const values = data.map(item => parseFloat(item.persentase_tercapai));
    const colors = labels.map((_, i) =>
      ['rgba(255,99,132,0.6)',
       'rgba(54,162,235,0.6)',
       'rgba(255,206,86,0.6)',
       'rgba(75,192,192,0.6)',
       'rgba(153,102,255,0.6)',
       'rgba(255,159,64,0.6)'][i % 6]
    );

    new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Tingkat Capaian (%)',
          data: values,
          backgroundColor: colors,
          borderColor: colors.map(c => c.replace('0.6', '1')),
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            title: { display: true, text: '% Tercapai' }
          }
        }
      }
    });
  }
});
