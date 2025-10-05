document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-guru');
  const tbody = document.querySelector('#table-guru tbody');
  const btnInput = document.getElementById('btn-input-guru');
  const editId = sessionStorage.getItem('editGuruId');
  const API_URL = '/api/guru';

  // Format tanggal ke dd/mm/yyyy
  function formatTanggalDDMMYYYY(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (isNaN(d)) return '';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  // Form input/edit guru
  if (form) {
    if (editId) {
      loadGuruForEdit(editId);
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dataGuru = ambilDataForm();

      try {
        const url = editId ? `${API_URL}/${editId}` : API_URL;
        const method = editId ? 'PUT' : 'POST';

        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json' },
            credentials: 'include', 
          body: JSON.stringify(dataGuru)
        });

        if (!res.ok) throw new Error('Gagal menyimpan data');

        alert(editId ? 'Data guru berhasil diperbarui!' : 'Data guru berhasil disimpan!');
        sessionStorage.removeItem('editGuruId');
        window.location.href = 'data-guru.html';

      } catch (error) {
        console.error(error);
        alert('Terjadi kesalahan saat menyimpan data guru.');
      }
    });

    document.getElementById('btn-batal')?.addEventListener('click', () => {
      sessionStorage.removeItem('editGuruId');
    });

    document.getElementById('btn-kembali')?.addEventListener('click', () => {
      sessionStorage.removeItem('editGuruId');
      window.location.href = './data-guru.html';
    });
  }

  // Tombol input guru baru
  btnInput?.addEventListener('click', () => {
    sessionStorage.removeItem('editGuruId');
    window.location.href = './input-data-guru.html';
  });

  // Tampilkan semua data guru
  if (tbody) {
    loadDataGuru();
  }

  function ambilDataForm() {
    return {
      nama: form.nama.value,
      alamat: form.alamat.value,
      no_hp: form.no_hp.value,
      dapukan: form.dapukan.value,
      mulai_bertugas: form.mulai_bertugas.value,
      wali_kelas: "",
      wali_kelompok: ""
    };
  }

  // Ambil data guru untuk mode edit
  async function loadGuruForEdit(id) {
    try {
      const res = await fetch(`${API_URL}/${id}`);
      if (!res.ok) throw new Error('Guru tidak ditemukan');
      const guru = await res.json();

      form.nama.value = guru.nama;
      form.alamat.value = guru.alamat;
      form.no_hp.value = guru.no_hp;
      form.dapukan.value = guru.dapukan || '';
      form.mulai_bertugas.value = guru.mulai_bertugas?.slice(0, 10) || '';

    } catch (error) {
      console.error(error);
      alert('Gagal memuat data guru untuk diedit.');
      window.location.href = './data-guru.html';
    }
  }

  // Tampilkan daftar guru
  async function loadDataGuru() {
    try {
      const [guruRes, kelasRes, kelompokRes] = await Promise.all([
        fetch(API_URL).then(res => res.json()),
        fetch('/api/kelas').then(res => res.json()),
        fetch('/api/kelompok').then(res => res.json()),
      ]);

      if (!Array.isArray(guruRes)) throw new Error('Data guru tidak valid');
      if (!Array.isArray(kelasRes)) throw new Error('Data kelas tidak valid');
      if (!Array.isArray(kelompokRes)) throw new Error('Data kelompok tidak valid');

      tbody.innerHTML = '';
      guruRes.forEach(guru => {
        const waliKelas = kelasRes.find(k => k.wali_kelas === guru.nama)?.nama || '';
        const waliKelompok = kelompokRes.find(k => k.wali1 === guru.nama || k.wali2 === guru.nama)?.nama || '';
        const mulaiBertugasFormatted = formatTanggalDDMMYYYY(guru.mulai_bertugas);

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${guru.nama}</td>
          <td>${guru.alamat}</td>
          <td>${guru.no_hp}</td>
          <td>${guru.dapukan || ''}</td>
          <td>${mulaiBertugasFormatted}</td>
          <td>${waliKelas}</td>
          <td>${waliKelompok}</td>
          <td>
            <button class="btn-edit" data-id="${guru.id}">✏️</button>
            <button class="btn-hapus" data-id="${guru.id}">🗑️</button>
          </td>
        `;
        tbody.appendChild(tr);
      });

      // Tombol edit
      document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => {
          sessionStorage.setItem('editGuruId', btn.dataset.id);
          window.location.href = './input-data-guru.html';
        });
      });

      // Tombol hapus
      document.querySelectorAll('.btn-hapus').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.id;
          if (confirm('Yakin ingin menghapus guru ini?')) {
            try {
              const res = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                credentials: 'include',
              });

              if (!res.ok) throw new Error('Gagal menghapus guru');
              alert('Guru berhasil dihapus!');
              loadDataGuru();
            } catch (error) {
              console.error(error);
              alert('Gagal menghapus guru.');
            }
          }
        });
      });

    } catch (error) {
      console.error(error);
      alert('Gagal memuat data guru.');
    }
  }
});
