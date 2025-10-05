document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-jadwal');
  const table = document.getElementById('table-jadwal');
  const tbody = table?.querySelector('tbody');
  const theadRow = table?.querySelector('thead tr');
  const guruSelect = document.getElementById('guru-select');
  const kelasSelect = document.getElementById('kelas-select');
  const API_URL = '/api/jadwal';

  const hariList = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const sesiOrder = ['Pagi', 'Siang', "Malam", "Ba'da Subuh"];

  async function fetchJSON(url) {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error(`Gagal fetch ${url}`);
    return res.json();
  }

  async function loadGuruList() {
    try {
      const data = await fetchJSON('/api/guru');
      guruSelect.innerHTML = '<option value="">-- Pilih Guru --</option>';
      data.forEach(guru => {
        const opt = document.createElement('option');
        opt.value = guru.nama;
        opt.textContent = guru.nama;
        guruSelect.appendChild(opt);
      });
    } catch (err) {
      console.error(err);
      alert('Gagal memuat data guru.');
    }
  }

  async function loadKelasList() {
    try {
      const data = await fetchJSON('/api/kelas');
      kelasSelect.innerHTML = '<option value="">-- Pilih Kelas --</option>';
      data.forEach(kelas => {
        const opt = document.createElement('option');
        opt.value = kelas.nama;
        opt.textContent = kelas.nama;
        kelasSelect.appendChild(opt);
      });
    } catch (err) {
      console.error(err);
      alert('Gagal memuat data kelas.');
    }
  }

  async function saveJadwal(data) {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Gagal menyimpan jadwal');
      }

      alert('Jadwal berhasil disimpan!');
      form.reset();
      loadJadwal();
    } catch (err) {
      alert(err.message);
      console.error(err);
    }
  }

  async function deleteJadwal(entry) {
    if (!entry?.id) {
      alert('ID jadwal tidak ditemukan');
      return;
    }

    if (!confirm(`Hapus jadwal ${entry.guru} di ${entry.hari}, ${entry.sesi} (${entry.kelas})?`)) return;

    try {
      const res = await fetch(`${API_URL}/${entry.id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Gagal menghapus jadwal');
      loadJadwal();
    } catch (err) {
      alert(err.message);
      console.error(err);
    }
  }

  async function loadJadwal() {
    if (!theadRow || !tbody) return;

    try {
      const data = await fetchJSON(API_URL);
      if (!Array.isArray(data)) throw new Error('Data jadwal tidak valid');

      // Map sesi ke kelas
      const sesiMap = new Map();
      data.forEach(d => {
        if (!d.sesi || !d.kelas) return;
        if (!sesiMap.has(d.sesi)) sesiMap.set(d.sesi, new Set());
        sesiMap.get(d.sesi).add(d.kelas);
      });

      // Gabungkan sesi Malam + Ba'da Subuh secara visual
      const visualSesiList = ['Pagi', 'Siang', 'Malam & Ba\'da Subuh'];
      const visualSesiKelasMap = {
        'Pagi': Array.from(sesiMap.get('Pagi') || []).sort(),
        'Siang': Array.from(sesiMap.get('Siang') || []).sort(),
        'Malam & Ba\'da Subuh': Array.from(new Set([
          ...(sesiMap.get('Malam') || []),
          ...(sesiMap.get("Ba'da Subuh") || [])
        ])).sort()
      };

      // THEAD
      theadRow.innerHTML = `<th rowspan="2">Hari</th>`;
      visualSesiList.forEach(sesi => {
        theadRow.innerHTML += `<th colspan="${visualSesiKelasMap[sesi].length}">${sesi}</th>`;
      });

      const kelasRow = document.createElement('tr');
      visualSesiList.forEach(sesi => {
        visualSesiKelasMap[sesi].forEach(kelas => {
          kelasRow.innerHTML += `<th>${kelas}</th>`;
        });
      });
      theadRow.parentElement.appendChild(kelasRow);

      // TBODY
      tbody.innerHTML = '';
      hariList.forEach(hari => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${hari}</td>`;

        visualSesiList.forEach(visualSesi => {
          visualSesiKelasMap[visualSesi].forEach(kelas => {
            let entries = [];

            if (visualSesi === 'Malam & Ba\'da Subuh') {
              const malam = data.find(d => d.hari === hari && d.sesi === 'Malam' && d.kelas === kelas);
              const subuh = data.find(d => d.hari === hari && d.sesi === "Ba'da Subuh" && d.kelas === kelas);
              if (malam) entries.push(malam);
              if (subuh) entries.push(subuh);
            } else {
              const entry = data.find(d => d.hari === hari && d.sesi === visualSesi && d.kelas === kelas);
              if (entry) entries.push(entry);
            }

            const cell = document.createElement('td');

            if (entries.length === 2 && entries[0].guru === entries[1].guru) {
              // Guru sama → tampilkan satu nama
              const entry = entries[0];
              const span = document.createElement('span');
              span.textContent = entry.guru;
              span.className = 'jadwal-guru';
              span.title = `Klik untuk hapus sesi Malam & Ba'da Subuh`;
              span.addEventListener('click', () => {
                deleteJadwal(entries[0]);
                deleteJadwal(entries[1]);
              });
              cell.appendChild(span);
            } else {
              // Guru beda atau hanya satu sesi yang ada
              entries.forEach(entry => {
                if (entry && entry.guru) {
                  const span = document.createElement('span');
                  span.textContent = entry.guru; // 👈 Tidak pakai (sesi)
                  span.className = 'jadwal-guru';
                  span.title = `Klik untuk hapus sesi ${entry.sesi}`;
                  span.addEventListener('click', () => deleteJadwal(entry));
                  cell.appendChild(span);
                  cell.appendChild(document.createElement('br'));
                }
              });
            }

            row.appendChild(cell);
          });
        });

        tbody.appendChild(row);
      });
    } catch (err) {
      alert('Gagal memuat jadwal');
      console.error(err);
    }
  }

  // INIT
  if (form) {
    loadGuruList();
    loadKelasList();

    form.addEventListener('submit', e => {
    e.preventDefault();

    const hari = form.hari.value;
    const sesi = form.sesi.value;
    const kelas = form.kelas.value;
    const guru = form.guru.value;

    if (!hari || !sesi || !kelas || !guru) {
      alert('Semua field harus diisi!');
      return;
    }

    if (sesi === "Malam & Ba'da Subuh") {
      // Simpan dua sesi terpisah
      saveJadwal({ hari, sesi: 'Malam', kelas, guru });
      saveJadwal({ hari, sesi: "Ba'da Subuh", kelas, guru });
    } else {
      saveJadwal({ hari, sesi, kelas, guru });
    }
  });

  }

  if (table) {
    loadJadwal();
  }
});
