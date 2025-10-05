window.addEventListener('DOMContentLoaded', () => {
  const tbody = document.querySelector('#tabel-santri tbody');
  const filterKelas = document.getElementById('filterKelas');
  const searchInput = document.getElementById('searchInput');

  let kelasList = [];
  let kelompokList = [];
  let allSantri = [];

 // Ambil data kelas dan kelompok dari server
  async function loadData() {
    try {
      const [resKelas, resKelompok, resSantri] = await Promise.all([
        fetch('/api/kelas'), fetch('/api/kelompok'), fetch('/api/santri')
      ]);

      if (!resKelas.ok || !resKelompok.ok || !resSantri.ok) {
        throw new Error('Gagal mengambil data awal');
      }

      kelasList = await resKelas.json();
      kelompokList = await resKelompok.json();
      allSantri = await resSantri.json();

      populateFilterKelas();
      renderSantri();
    } catch (err) {
      console.error('Error loading data:', err);
    }
  }

  function populateFilterKelas() {
    if (!filterKelas) return;
    filterKelas.innerHTML = `
      <option value="">-- Semua Kelas --</option>
      <option value="belum">Belum Memiliki Kelas</option>
    `;
    kelasList.forEach(k => {
      const opt = document.createElement('option');
      opt.value = k.nama;
      opt.textContent = k.nama;
      filterKelas.appendChild(opt);
    });
    filterKelas.addEventListener('change', renderSantri);
  }

  function renderSantri() {
    tbody.innerHTML = '';
    const selectedKelas = filterKelas.value;
    const keyword = searchInput.value.trim().toLowerCase();

    let filtered = allSantri.filter(s => {
      const matchKelas =
        selectedKelas === '' ||
        (selectedKelas === 'belum' && (!s.kelas_utama || ['-', '', null].includes(s.kelas_utama))) ||
        s.kelas_utama === selectedKelas ||
        s.kelas_extra === selectedKelas;

      const matchSearch = s.nama.toLowerCase().includes(keyword) ||
        (s.alias && s.alias.toLowerCase().includes(keyword));

      return matchKelas && matchSearch;
    });

    filtered.sort((a, b) => {
      const aHasNoKelas = !a.kelas_utama || ['-', '', null].includes(a.kelas_utama);
      const bHasNoKelas = !b.kelas_utama || ['-', '', null].includes(b.kelas_utama);
      return aHasNoKelas === bHasNoKelas ? 0 : aHasNoKelas ? -1 : 1;
    });

    filtered.forEach(santri => {
      const tr = document.createElement('tr');

      const tdNama = document.createElement('td');
      tdNama.textContent = santri.nama;
      tr.appendChild(tdNama);

      const tdAlias = document.createElement('td');
      tdAlias.textContent = santri.alias || '-';
      tr.appendChild(tdAlias);

      const tdKelasUtama = document.createElement('td');
      const selectUtama = createSelect(kelasList, santri.kelas_utama, '-- pilih kelas --');
      tdKelasUtama.appendChild(selectUtama);
      tr.appendChild(tdKelasUtama);

      const tdKelasExtra = document.createElement('td');
      const selectExtra = createSelect(kelasList, santri.kelas_extra, '-- tidak ada --');
      tdKelasExtra.appendChild(selectExtra);
      tr.appendChild(tdKelasExtra);

      const tdKelompok = document.createElement('td');
      const selectKel = createSelect(kelompokList, santri.kelompok, '-- tidak ada --');
      tdKelompok.appendChild(selectKel);
      tr.appendChild(tdKelompok);

      const tdStatus = document.createElement('td');
      const selectStatus = document.createElement('select');
      ['aktif', 'nonaktif', 'lulus', 'pindah'].forEach(st => {
        const opt = document.createElement('option');
        opt.value = st;
        opt.textContent = st;
        if (st === santri.status) opt.selected = true;
        selectStatus.appendChild(opt);
      });
      tdStatus.appendChild(selectStatus);
      tr.appendChild(tdStatus);

      const tdAksi = document.createElement('td');
      const btnSave = document.createElement('button');
      btnSave.textContent = '💾';
      btnSave.title = 'Simpan Perubahan';
      btnSave.addEventListener('click', () => saveUpdates(santri.id, {
        kelas_utama: selectUtama.value || null,
        kelas_extra: selectExtra.value || null,
        kelompok: selectKel.value || null,
        status: selectStatus.value
      }));
      tdAksi.appendChild(btnSave);
      tr.appendChild(tdAksi);

      tbody.appendChild(tr);
    });
  }

  function createSelect(list, selectedVal, placeholder) {
    const sel = document.createElement('select');
    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = placeholder;
    sel.appendChild(blank);
    list.forEach(item => {
      const o = document.createElement('option');
      o.value = item.nama;
      o.textContent = item.nama;
      if (item.nama === selectedVal) o.selected = true;
      sel.appendChild(o);
    });
    return sel;
  }

  async function saveUpdates(id, updatedData) {
    try {
      const res = await fetch(`/api/santri/kelola/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });

      if (!res.ok) throw new Error('Gagal simpan update');
      alert('Perubahan disimpan');
      await loadData(); // Refresh table
    } catch (err) {
      console.error(err);
      alert('Error saat menyimpan perubahan');
    }
  }

  searchInput.addEventListener('input', renderSantri);

  loadData();
});
