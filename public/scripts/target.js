window.addEventListener('DOMContentLoaded', fetchData);

async function fetchData() {
  try {
    const res = await fetch('/api/materi/progres-global');
    const json = await res.json();

    if (!json.success || !Array.isArray(json.data)) {
      throw new Error('Data tidak sesuai format');
    }

    tampilkanLaporan(json.data);
  } catch (err) {
    console.error('Gagal ambil data:', err);
    document.getElementById('laporan-progres').innerHTML = '<p style="color:red;">Gagal memuat data.</p>';
  }
}

function tampilkanLaporan(data) {
  const container = document.getElementById('laporan-progres');

  if (!data.length) {
    container.innerHTML = '<p>Tidak ada data progres.</p>';
    return;
  }

  const kelompok = {};
  data.forEach(item => {
    const key = `${item.kelas} - ${item.jenis}`;
    if (!kelompok[key]) kelompok[key] = [];
    kelompok[key].push(item);
  });

  container.innerHTML = '';

  Object.entries(kelompok).forEach(([judul, materiList]) => {
    const section = document.createElement('section');
    const h2 = document.createElement('h2');
    h2.textContent = judul;
    section.appendChild(h2);

    const table = document.createElement('table');
    table.innerHTML = `
      <thead>
        <tr>
          <th>Kelas</th>
          <th>Jenis</th>
          <th>Materi</th>
          <th>Jml Hal.</th>
          <th>Hal</th>
          <th>Target</th>
          <th>Status</th>
          <th>Keterangan</th>
          <th>Hari ke-</th>
          <th>Sisa Hari</th>
        </tr>
      </thead>
      <tbody>
        ${materiList.map(item => `
          <tr class="${item.status}">
            <td>${item.kelas}</td>
            <td>${item.jenis}</td>
            <td>${item.materi}</td>
            <td>${item.halaman_total}</td>
            <td>${item.halaman_tercapai}</td>
            <td>${item.halaman_target}</td>
            <td>${statusLabel(item.status)}</td>
            <td>${item.keterangan}</td>
            <td>${item.hari_ke}</td>
            <td>${item.countdown}</td>
          </tr>
        `).join('')}
      </tbody>
    `;

    section.appendChild(table);
    container.appendChild(section);
  });
}

function statusLabel(status) {
  switch (status) {
    case 'terlampaui': return '✅ Terlampaui';
    case 'terpenuhi': return '🟡 Sesuai Target';
    case 'tertinggal': return '❌ Tertinggal';
    default: return '-';
  }
}
