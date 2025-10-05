const express = require('express');
const router = express.Router();
const db = require('../db');

// Helper: ubah keterangan ke angka
function keteranganToInt(ket) {
  switch(ket) {
    case 'hadir': return 1;
    case 'izin': return 2;
    case 'alpa': return 3;
    default: return 0;
  }
}

router.post('/', async (req, res) => {
  const { kelompokId, tanggal, kegiatan, absen } = req.body;

  if (!kelompokId || !tanggal || !kegiatan || !Array.isArray(absen)) {
    return res.status(400).json({ error: 'Data tidak lengkap' });
  }

  // Struktur tabel absensi yang diusulkan:
  // id | kelompok_id | nama_santri | tanggal | kegiatan | keterangan (int)

  const sqlInsert = `
    INSERT INTO absen_kelompok (kelompok_id, nama_santri, tanggal, kegiatan, keterangan)
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      keterangan = VALUES(keterangan)
  `;

  try {
    const conn = await db.getConnection();
    await conn.beginTransaction();

    for (const item of absen) {
      const keteranganInt = keteranganToInt(item.keterangan);
      await conn.query(sqlInsert, [
        kelompokId,
        item.nama,
        tanggal,
        kegiatan,
        keteranganInt
      ]);
    }

    await conn.commit();
    conn.release();

    res.json({ message: 'Absensi berhasil disimpan' });
  } catch (err) {
    console.error('Error simpan absen:', err);
    res.status(500).json({ error: 'Gagal menyimpan absen' });
  }
});

// GET /api/absen/:kelompokId?tanggal=YYYY-MM-DD&kegiatan=nasehat|bacaan
router.get('/:kelompokId', async (req, res) => {
  const { tanggal, kegiatan, keterangan } = req.query;
  const { kelompokId } = req.params;

  if (!tanggal || !kegiatan || !kelompokId) {
    return res.status(400).json({ error: 'Parameter kurang lengkap' });
  }

  try {
    let sql = `
      SELECT nama_santri, kelompok_id, kegiatan, keterangan 
      FROM absen_kelompok
      WHERE kelompok_id = ? AND tanggal = ? AND kegiatan = ?
    `;
    const params = [kelompokId, tanggal, kegiatan];

    if (keterangan) {
      sql += ' AND keterangan = ?';
      params.push(keteranganToInt(keterangan)); // kalau keterangan dari client berupa string seperti 'hadir'
    }

    const [results] = await db.query(sql, params);

    res.json(results);
  } catch (err) {
    console.error('Error ambil absen:', err);
    res.status(500).json({ error: 'Gagal ambil data absen' });
  }
});


module.exports = router;
