const express = require('express');
const router = express.Router();
const pool = require('../db');

// Ambil semua raport (bisa pakai filter opsional)
router.get('/', async (req, res) => {
  try {
    const { santri_id, kelas, materi } = req.query;
    let query = 'SELECT * FROM raport WHERE 1=1';
    const params = [];

    if (santri_id) {
      query += ' AND santri_id = ?';
      params.push(santri_id);
    }

    if (kelas) {
      query += ' AND kelas = ?';
      params.push(kelas);
    }

    if (materi) {
      query += ' AND materi = ?';
      params.push(materi);
    }

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('GET /api/raport error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil data raport' });
  }
});

// Ambil semua raport berdasarkan ID santri (untuk /api/raport/:id)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      'SELECT * FROM raport WHERE santri_id = ?',
      [id]
    );

    res.json(rows);
  } catch (err) {
    console.error('GET /api/raport/:id error:', err);
    res.status(500).json({ error: 'Gagal mengambil data raport' });
  }
});

// Tambah raport baru
router.post('/', async (req, res) => {
  try {
    const {
      santri_id, kelas, materi,
      masuk_tanggal, halaman, persen, lulus_tanggal
    } = req.body;

    const [result] = await pool.query(`
      INSERT INTO raport
      (santri_id, kelas, materi, masuk_tanggal, halaman, persen, lulus_tanggal)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      santri_id,
      kelas,
      materi,
      masuk_tanggal,
      halaman,
      persen,
      lulus_tanggal || null
    ]);

    res.status(201).json({ success: true, id: result.insertId });
  } catch (err) {
    console.error('POST /api/raport error:', err);
    res.status(500).json({ error: 'Gagal menyimpan raport' });
  }
});

// Update raport berdasarkan ID
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      santri_id, kelas, materi,
      masuk_tanggal, halaman, persen, lulus_tanggal
    } = req.body;

    const [result] = await pool.query(`
      UPDATE raport SET
      santri_id = ?, kelas = ?, materi = ?, masuk_tanggal = ?,
      halaman = ?, persen = ?, lulus_tanggal = ?
      WHERE id = ?
    `, [
      santri_id,
      kelas,
      materi,
      masuk_tanggal,
      halaman,
      persen,
      lulus_tanggal || null,
      id
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Data tidak ditemukan' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('PUT /api/raport/:id error:', err);
    res.status(500).json({ error: 'Gagal memperbarui raport' });
  }
});

// Hapus raport berdasarkan ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query('DELETE FROM raport WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Data tidak ditemukan' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/raport/:id error:', err);
    res.status(500).json({ error: 'Gagal menghapus raport' });
  }
});

module.exports = router;
