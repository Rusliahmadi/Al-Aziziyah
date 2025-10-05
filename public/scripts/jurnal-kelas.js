document.addEventListener('DOMContentLoaded', () => {
  const baseUrl = 'http://localhost:3000/api';

  const form = document.getElementById('form-jurnal');
  const tanggalInput = document.getElementById('tanggal');
  const hariInput = document.getElementById('hari');
  const kelasSelect = document.getElementById('kelas');
  const sesiSelect = document.getElementById('sesi');
  const guruSelect = document.getElementById('guru');
  const materiSelect = document.getElementById('materi');
  const mulaiHal = document.getElementById('mulai_hal');
  const mulaiAyat = document.getElementById('mulai_ayat');
  const sampaiHal = document.getElementById('sampai_hal');
  const sampaiAyat = document.getElementById('sampai_ayat');
  const targetInput = document.getElementById('target_halaman');
  const tercapaiInput = document.getElementById('halaman_dicapai');
  const statusInput = document.getElementById('status');
  const jamMulai = document.getElementById('jam_mulai');
  const jamSelesai = document.getElementById('jam_selesai');
  const kelasKosongCheckbox = document.getElementById('kelasKosong');

  let semuaMateri = [];

  const durasiSesi = {
    'Pagi': {
      'Reguler': 150,
      'SMP 1': 90,
      'SMP 2': 90,
      'SMP 3': 90,
    },
    'Siang': {
      'Lambatan': 90,
      'Cepatan': 90,
      'BacaPegon': 90,
      'Saringan': 90,
    },
    'Malam': 105,
    "Ba'da Subuh": 30
  };

  function getDurasi(kelas, sesi) {
    if ((sesi === 'Malam' || sesi === "Ba'da Subuh") && kelas === 'Reguler') return 0;
    if (sesi === 'Malam' || sesi === "Ba'da Subuh") return durasiSesi[sesi];
    return durasiSesi[sesi]?.[kelas] || 0;
  }

  async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  }

  async function init() {
    try {
      const jadwal = await fetchJSON(`${baseUrl}/jadwal`);
      const kelasUnik = [...new Set(jadwal.map(j => j.kelas))].sort();
      const sesiPrioritas = ['Pagi', 'Siang', 'Malam', "Ba'da Subuh"];
      const sesiUnik = [...new Set(jadwal.map(j => j.sesi))].sort(
        (a, b) => sesiPrioritas.indexOf(a) - sesiPrioritas.indexOf(b)
      );

      kelasSelect.innerHTML = '<option value="">-- Pilih Kelas --</option>';
      kelasUnik.forEach(k => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = k;
        kelasSelect.appendChild(opt);
      });

      sesiSelect.innerHTML = '<option value="">-- Pilih Sesi --</option>';
      sesiUnik.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        sesiSelect.appendChild(opt);
      });

      semuaMateri = await fetchJSON(`${baseUrl}/materi`);
    } catch (err) {
      console.error('Inisialisasi gagal:', err);
    }
  }

  async function updateGuru() {
    const kelas = kelasSelect.value;
    const sesi = sesiSelect.value;
    const hari = hariInput.value;

    if (!kelas || !sesi || !hari) {
      guruSelect.innerHTML = '<option value="">-- Pilih Guru --</option>';
      return;
    }

    try {
      const params = new URLSearchParams({ kelas, sesi, hari });
      const jadwalFiltered = await fetchJSON(`${baseUrl}/jadwal/filter?${params}`);
      const guruUnik = [...new Set(jadwalFiltered.map(j => j.guru))];

      guruSelect.innerHTML = '<option value="">-- Pilih Guru --</option>';
      guruUnik.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = g;
        guruSelect.appendChild(opt);
      });

      if (guruUnik.length === 1) guruSelect.value = guruUnik[0];
    } catch (err) {
      console.error('Gagal load guru:', err);
    }
  }

  async function updateMateri() {
    const kelas = kelasSelect.value;
    const sesi = sesiSelect.value;
    const hari = hariInput.value;

    if (!kelas || !sesi || !hari) {
      materiSelect.innerHTML = '<option value="">-- Pilih Materi --</option>';
      return;
    }

    try {
      const jadwalAll = await fetchJSON(`${baseUrl}/jadwal`);
      const sesiHariIni = jadwalAll.filter(j => j.kelas === kelas && j.hari === hari);

      let totalDurasi = 0;
      let currentDurasi = getDurasi(kelas, sesi);

      if (sesi === 'Malam' || sesi === "Ba'da Subuh") {
        const adaMalam = sesiHariIni.some(j => j.sesi === 'Malam');
        const adaSubuh = sesiHariIni.some(j => j.sesi === "Ba'da Subuh");

        if (adaMalam || adaSubuh) {
          totalDurasi = 0;
          if (adaMalam) totalDurasi += getDurasi(kelas, 'Malam');
          if (adaSubuh) totalDurasi += getDurasi(kelas, "Ba'da Subuh");
          currentDurasi = getDurasi(kelas, sesi);
        }
      } else {
        totalDurasi = currentDurasi;
      }

      materiSelect.innerHTML = '<option value="">-- Pilih Materi --</option>';

      semuaMateri
        .filter(m => m.kelas === kelas)
        .forEach(m => {
          const opt = document.createElement('option');
          opt.value = m.id;

          let targetSesi = m.target_per_hari;

          if (totalDurasi > 0 && currentDurasi > 0) {
            targetSesi = Math.round(m.target_per_hari * currentDurasi / totalDurasi);
            targetSesi = Math.max(1, targetSesi);
          }

          opt.textContent = `${m.jenis} - ${m.materi}`;
          opt.dataset.target = targetSesi;
          materiSelect.appendChild(opt);
        });
    } catch (err) {
      console.error('Gagal update materi:', err);
    }
  }

  function computeProgress() {
    const mulai = Number(mulaiHal.value);
    const sampai = Number(sampaiHal.value);
    if (mulai && sampai && sampai >= mulai) {
      const jumlah = sampai - mulai + 1;
      tercapaiInput.value = jumlah;
      const target = Number(targetInput.value);
      statusInput.value = jumlah >= target ? 'Tercapai' : 'Belum tercapai';
    } else {
      tercapaiInput.value = '';
      statusInput.value = '';
    }
  }

  kelasKosongCheckbox.addEventListener('change', () => {
    const kosong = kelasKosongCheckbox.checked;

    const fieldList = [
      materiSelect, mulaiHal, mulaiAyat,
      sampaiHal, sampaiAyat, targetInput,
      tercapaiInput, statusInput,
      jamMulai, jamSelesai
    ];

    fieldList.forEach(f => {
      f.value = '';
      f.disabled = kosong;
    });
  });

  tanggalInput.addEventListener('change', () => {
    const dt = new Date(tanggalInput.value);
    const hariList = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    hariInput.value = !isNaN(dt) ? hariList[dt.getDay()] : '';
    updateGuru();
    updateMateri();
  });

  kelasSelect.addEventListener('change', () => {
    updateGuru();
    updateMateri();
  });

  sesiSelect.addEventListener('change', () => {
    updateGuru();
    updateMateri();
  });

  materiSelect.addEventListener('change', () => {
    const opt = materiSelect.selectedOptions[0];
    targetInput.value = opt?.dataset.target || '';
  });

  mulaiHal.addEventListener('input', computeProgress);
  sampaiHal.addEventListener('input', computeProgress);

  form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const kelasKosong = kelasKosongCheckbox.checked;

  // Validasi dasar
  if (!tanggalInput.value || !hariInput.value || !kelasSelect.value || !sesiSelect.value) {
    alert('Mohon lengkapi data dasar (tanggal, hari, kelas, sesi).');
    return;
  }

  if (!kelasKosong && !guruSelect.value) {
    alert('Mohon pilih guru untuk sesi ini.');
    return;
  }

  if (!kelasKosong) {
    if (!materiSelect.value || !jamMulai.value || !jamSelesai.value || !mulaiHal.value || !sampaiHal.value) {
      alert('Mohon lengkapi semua input materi & capaian.');
      return;
    }
  }

  const data = {
    tanggal: tanggalInput.value,
    hari: hariInput.value,
    kelas: kelasSelect.value,
    sesi: sesiSelect.value,
    guru: guruSelect.value || '(Tidak Ada Guru)',
    materi_id: kelasKosong ? null : materiSelect.value,
    materi_nama: kelasKosong ? '(Kelas Kosong)' : materiSelect.selectedOptions[0].textContent,
    mulai_hal: kelasKosong ? null : mulaiHal.value,
    mulai_ayat: kelasKosong ? null : (mulaiAyat.value || '-'),
    sampai_hal: kelasKosong ? null : sampaiHal.value,
    sampai_ayat: kelasKosong ? null : (sampaiAyat.value || '-'),
    target: kelasKosong ? 0 : Number(targetInput.value),
    tercapai: kelasKosong ? 0 : Number(tercapaiInput.value),
    status: kelasKosong ? 'Kelas Kosong' : statusInput.value,
    jam_mulai: kelasKosong ? null : jamMulai.value,
    jam_selesai: kelasKosong ? null : jamSelesai.value,
  };

  try {
    const res = await fetch(`${baseUrl}/jurnal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!res.ok) {
      const resJson = await res.json();
      throw new Error(resJson.message || 'Gagal simpan jurnal');
    }

    alert('Jurnal berhasil disimpan!');
    form.reset();
  } catch (err) {
    console.error('Submit gagal:', err);
    alert(`Gagal simpan jurnal: ${err.message}`);
  }
});

init();
});
