document.addEventListener('DOMContentLoaded', () => {
  const isInputPage = !!document.getElementById('formRaport');
  const isViewPage = !!document.getElementById('filterNama');

  if (isInputPage) initInputPage();
  else if (isViewPage) initViewPage();
  else console.error('Halaman raport tidak dikenali');
});

let dataSantri = [];
let dataMateri = [];
let dataRaport = [];

// Format tanggal ke YYYY-MM-DD
function formatToDDMMYYYY(isoDateStr) {
  const date = new Date(isoDateStr);
  if (isNaN(date)) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

function parseHalamanToArray(str) {
  const result = [];
  if (!str) return result;
  str.split(',').forEach(p => {
    const [a, b] = p.split('-').map(x => parseInt(x.trim()));
    if (!isNaN(a)) {
      if (isNaN(b)) result.push(a);
      else for (let i = a; i <= b; i++) result.push(i);
    }
  });
  return result;
}

// Ambil data dari server
async function fetchAllData() {
  [dataSantri, dataMateri, dataRaport] = await Promise.all([
    fetch('/api/santri').then(r => r.json()),
    fetch('/api/materi').then(r => r.json()),
    fetch('/api/raport').then(r => r.json())
  ]);
}

// === Halaman Input ===
async function initInputPage() {
  await fetchAllData();

  const namaSantri = document.getElementById('namaSantri');
  const kelasSantri = document.getElementById('kelasSantri');
  const materiKelas = document.getElementById('materiKelas');
  const tanggalMasuk = document.getElementById('tanggalMasuk');
  const halamanDicapai = document.getElementById('halamanDicapai');
  const persenCapaian = document.getElementById('persenCapaian');
  const tanggalLulus = document.getElementById('tanggalLulus');
  const form = document.getElementById('formRaport');

  let halamanCheckboxContainer = document.getElementById('halamanCheckboxContainer');
  if (!halamanCheckboxContainer) {
    halamanCheckboxContainer = document.createElement('div');
    halamanCheckboxContainer.id = 'halamanCheckboxContainer';
    halamanCheckboxContainer.style.margin = '8px 0 12px 0';
    halamanDicapai.parentNode.insertBefore(halamanCheckboxContainer, persenCapaian);
  }

  function parseNomorHalamanRange(nomorHalamanStr) {
    if (!nomorHalamanStr) return { start: 1, end: 1 };
    const parts = nomorHalamanStr.split('-').map(x => parseInt(x.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return { start: parts[0], end: parts[1] };
    }
    return { start: 1, end: 1 };
  }

  function generateHalamanCheckboxRange(start, end, selected = []) {
    halamanCheckboxContainer.innerHTML = '';
    for (let i = start; i <= end; i++) {
      const label = document.createElement('label');
      label.style.marginRight = '8px';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = i;
      if (selected.includes(i)) cb.checked = true;
      cb.addEventListener('change', updateHalamanInputFromCheckbox);
      label.appendChild(cb);
      label.append(` ${i} `);
      halamanCheckboxContainer.appendChild(label);
    }
  }

  function hitungPersen(str, start, end) {
    if (!str) return NaN;
    const arr = parseHalamanToArray(str);
    const valid = arr.filter(x => x >= start && x <= end);
    const total = end - start + 1;
    return total > 0 ? Math.round((valid.length / total) * 100) : NaN;
  }

  function updateHalamanInputFromCheckbox() {
    const selected = [...halamanCheckboxContainer.querySelectorAll('input:checked')]
      .map(cb => parseInt(cb.value))
      .sort((a, b) => a - b);
    const ranges = [];
    let start = null, prev = null;
    selected.forEach(x => {
      if (start === null) { start = x; prev = x; }
      else if (x === prev + 1) prev = x;
      else { ranges.push(start === prev ? `${start}` : `${start}-${prev}`); start = x; prev = x; }
    });
    if (start !== null) ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
    halamanDicapai.value = ranges.join(',');
    updatePersen();
  }

  function updateCheckboxFromHalamanInput() {
    const arr = parseHalamanToArray(halamanDicapai.value);
    halamanCheckboxContainer.querySelectorAll('input').forEach(cb => {
      cb.checked = arr.includes(parseInt(cb.value));
    });
    updatePersen();
  }

  function updateMateriOptions(kelas) {
    materiKelas.innerHTML = `<option value="">–Pilih Materi–</option>`;
    dataMateri.filter(m => m.kelas === kelas).forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.materi;
      opt.textContent = `${m.materi} (${m.nomor_halaman || '-'})`;
      materiKelas.appendChild(opt);
    });
  }

  function updatePersen() {
    const m = dataMateri.find(m => m.kelas === kelasSantri.value && m.materi === materiKelas.value);
    if (!m) return persenCapaian.value = '';
    const { start, end } = parseNomorHalamanRange(m.nomor_halaman);
    const pct = hitungPersen(halamanDicapai.value, start, end);
    persenCapaian.value = isNaN(pct) ? 'Format salah' : (pct >= 100 ? 'Khatam' : `${pct}%`);
  }

  kelasSantri.addEventListener('change', () => {
    namaSantri.innerHTML = `<option value="">–Pilih Nama–</option>`;
    const filteredSantri = dataSantri.filter(s => s.kelas_utama === kelasSantri.value);
    filteredSantri.forEach(s => {
      namaSantri.append(new Option(s.nama, s.id));
    });
    updateMateriOptions(kelasSantri.value);
    halamanCheckboxContainer.innerHTML = '';
    halamanDicapai.value = '';
    persenCapaian.value = '';
  });

  namaSantri.addEventListener('change', () => {
    tanggalMasuk.readOnly = false;
    tanggalMasuk.value = '';
    halamanCheckboxContainer.innerHTML = '';
    halamanDicapai.value = '';
    persenCapaian.value = '';
    tanggalLulus.value = '';

    const selected = dataSantri.find(s => s.id == namaSantri.value);
    const existing = dataRaport.find(r => r.santri_id === selected?.id && r.kelas === kelasSantri.value);
    if (existing?.masuk_tanggal) {
      tanggalMasuk.value = formatToInputDate(existing.masuk_tanggal);
      tanggalMasuk.readOnly = true;
    }
  });

  materiKelas.addEventListener('change', () => {
    tanggalLulus.value = '';
    halamanCheckboxContainer.innerHTML = '';
    persenCapaian.value = '';

    const m = dataMateri.find(m => m.kelas === kelasSantri.value && m.materi === materiKelas.value);
    if (!m) return;
    const { start, end } = parseNomorHalamanRange(m.nomor_halaman);
    generateHalamanCheckboxRange(start, end);

    const rap = dataRaport.find(r =>
      r.santri_id === parseInt(namaSantri.value) &&
      r.kelas === kelasSantri.value &&
      r.materi === m.materi
    );
    if (rap) {
      halamanDicapai.value = rap.halaman;
      generateHalamanCheckboxRange(start, end, parseHalamanToArray(rap.halaman));
      updatePersen();
      if (rap.lulus_tanggal) tanggalLulus.value = formatToInputDate(rap.lulus_tanggal);
    }
  });

  halamanDicapai.addEventListener('input', updateCheckboxFromHalamanInput);

  const kelasUnik = [...new Set(dataSantri.map(s => s.kelas_utama).filter(Boolean))].sort();
  kelasSantri.innerHTML = `<option value="">–Pilih Kelas–</option>`;
  kelasUnik.forEach(k => kelasSantri.append(new Option(k, k)));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!namaSantri.value || !materiKelas.value || !tanggalMasuk.value || !halamanDicapai.value) {
      return alert('Mohon lengkapi semua field wajib.');
    }
    const m = dataMateri.find(m => m.kelas === kelasSantri.value && m.materi === materiKelas.value);
    const { start, end } = parseNomorHalamanRange(m.nomor_halaman);
    const pct = hitungPersen(halamanDicapai.value.trim(), start, end);

    const payload = {
      santri_id: parseInt(namaSantri.value),
      kelas: kelasSantri.value,
      materi: materiKelas.value,
      masuk_tanggal: tanggalMasuk.value,
      halaman: halamanDicapai.value.trim(),
      persen: Math.min(100, pct),
      lulus_tanggal: tanggalLulus.value || null
    };

    const res = await fetch('/api/raport', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      alert('✅ Raport berhasil disimpan.');
      form.reset();
      persenCapaian.value = '';
      tanggalMasuk.readOnly = false;
      halamanCheckboxContainer.innerHTML = '';
      await fetchAllData();
    } else {
      alert('❌ Gagal menyimpan raport.');
    }
  });

  document.getElementById('btn-kembali')?.addEventListener('click', () => {
    window.location.href = 'raport.html';
  });
}

// === Halaman View ===
async function initViewPage() {
  await fetchAllData();

  const filterKelasUtama = document.getElementById('filterKelasUtama');
  const filterNama = document.getElementById('filterNama');
  const filterKelas = document.getElementById('filterKelas');
  const hasil = document.getElementById('hasil');
  const tanggalMasukField = document.getElementById('tanggalMasuk');
  const tanggalLulusField = document.getElementById('tanggalLulus');

  // Inisialisasi filter Kelas Utama
  filterKelasUtama.innerHTML = `<option value=""> Pilih Kelas </option>`;
  [...new Set(dataSantri.map(s => s.kelas_utama).filter(Boolean))].forEach(k => {
    filterKelasUtama.append(new Option(k, k));
  });

  function resetView() {
    filterNama.innerHTML = `<option value=""> Pilih Nama </option>`;
    filterKelas.innerHTML = `<option value=""> Pilih Kelas </option>`;
    filterKelas.disabled = true;
    tanggalMasukField.value = '';
    tanggalLulusField.value = '';
    hasil.innerHTML = '';
  }

  filterKelasUtama.addEventListener('change', () => {
    resetView();
    const fil = filterKelasUtama.value;
    const list = fil ? dataSantri.filter(s => s.kelas_utama === fil) : dataSantri;
    filterNama.innerHTML = `<option value=""> Pilih Nama </option>`;
    list.forEach(s => filterNama.append(new Option(s.nama, s.id)));
  });

  filterNama.addEventListener('change', () => {
    filterKelas.innerHTML = `<option value=""> Pilih Kelas </option>`;
    filterKelas.disabled = true;
    tanggalMasukField.value = '';
    tanggalLulusField.value = '';
    hasil.innerHTML = '';
    if (!filterNama.value) return;

    const kelasSet = new Set(dataRaport
      .filter(r => r.santri_id == filterNama.value)
      .map(r => r.kelas)
    );
    if (kelasSet.size > 0) {
      filterKelas.disabled = false;
      kelasSet.forEach(k => filterKelas.append(new Option(k, k)));
    }
  });

  filterKelas.addEventListener('change', () => {
    hasil.innerHTML = '';
    tanggalMasukField.value = '';
    tanggalLulusField.value = '';

    const idSan = parseInt(filterNama.value);
    const kelasVal = filterKelas.value;
    if (!idSan || !kelasVal) return;

    const rapList = dataRaport.filter(r => r.santri_id === idSan && r.kelas === kelasVal);
    const masukFound = rapList.find(r => r.masuk_tanggal);
    const lulusFound = rapList.find(r => r.lulus_tanggal);
    tanggalMasukField.value = masukFound?.masuk_tanggal ? formatToDDMMYYYY(masukFound.masuk_tanggal): '';
    tanggalLulusField.value = lulusFound?.lulus_tanggal ? formatToDDMMYYYY(lulusFound.lulus_tanggal): '';

    const matForClass = dataMateri.filter(m => m.kelas === kelasVal);
    if (matForClass.length === 0) {
      hasil.textContent = 'Belum ada materi untuk kelas ini.';
      return;
    }

    const table = document.createElement('table');
    table.border = '1';
    table.cellPadding = '6';
    table.style.borderCollapse = 'collapse';
    table.innerHTML = `
      <thead>
        <tr><th>Materi</th><th>Halaman</th><th>Persen</th></tr>
      </thead>
    `;
    const tbody = document.createElement('tbody');

    let totalHal = 0, totalTercapai = 0;

    matForClass.forEach(m => {
      const nr = m.nomor_halaman || '';
      const [start, end] = nr.split('-').map(n => parseInt(n)) ?? [0, 0];
      const total = (!isNaN(start) && !isNaN(end)) ? (end - start + 1) : 0;
      totalHal += total;

      const rap = rapList.find(r => r.materi === m.materi);
      let halaman = '', persen = '';
      if (rap) {
        halaman = rap.halaman || '';
        const arr = parseHalamanToArray(halaman);
        const uniq = new Set(arr.filter(x => x >= start && x <= end));
        totalTercapai += uniq.size;
        persen = rap.persen >= 100 ? 'Khatam' : (rap.persen + '%');
      }

      const tr = document.createElement('tr');
      tr.append(
        Object.assign(document.createElement('td'), { textContent: `${m.materi} ${nr ? `(${nr})` : ''}` }),
        Object.assign(document.createElement('td'), { textContent: halaman }),
        Object.assign(document.createElement('td'), { textContent: persen })
      );
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    hasil.appendChild(table);

    const percentTotal = totalHal ? Math.round((totalTercapai / totalHal) * 100) : 0;
    const div = document.createElement('div');
    div.style.marginTop = '12px';
    div.innerHTML = `<strong>Tercapai: </strong>${percentTotal}%`;
    hasil.appendChild(div);
  });
}
