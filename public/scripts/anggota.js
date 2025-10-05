window.addEventListener('DOMContentLoaded', () => {
  const filterKelompok = document.getElementById('filterKelompok');
  const tabelBody = document.querySelector('#tabelAnggota tbody');
  const wali1Span = document.getElementById('wali1');
  const wali2Span = document.getElementById('wali2');
  const detailKelompok = document.getElementById('detailKelompok');
  const jumlahAnggota = document.getElementById('jumlahAnggota');

  let semuaKelompok = [];
  let semuaSantri = [];

  // Fungsi fetch data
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
    } catch (err) {
      console.error('Fetch error:', err);
      alert('Gagal memuat data.');
    }
  }

  // Fungsi isi dropdown
  function isiDropdownKelompok(data) {
    filterKelompok.innerHTML = '<option value="">-- Pilih Kelompok --</option>';
    data.forEach(k => {
      const option = document.createElement('option');
      option.value = k.nama;
      option.textContent = k.nama;
      filterKelompok.appendChild(option);
    });
  }

  // Ketika dropdown berubah
  filterKelompok.addEventListener('change', () => {
    const namaKelompok = filterKelompok.value;

    if (!namaKelompok) {
      detailKelompok.style.display = 'none';
      tabelBody.innerHTML = '';
      wali1Span.textContent = '-';
      wali2Span.textContent = '-';
      jumlahAnggota.textContent = '';
      return;
    }

    const kelompok = semuaKelompok.find(k => k.nama === namaKelompok);
    if (!kelompok) {
      detailKelompok.style.display = 'none';
      return;
    }

    const anggota = semuaSantri.filter(s => s.kelompok === namaKelompok);

    // Urutkan anggota berdasarkan dapukan
    anggota.sort((a, b) => {
      const getRank = (s) => {
        if (s.nama === kelompok.ketua) return 1;
        if (s.nama === kelompok.ku) return 2;
        if (s.nama === kelompok.penerobos) return 3;
        return 4;
      };
      return getRank(a) - getRank(b);
    });

    // Update wali
    wali1Span.textContent = kelompok.wali1 || '-';
    wali2Span.textContent = kelompok.wali2 || '-';

    // Update tabel
    tabelBody.innerHTML = '';
    anggota.forEach(s => {
      let dapukan = 'Anggota';
      if (s.nama === kelompok.ketua) dapukan = 'Ketua';
      else if (s.nama === kelompok.ku) dapukan = 'KU';
      else if (s.nama === kelompok.penerobos) dapukan = 'Penerobos';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.nama}</td>
        <td>${dapukan}</td>
        <td>${s.kelas_utama || '-'}</td>
      `;
      tabelBody.appendChild(tr);
    });

    jumlahAnggota.textContent = `Jumlah: ${anggota.length} orang`;
    detailKelompok.style.display = 'block';
  });

  // Ambil data awal
  fetchData();
});
