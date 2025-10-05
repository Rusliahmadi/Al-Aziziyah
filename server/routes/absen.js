const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/absen/rekap?dari=YYYY-MM-DD&sampai=YYYY-MM-DD
// GET /api/absen/rekap?dari=YYYY-MM-DD&sampai=YYYY-MM-DD&kelas=KelasX&sesi=Pagi
router.get('/rekap', async (req, res) => {
  try {
    const { dari, sampai, kelas, sesi } = req.query;

    if (!dari || !sampai) {
      return res.status(400).json({ error: 'Parameter tanggal tidak lengkap.' });
    }

    // Base SQL dan parameter array
    let sql = `SELECT nama, kelas, status, sesi, keterangan FROM absen WHERE tanggal BETWEEN ? AND ?`;
    const params = [dari, sampai];

    // Tambahkan filter kelas jika ada
    if (kelas) {
      sql += ` AND kelas = ?`;
      params.push(kelas);
    }

    // Tambahkan filter sesi jika ada
    if (sesi) {
      sql += ` AND sesi = ?`;
      params.push(sesi);
    }

    const [results] = await db.query(sql, params);
    res.json(results);
  } catch (err) {
    console.error('Gagal mengambil data absen:', err);
    res.status(500).json({ error: 'Gagal mengambil data absen' });
  }
});

// GET /api/absen/rekap-persen
router.get('/rekap-persen', async (req, res) => {
  try {
    const sql = `
      SELECT kelas,
        ROUND(
          SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) / COUNT(*) * 100,
          2
        ) AS persentase
      FROM absen
      GROUP BY kelas
      ORDER BY kelas
    `;

    const [results] = await db.query(sql);
    res.json(results);
  } catch (err) {
    console.error('Gagal mengambil data rekap persen absen:', err);
    res.status(500).json({ error: 'Gagal mengambil data rekap persen absen' });
  }
});

// GET semua absen
router.get('/', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM absen');
    res.json(results);
  } catch (err) {
    console.error('Gagal ambil data absen:', err);
    res.status(500).json({ error: 'Gagal ambil data absen' });
  }
});

// POST simpan data absen
router.post('/', async (req, res) => {
  try {
    const data = req.body;

    if (!Array.isArray(data)) {
      return res.status(400).json({ error: 'Data harus berupa array' });
    }

    const sql = `
      INSERT INTO absen (nama, alias, kelas, tanggal, sesi, status, keterangan)
      VALUES ?
    `;

    const values = data.map(item => [
      item.nama,
      item.alias,
      item.kelas,
      item.tanggal,
      item.sesi,
      item.status,
      item.keterangan
    ]);

    const [result] = await db.query(sql, [values]);

    res.json({ message: 'Data absen berhasil disimpan', affectedRows: result.affectedRows });
  } catch (err) {
    console.error('Error saat menyimpan absen:', err.sqlMessage || err);
    res.status(500).json({ error: 'Gagal menyimpan data absen' });
  }
});

// GET absen berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const sql = 'SELECT * FROM absen WHERE id = ?';

    const [result] = await db.query(sql, [id]);
    res.json(result);
  } catch (err) {
    console.error('Gagal mengambil absen berdasarkan ID:', err);
    res.status(500).json({ error: 'Gagal mengambil absen berdasarkan ID' });
  }
});

module.exports = router;
