window.addEventListener('DOMContentLoaded', () => {
  const tbody = document.querySelector('#table-santri tbody');
  const filterKelas = document.getElementById('filterKelas');
  const filterKelompok = document.getElementById('filterKelompok');
  const searchInput = document.getElementById('searchSantri');
  const btnInputSantri = document.getElementById('btn-input-santri');
  const form = document.getElementById('form-santri');
  const editId = sessionStorage.getItem('editSantriId');
  let semuaDataSantri = [];

  // ========================
  // Format Tanggal
  // ========================

  function toIndoDateString(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  function toISODateString(indoDateStr) {
    if (!indoDateStr) return '';
    const [day, month, year] = indoDateStr.split('/');
    if (!day || !month || !year) return '';
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  function formatTanggal(tanggal) {
    return toIndoDateString(tanggal);
  }

  // ========================
  // Tabel Santri
  // ========================

  function renderTabelSantri(data) {
    if (!tbody) return;
    tbody.innerHTML = '';

    if (data.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="12">Tidak ada data</td>`;
      tbody.appendChild(tr);
      return;
    }

    data.forEach(santri => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><a href="laporan-santri.html?id=${santri.id}" class="nama-santri-link">${santri.nama}</a></td>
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
        <td><button class="btn-edit" data-id="${santri.id}">✏️</button></td>
      `;
      tbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        sessionStorage.setItem('editSantriId', id);
        window.location.href = 'input-santri.html';
      });
    });
  }

  // ========================
  // Fetch Data
  // ========================

  async function ambilDataSantri() {
    try {
      const res = await fetch('/api/santri');
      const data = await res.json();
      semuaDataSantri = data.filter(s => s.status === 'aktif');
      renderTabelSantri(semuaDataSantri);
      isiDropdownFilter(semuaDataSantri);
    } catch (err) {
      console.error('Gagal fetch data:', err);
    }
  }

  function isiDropdownFilter(data) {
    const kelasSet = new Set();
    const kelompokSet = new Set();

    data.forEach(s => {
      if (s.kelas_utama) kelasSet.add(s.kelas_utama);
      if (s.kelas_extra) kelasSet.add(s.kelas_extra);
      if (s.kelompok) kelompokSet.add(s.kelompok);
    });

    [...kelasSet].sort().forEach(kelas => {
      const option = document.createElement('option');
      option.value = kelas;
      option.textContent = kelas;
      filterKelas?.appendChild(option);
    });

    [...kelompokSet].sort().forEach(kelompok => {
      const option = document.createElement('option');
      option.value = kelompok;
      option.textContent = kelompok;
      filterKelompok?.appendChild(option);
    });
  }

  function filterDataSantri() {
    const selectedKelas = filterKelas?.value || '';
    const selectedKelompok = filterKelompok?.value || '';
    const searchTerm = searchInput?.value.toLowerCase().trim() || '';

    let hasil = semuaDataSantri.filter(s =>
      (selectedKelas === '' || s.kelas_utama === selectedKelas || s.kelas_extra === selectedKelas) &&
      (selectedKelompok === '' || s.kelompok === selectedKelompok)
    );

    if (searchTerm) {
      hasil = hasil.filter(s =>
        (s.nama && s.nama.toLowerCase().includes(searchTerm)) ||
        (s.alias && s.alias.toLowerCase().includes(searchTerm))
      );
    }

    renderTabelSantri(hasil);
  }

  // ========================
  // Tombol Tambah Santri
  // ========================

  btnInputSantri?.addEventListener('click', () => {
    sessionStorage.removeItem('editSantriId');
    window.location.href = 'input-santri.html';
  });

  // ========================
  // Form Input/Edit
  // ========================

  async function getSantriById(id) {
    const res = await fetch(`/api/santri/${id}`);
    if (!res.ok) throw new Error('Santri tidak ditemukan');
    return await res.json();
  }

  if (form) {
    const isEdit = !!editId;

    if (isEdit) {
      getSantriById(editId).then(s => {
        form.nama.value = s.nama || '';
        form.alias.value = s.alias || '';
        form.jk.value = s.jk || '';
        form.tgl_lahir.value = toIndoDateString(s.tgl_lahir);
        form.wali.value = s.wali || '';
        form.alamat.value = s.alamat || '';
        form.tgl_masuk.value = toIndoDateString(s.tgl_masuk);
      }).catch(err => {
        alert('Gagal memuat data santri.');
        console.error(err);
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dataSantri = {
        nama: form.nama.value,
        alias: form.alias.value,
        jk: form.jk.value,
        tgl_lahir: toISODateString(form.tgl_lahir.value),
        wali: form.wali.value,
        alamat: form.alamat.value,
        tgl_masuk: toISODateString(form.tgl_masuk.value)
      };

      try {
        if (isEdit) {
          await fetch(`/api/santri/${editId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dataSantri)
          });
          alert('Data santri berhasil diperbarui!');
        } else {
          await fetch('/api/santri', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dataSantri)
          });
          alert('Data santri berhasil ditambahkan!');
        }

        sessionStorage.removeItem('editSantriId');
        window.location.href = 'santri.html';
      } catch (err) {
        console.error('Gagal kirim data:', err);
        alert('Terjadi kesalahan saat menyimpan data.');
      }
    });

    document.getElementById('btn-batal')?.addEventListener('click', () => {
      sessionStorage.removeItem('editSantriId');
      form.reset();
      window.location.href = 'santri.html';
    });

    document.getElementById('btn-kembali')?.addEventListener('click', () => {
      sessionStorage.removeItem('editSantriId');
      window.location.href = 'santri.html';
    });
  }

  // ========================
  // Jalankan saat halaman dimuat
  // ========================

  if (tbody) ambilDataSantri();

  filterKelas?.addEventListener('change', filterDataSantri);
  filterKelompok?.addEventListener('change', filterDataSantri);
  searchInput?.addEventListener('input', filterDataSantri);
});
