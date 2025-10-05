document.addEventListener('DOMContentLoaded', () => {
  const tanggalInput = document.getElementById('viewTanggal');
  const kelompokSelect = document.getElementById('viewKelompok');
  const kegiatanSelect = document.getElementById('viewKegiatan');
  const tampilkanBtn = document.getElementById('tampilkanBtn');
  const tabel = document.getElementById('tabelHasilAbsen');
  const tbody = tabel.querySelector('tbody');
  const loadingIndicator = document.getElementById('loading');
  const pesanKosong = document.getElementById('pesanKosong');

  let semuaKelompok = [];
  let semuaSantri = [];

  // Mapping angka keterangan ke string
  function mapKeterangan(num) {
    return {
      1: 'Hadir',
      2: 'Izin',
      3: 'Alpa'
    }[num] || '-';
  }

  // Ambil data kelompok & santri dari server
  async function fetchData() {
    try {
      const [kelompokRes, santriRes] = await Promise.all([
        fetch('/api/kelompok'),
        fetch('/api/santri')
      ]);

      if (!kelompokRes.ok || !santriRes.ok) {
        throw new Error('Gagal ambil data dari server');
      }

      semuaKelompok = await kelompokRes.json();
      semuaSantri = (await santriRes.json()).filter(s => s.status === 'aktif');

      isiDropdownKelompok();
    } catch (err) {
      alert('Gagal memuat data kelompok atau santri');
      console.error(err);
    }
  }

  // Isi dropdown kelompok
  function isiDropdownKelompok() {
    kelompokSelect.innerHTML = '<option value="">-- Pilih Kelompok --</option>';
    semuaKelompok.forEach(k => {
      const option = document.createElement('option');
      option.value = k.id;
      option.textContent = k.nama;
      kelompokSelect.appendChild(option);
    });
    kelompokSelect.disabled = true;
    kegiatanSelect.disabled = true;
    tampilkanBtn.disabled = true;
  }

  // Reset tabel dan pesan
  function resetTabel() {
    tbody.innerHTML = '';
    tabel.style.display = 'none';
    pesanKosong.style.display = 'none';
  }

  // Event handler enable dropdown/tombol sesuai alur input
  tanggalInput.addEventListener('change', () => {
    if (tanggalInput.value) {
      kelompokSelect.disabled = false;
    } else {
      kelompokSelect.value = '';
      kelompokSelect.disabled = true;
      kegiatanSelect.value = '';
      kegiatanSelect.disabled = true;
      tampilkanBtn.disabled = true;
      resetTabel();
    }
  });

  kelompokSelect.addEventListener('change', () => {
    if (kelompokSelect.value) {
      kegiatanSelect.disabled = false;
    } else {
      kegiatanSelect.value = '';
      kegiatanSelect.disabled = true;
      tampilkanBtn.disabled = true;
      resetTabel();
    }
  });

  kegiatanSelect.addEventListener('change', () => {
    tampilkanBtn.disabled = !kegiatanSelect.value;
  });

  // Tampilkan tabel hasil absensi
  function tampilkanTabel(dataAbsen, kelompok) {
    // Filter santri sesuai kelompok
    const santriKelompok = semuaSantri.filter(s => s.kelompok === kelompok.nama);

    // Urutkan berdasarkan peran (Ketua, KU, Penerobos, Anggota)
    santriKelompok.sort((a, b) => {
      const rank = s => {
        if (s.nama === kelompok.ketua) return 1;
        if (s.nama === kelompok.ku) return 2;
        if (s.nama === kelompok.penerobos) return 3;
        return 4;
      };
      return rank(a) - rank(b);
    });

    tbody.innerHTML = '';
    santriKelompok.forEach(s => {
      let peran = 'Anggota';
      if (s.nama === kelompok.ketua) peran = 'Ketua';
      else if (s.nama === kelompok.ku) peran = 'KU';
      else if (s.nama === kelompok.penerobos) peran = 'Penerobos';

      // Cari data absensi sesuai nama santri (case-insensitive trim)
      const absen = dataAbsen.find(a =>
        a?.nama_santri?.trim().toLowerCase() === s?.nama?.trim().toLowerCase()
      );

      const keterangan = absen ? mapKeterangan(parseInt(absen.keterangan)) : '-';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.nama}</td>
        <td>${peran}</td>
        <td>${keterangan}</td>
      `;
      tbody.appendChild(tr);
    });

    tabel.style.display = 'table';
  }

  // Event klik tombol tampilkan
  tampilkanBtn.addEventListener('click', async () => {
    const tanggal = tanggalInput.value;
    const kelompokId = kelompokSelect.value;
    const kegiatan = kegiatanSelect.value;

    if (!tanggal || !kelompokId || !kegiatan) {
      alert('Semua field harus diisi');
      return;
    }

    try {
      resetTabel();
      loadingIndicator.style.display = 'block';
      pesanKosong.style.display = 'none';

      // Fetch data absen_kelompok dari backend
      const res = await fetch(`/api/absen-kelompok/${kelompokId}?tanggal=${tanggal}&kegiatan=${kegiatan}`);
      if (!res.ok) throw new Error('Gagal ambil data absen');

      const dataAbsen = await res.json();
      console.log('Data absen_kelompok:', dataAbsen);

      if (dataAbsen.length === 0) {
        pesanKosong.style.display = 'block';
        return;
      }

      const kelompok = semuaKelompok.find(k => k.id == kelompokId);
      if (!kelompok) {
        alert('Data kelompok tidak ditemukan');
        return;
      }

      tampilkanTabel(dataAbsen, kelompok);
    } catch (err) {
      alert('Terjadi kesalahan saat mengambil data absen');
      console.error(err);
    } finally {
      loadingIndicator.style.display = 'none';
    }
  });

  // Init disable controls dan sembunyikan tabel, pesan, loading
  kelompokSelect.disabled = true;
  kegiatanSelect.disabled = true;
  tampilkanBtn.disabled = true;
  tabel.style.display = 'none';
  loadingIndicator.style.display = 'none';
  pesanKosong.style.display = 'none';

  // Mulai ambil data kelompok & santri
  fetchData();
});
