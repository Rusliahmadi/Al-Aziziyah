window.addEventListener('DOMContentLoaded', () => {
  let dataSantri = [];
  let dataGuru = [];

  const form = document.getElementById('form-kelas');
  const tbody = document.querySelector('#table-kelas tbody');
  const waliKelasSelect = document.getElementById('wali_kelas');
  const ketuaSelect = document.getElementById('ketua');
  const kuSelect = document.getElementById('ku');
  const penerobosSelect = document.getElementById('penerobos');
  const btnInput = document.getElementById('btn-input-kelas');
  const btnBatal = document.getElementById('btn-batal');
  const btnKembali = document.getElementById('btn-kembali');
  const editId = sessionStorage.getItem('editKelasId');

  // Fungsi isi dropdown dengan validasi elemen
  function isiDropdown(selectEl, items, placeholder) {
    if (!selectEl) {
      console.warn(`Elemen dropdown untuk '${placeholder}' tidak ditemukan.`);
      return;
    }

    selectEl.innerHTML = `<option disabled selected>-- Pilih ${placeholder} --</option>`;
    items.forEach(item => {
      selectEl.insertAdjacentHTML('beforeend',
        `<option value="${item.nama}">${item.nama}</option>`
      );
    });
  }

  // Filter santri berdasarkan nama kelas (utama/ekstra)
  function filterSantriByKelas(namaKelas) {
    return dataSantri.filter(s =>
      s.status === 'aktif' &&
      (s.kelas_utama === namaKelas || s.kelas_extra === namaKelas)
    );
  }

  // Isi dropdown ketua, ku, penerobos berdasarkan nama kelas
  function updateSantriDropdowns(namaKelas) {
    const arr = filterSantriByKelas(namaKelas);
    isiDropdown(ketuaSelect, arr, 'Ketua');
    isiDropdown(kuSelect, arr, 'KU');
    isiDropdown(penerobosSelect, arr, 'Penerobos');
  }

  // Load data guru & santri lalu isi dropdown wali kelas
  async function loadGuruAndSantri() {
  try {
    const [guruRes, santriRes] = await Promise.all([
      fetch('/api/guru'),
      fetch('/api/santri')
    ]);

    dataGuru = guruRes.ok ? await guruRes.json() : [];
    dataSantri = santriRes.ok ? await santriRes.json() : [];

    if (waliKelasSelect) {
      const guruValid = dataGuru.filter(g => g.dapukan === 'Guru');
      isiDropdown(waliKelasSelect, guruValid, 'Wali Kelas');
    }

    if (form && editId) await loadEditData(editId);
  } catch (err) {
    console.error('Gagal memuat guru/santri:', err);
  }
}

  // Load data kelas untuk mode edit
  async function loadEditData(id) {
    try {
      const res = await fetch(`/api/kelas/${id}`);
      if (!res.ok) return alert('Kelas tidak ditemukan');

      const kl = await res.json();

      form.nama.value = kl.nama;
      waliKelasSelect.value = kl.wali_kelas || '';
      updateSantriDropdowns(kl.nama);
      ketuaSelect.value = kl.ketua || '';
      kuSelect.value = kl.ku || '';
      penerobosSelect.value = kl.penerobos || '';
    } catch (err) {
      alert('Gagal memuat data kelas');
    }
  }

  // Submit form tambah/edit kelas
  form?.addEventListener('submit', async e => {
    e.preventDefault();

    const payload = {
      nama: form.nama.value.trim(),
      wali_kelas: waliKelasSelect?.value || '',
      ketua: ketuaSelect?.value || '',
      ku: kuSelect?.value || '',
      penerobos: penerobosSelect?.value || ''
    };

    const method = editId ? 'PUT' : 'POST';
    const url = editId ? `/api/kelas/${editId}` : '/api/kelas';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert(`Kelas berhasil ${editId ? 'diperbarui' : 'ditambahkan'}!`);
        sessionStorage.removeItem('editKelasId');
        window.location.href = 'daftar-kelas.html';
      } else {
        alert('Gagal menyimpan data kelas.');
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menyimpan kelas.');
    }
  });

  // Update dropdown santri saat nama kelas diubah (input manual)
  form?.nama?.addEventListener('input', () => {
    const val = form.nama.value.trim();
    if (val) updateSantriDropdowns(val);
  });

  // Tombol batal
  btnBatal?.addEventListener('click', () => {
    sessionStorage.removeItem('editKelasId');
    form?.reset();
  });

  // Tombol kembali
  btnKembali?.addEventListener('click', () => {
    sessionStorage.removeItem('editKelasId');
    window.location.href = 'daftar-kelas.html';
  });

  // Tombol input kelas baru
  btnInput?.addEventListener('click', () => {
    window.location.href = 'input-kelas.html';
  });

  // Load tabel daftar kelas
  async function loadTable() {
    if (!tbody) return;

    try {
      const res = await fetch('/api/kelas');
      const data = res.ok ? await res.json() : [];

      tbody.innerHTML = '';

      if (!data.length) {
        tbody.innerHTML = '<tr><td colspan="6">Belum ada kelas</td></tr>';
        return;
      }

      data.forEach(k => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${k.nama}</td>
          <td>${k.wali_kelas || '-'}</td>
          <td>${k.ketua || '-'}</td>
          <td>${k.ku || '-'}</td>
          <td>${k.penerobos || '-'}</td>
          <td>
            <button class="btn-edit" data-id="${k.id}">✏️</button>
            <button class="btn-delete" data-id="${k.id}">🗑️</button>
          </td>`;
        tbody.appendChild(tr);
      });

      // Event tombol edit
      tbody.querySelectorAll('.btn-edit').forEach(btn =>
        btn.addEventListener('click', () => {
          sessionStorage.setItem('editKelasId', btn.dataset.id);
          window.location.href = 'input-kelas.html';
        })
      );

      // Event tombol delete
      tbody.querySelectorAll('.btn-delete').forEach(btn =>
        btn.addEventListener('click', async () => {
          if (confirm('Hapus kelas ini?')) {
            await fetch(`/api/kelas/${btn.dataset.id}`, { method: 'DELETE' });
            loadTable(); // Reload tabel setelah hapus
          }
        })
      );
    } catch (err) {
      console.error('Gagal memuat data kelas:', err);
    }
  }

  // Jalankan inisialisasi
  loadGuruAndSantri();
  if (tbody) loadTable();
});
