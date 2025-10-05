window.addEventListener('DOMContentLoaded', () => {
  const inputTanggal = document.getElementById('inputTanggal');
  const filterKelompok = document.getElementById('filterKelompok');
  const filterKegiatan = document.getElementById('filterKegiatan');
  const tabelAbsensi = document.getElementById('tabelAbsensi');
  const tabelBody = tabelAbsensi.querySelector('tbody');
  const simpanBtn = document.getElementById('simpanAbsen');

  let semuaKelompok = [];
  let semuaSantri = [];

  // Ambil data kelompok dan santri aktif dari API
  async function fetchData() {
    try {
      const [kelompokRes, santriRes] = await Promise.all([
        fetch('/api/kelompok'),
        fetch('/api/santri')
      ]);

      if (!kelompokRes.ok || !santriRes.ok) {
        throw new Error('Gagal mengambil data dari server');
      }

      semuaKelompok = await kelompokRes.json();
      semuaSantri = (await santriRes.json()).filter(s => s.status === 'aktif');

      isiDropdownKelompok(semuaKelompok);
    } catch (error) {
      console.error(error);
      alert('Gagal memuat data kelompok dan santri.');
    }
  }

  // Isi dropdown kelompok
  function isiDropdownKelompok(data) {
    filterKelompok.innerHTML = '<option value="">-- Pilih Kelompok --</option>';
    data.forEach(k => {
      const option = document.createElement('option');
      option.value = k.id;
      option.textContent = k.nama;
      filterKelompok.appendChild(option);
    });
  }

  // Reset fungsi helper
  function resetKelompok() {
    filterKelompok.value = '';
    filterKelompok.disabled = true;
    resetKegiatan();
  }

  function resetKegiatan() {
    filterKegiatan.value = '';
    filterKegiatan.disabled = true;
    resetTabel();
  }

  function resetTabel() {
    tabelBody.innerHTML = '';
    tabelAbsensi.style.display = 'none';
    simpanBtn.style.display = 'none';
  }

  // Aktivasi dropdown kelompok setelah tanggal diisi
  inputTanggal.addEventListener('change', () => {
    if (inputTanggal.value) {
      filterKelompok.disabled = false;
    } else {
      resetKelompok();
    }
  });

  // Saat pilih kelompok, aktifkan dropdown kegiatan
  filterKelompok.addEventListener('change', () => {
    resetKegiatan();
    if (filterKelompok.value) {
      filterKegiatan.disabled = false;
    }
  });

  // Saat pilih kegiatan, tampilkan tabel anggota
  filterKegiatan.addEventListener('change', () => {
    resetTabel();
    if (!filterKegiatan.value) return;

    const idKelompok = filterKelompok.value;
    const kelompok = semuaKelompok.find(k => k.id == idKelompok);
    if (!kelompok) return;

    const anggota = semuaSantri.filter(s => s.kelompok === kelompok.nama);

    // Urutkan anggota berdasarkan posisi
    anggota.sort((a, b) => {
      const rank = s => {
        if (s.nama === kelompok.ketua) return 1;
        if (s.nama === kelompok.ku) return 2;
        if (s.nama === kelompok.penerobos) return 3;
        return 4;
      };
      return rank(a) - rank(b);
    });

    // Buat baris tabel dengan radio button
    tabelBody.innerHTML = '';
    anggota.forEach(s => {
      let peran = 'Anggota';
      if (s.nama === kelompok.ketua) peran = 'Ketua';
      else if (s.nama === kelompok.ku) peran = 'KU';
      else if (s.nama === kelompok.penerobos) peran = 'Penerobos';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.nama}</td>
        <td>${peran}</td>
        <td data-nama="${s.nama}">
          <label>
            <input type="radio" name="keterangan-${s.nama}" value="hadir" checked> Hadir
          </label>
          <label>
            <input type="radio" name="keterangan-${s.nama}" value="izin"> Izin
          </label>
          <label>
            <input type="radio" name="keterangan-${s.nama}" value="alpa"> Alpa
          </label>
        </td>
      `;
      tabelBody.appendChild(tr);
    });

    tabelAbsensi.style.display = '';
    simpanBtn.style.display = '';
  });

  // Simpan absen
  simpanBtn.addEventListener('click', async () => {
    const tanggal = inputTanggal.value;
    const idKelompok = filterKelompok.value;
    const kegiatan = filterKegiatan.value;

    if (!tanggal || !idKelompok || !kegiatan) {
      alert('Tanggal, kelompok, dan kegiatan harus diisi!');
      return;
    }

    const dataAbsen = [];
    tabelBody.querySelectorAll('tr').forEach(tr => {
      const nama = tr.querySelector('td[data-nama]').dataset.nama;
      const selectedRadio = tr.querySelector(`input[name="keterangan-${nama}"]:checked`);
      const keterangan = selectedRadio ? selectedRadio.value : 'hadir'; // default
      dataAbsen.push({ nama, keterangan });
    });

    const payload = {
      kelompokId: idKelompok,
      tanggal,
      kegiatan,
      absen: dataAbsen
    };

    try {
      const res = await fetch('/api/absen-kelompok', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Gagal menyimpan absen');

      alert('Absensi berhasil disimpan!');
      inputTanggal.value = '';
      resetKelompok();
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menyimpan absen');
    }
  });

  // Mulai ambil data kelompok dan santri
  fetchData();
});
