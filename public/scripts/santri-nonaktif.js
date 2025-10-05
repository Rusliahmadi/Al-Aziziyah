document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.querySelector('#table-santri tbody');

  fetch('/api/santri/nonaktif')
    .then(res => res.json())
    .then(dataSantri => {
      const nonaktif = dataSantri.filter(s => s.status?.toLowerCase() === 'nonaktif');
      renderTabel(nonaktif);
    })
    .catch(err => {
      console.error('Gagal mengambil data santri:', err);
    });

  function renderTabel(data) {
    tbody.innerHTML = '';

    if (data.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="11">Tidak ada santri nonaktif.</td>`;
      tbody.appendChild(tr);
      return;
    }

    data.forEach(santri => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <a href="laporan-santri.html?id=${santri.id}" 
             style="color: inherit; text-decoration: none; cursor: pointer;"
             class="nama-santri-link">${santri.nama}</a>
        </td>
        <td>${santri.alias || '-'}</td>
        <td>${santri.jk || '-'}</td>
        <td>${formatTanggal(santri.tgl_lahir)}</td>
        <td>${santri.wali || '-'}</td>
        <td>${santri.alamat || '-'}</td>
        <td>${formatTanggal(santri.tgl_masuk)}</td>
        <td>${santri.kelas_utama || '-'}</td>
        <td>${santri.kelas_extra || '-'}</td>
        <td>${santri.kelompok || '-'}</td>
        <td>${santri.status || '-'}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Format: dari 'YYYY-MM-DD' ke 'DD/MM/YYYY'
  function formatTanggal(tanggal) {
    if (!tanggal) return '-';

    const date = new Date(tanggal);
    if (isNaN(date)) return '-';

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
  }

  // Format: dari 'DD/MM/YYYY' ke 'YYYY-MM-DD' (dipakai saat submit ke backend)
  function toMySQLDate(ddmmyyyy) {
    if (!ddmmyyyy) return null;

    const [day, month, year] = ddmmyyyy.split('/');
    if (!day || !month || !year) return null;

    return `${year}-${month}-${day}`;
  }
});
