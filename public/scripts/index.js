document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('kelas-container');
  const jadwalContainer = document.getElementById('jadwal-container');
  const API_JADWAL = '/api/jadwal';
  const HARI_LIST = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  // === Tampilkan Kartu Jumlah Santri per Kelas ===
  if (container) {
    fetch('/api/santri')
      .then(res => res.json())
      .then(dataSantri => {
        const kelasMap = new Map();

        dataSantri.forEach(santri => {
          const kelasList = [];
          if (santri.kelas_utama) kelasList.push(santri.kelas_utama);
          if (santri.kelas_extra) kelasList.push(santri.kelas_extra);

          kelasList.forEach(kelas => {
            if (!kelasMap.has(kelas)) {
              kelasMap.set(kelas, { total: 0, laki: 0, perempuan: 0 });
            }
            const info = kelasMap.get(kelas);
            info.total++;
            if (santri.jk === 'L') info.laki++;
            else if (santri.jk === 'P') info.perempuan++;
          });
        });

        container.innerHTML = '';
        [...kelasMap.entries()]
          .sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true, sensitivity: 'base' }))
          .forEach(([kelas, info]) => {
            const card = document.createElement('div');
            card.className = 'kelas-card';
            card.innerHTML = `
              <h3>${kelas}</h3>
              <p>Total: ${info.total} santri</p>
              <p>Laki-laki: ${info.laki}</p>
              <p>Perempuan: ${info.perempuan}</p>
            `;
            container.appendChild(card);
          });
      })
      .catch(err => {
        console.error(err);
        container.innerHTML = `<p>Gagal memuat data santri.</p>`;
      });
  }

  // === Tampilkan Rekap Absensi Chart ===
  fetch('/api/absen/rekap-persen')
    .then(res => res.json())
    .then(data => {
      const labels = [];
      const chartData = [];
      const backgroundColors = [];
      const borderColors = [];

      const colorPalette = [
        'rgba(255, 99, 132, 0.6)', 'rgba(54, 162, 235, 0.6)',
        'rgba(255, 206, 86, 0.6)', 'rgba(75, 192, 192, 0.6)',
        'rgba(153, 102, 255, 0.6)', 'rgba(255, 159, 64, 0.6)',
        'rgba(199, 199, 199, 0.6)'
      ];
      const borderPalette = colorPalette.map(c => c.replace('0.6', '1'));

      data.forEach((item, index) => {
        labels.push(item.kelas);
        chartData.push(parseFloat(item.persentase));
        backgroundColors.push(colorPalette[index % colorPalette.length]);
        borderColors.push(borderPalette[index % borderPalette.length]);
      });

      const ctx = document.getElementById("rekapAbsensiChart").getContext("2d");
      new Chart(ctx, {
        type: "bar",
        data: {
          labels: labels,
          datasets: [{
            label: "Persentase Kehadiran (%)",
            data: chartData,
            backgroundColor: backgroundColors,
            borderColor: borderColors,
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true,
              max: 100,
              title: {
                display: true,
                text: "Persentase (%)"
              }
            }
          }
        }
      });
    })
    .catch(err => console.error(err));

  // === Tampilkan Jadwal Sesi Berikutnya ===
  const sesiWaktu = [
    { sesi: "Pagi", mulai: "08:00", selesai: "11:00" },
    { sesi: "Siang", mulai: "14:00", selesai: "15:30" },
    { sesi: "Malam", mulai: "20:00", selesai: "21:30" },
    { sesi: "Ba'da Subuh", mulai: "05:00", selesai: "06:30" }
  ];

  function waktuKeDate(jamStr, hariOffset = 0) {
    const [jam, menit] = jamStr.split(':');
    const d = new Date();
    d.setDate(d.getDate() + hariOffset);
    d.setHours(+jam, +menit, 0, 0);
    return d;
  }

  async function tampilkanJadwalTerdekat() {
    try {
      if (!jadwalContainer) return;

      jadwalContainer.innerHTML = '<p>Memuat jadwal...</p>';

      const res = await fetch(API_JADWAL, { credentials: 'include' });
      if (!res.ok) throw new Error('Gagal mengambil data jadwal');
      const data = await res.json();

      const now = new Date();

      // Siapkan list semua jadwal (dengan waktu absolut)
      const semuaJadwal = [];

      for (let i = 0; i < 7; i++) {
        const tanggal = new Date();
        tanggal.setDate(tanggal.getDate() + i);
        const hari = HARI_LIST[tanggal.getDay()];

        const jadwalHariIni = data
          .filter(item => item.hari?.trim().toLowerCase() === hari.toLowerCase())
          .map(item => {
            const sesiInfo = sesiWaktu.find(s => s.sesi === item.sesi);
            if (!sesiInfo) return null;

            return {
              ...item,
              mulai: waktuKeDate(sesiInfo.mulai, i),
              selesai: waktuKeDate(sesiInfo.selesai, i),
              sesiInfo,
              hari
            };
          })
          .filter(j => j && j.mulai > now);

        semuaJadwal.push(...jadwalHariIni);
      }

      if (semuaJadwal.length === 0) {
        jadwalContainer.innerHTML = `
        `;
        return;
      }

      // Cari waktu mulai terdekat
      const waktuTerdekat = semuaJadwal.reduce((terdekat, j) => {
        return j.mulai < terdekat ? j.mulai : terdekat;
      }, semuaJadwal[0].mulai);

      // Ambil semua jadwal yang dimulai pada waktu tersebut
      const jadwalTerdekat = semuaJadwal.filter(j => j.mulai.getTime() === waktuTerdekat.getTime());

      // Render
      jadwalContainer.innerHTML = '<h2></h2>';

      jadwalTerdekat.forEach(item => {
        const card = document.createElement('div');
        card.className = 'kelas-card';
        card.innerHTML = `
          <h3>${item.hari} – ${item.sesi}</h3>
          <p><strong>${item.kelas}</strong> – ${item.guru}</p>
          <p>${item.sesiInfo.mulai} - ${item.sesiInfo.selesai}</p>
        `;
        jadwalContainer.appendChild(card);
      });

      const updateTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      jadwalContainer.innerHTML += `<small></small>`;

    } catch (err) {
      console.error('Gagal mengambil jadwal:', err);
      jadwalContainer.innerHTML = '<p>Gagal memuat jadwal.</p>';
    }
  }

  tampilkanJadwalTerdekat();
  setInterval(tampilkanJadwalTerdekat, 90 * 60 * 1000); // 1,5 jam
});
