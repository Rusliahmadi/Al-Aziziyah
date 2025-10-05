window.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-kelompok');
  const tabel = document.querySelector('#tabel-kelompok tbody');
  const urlParam = new URLSearchParams(window.location.search);
  const editId = urlParam.get('id');

  if (form) {
    const namaInput = form.nama;
    const wali1Select = form.querySelector('#wali1');
    const wali2Select = form.querySelector('#wali2');
    const ketuaSelect = form.ketua;
    const kuSelect = form.ku;
    const penerobosSelect = form.penerobos;
    const btnKembali = document.getElementById('btn-kembali');
    const btnBatal = document.getElementById('btn-batal');

    let dataGuruAll = [];

    async function loadGuru() {
      const res = await fetch('/api/guru');
      dataGuruAll = await res.json();
      populateWali();
      if (editId) loadKelompok(editId);
    }

    function populateWali() {
      wali1Select.innerHTML = '<option value="">-- Pilih Wali 1 --</option>';
      wali2Select.innerHTML = '<option value="">-- Pilih Wali 2 --</option>';
      const setNama = new Set(dataGuruAll.map(g => g.nama));
      setNama.forEach(n => {
        const option = `<option value="${n}">${n}</option>`;
        wali1Select.insertAdjacentHTML('beforeend', option);
        wali2Select.insertAdjacentHTML('beforeend', option);
      });
    }

    async function loadKelompok(id) {
      const res = await fetch(`/api/kelompok/${id}`);
      if (!res.ok) return alert('Kelompok tidak ditemukan');
      const data = await res.json();
      namaInput.value = data.nama;
      wali1Select.value = data.wali1 || '';
      wali2Select.value = data.wali2 || '';
      ketuaSelect.value = data.ketua || '';
      kuSelect.value = data.ku || '';
      penerobosSelect.value = data.penerobos || '';

      populateSantri(data.nama);
    }

    async function populateSantri(namaKelompok) {
      const res = await fetch(`/api/santri?kelompok=${encodeURIComponent(namaKelompok)}&status=aktif`);
      const data = await res.json();
      [ketuaSelect, kuSelect, penerobosSelect].forEach(sel => {
        sel.innerHTML = '<option value="">-- Pilih --</option>';
        data.forEach(s => {
          sel.insertAdjacentHTML('beforeend', `<option value="${s.nama}">${s.nama}</option>`);
        });
      });
    }

    namaInput.addEventListener('blur', () => {
      if (!editId && namaInput.value.trim()) populateSantri(namaInput.value.trim());
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        nama: namaInput.value.trim(),
        wali1: wali1Select.value,
        wali2: wali2Select.value,
        ketua: ketuaSelect.value,
        ku: kuSelect.value,
        penerobos: penerobosSelect.value
      };

      const option = {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      };
      const url = editId ? `/api/kelompok/${editId}` : '/api/kelompok';
      const res = await fetch(url, option);
      if (res.ok) {
        alert(`Kelompok ${editId ? 'diperbarui' : 'disimpan'}!`);
        window.location.href = 'kelompok.html';
      } else alert('Gagal simpan kelompok');
    });

    btnKembali?.addEventListener('click', () => window.location.href = 'kelompok.html');
    btnBatal?.addEventListener('click', () => {
      if (confirm('Batalkan perubahan?')) {
        if (editId) return loadKelompok(editId);
        form.reset();
      }
    });

    loadGuru();
  }

  if (tabel) {
    async function loadTable() {
      const res = await fetch('/api/kelompok');
      const data = await res.json();
      tabel.innerHTML = '';
      if (!data.length) return tabel.innerHTML = '<tr><td colspan="7">Belum ada kelompok</td></tr>';
      data.forEach(k => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${k.nama}</td><td>${k.wali1 || '-'}</td><td>${k.wali2 || '-'}</td>
          <td>${k.ketua || '-'}</td><td>${k.ku || '-'}</td><td>${k.penerobos || '-'}</td>
          <td>
            <button class="btn-edit" data-id="${k.id}">✏️</button>
            <button class="btn-hapus" data-id="${k.id}">🗑️</button>
          </td>`;
        tabel.appendChild(row);
      });

      tabel.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => window.location.href = `input-kelompok.html?id=${btn.dataset.id}`);
      });

      tabel.querySelectorAll('.btn-hapus').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (confirm('Yakin ingin menghapus?')) {
            await fetch(`/api/kelompok/${btn.dataset.id}`, { method: 'DELETE' });
            alert('Terhapus');
            loadTable();
          }
        });
      });
    }
    loadTable();
  }
});
