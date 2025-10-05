const express = require('express');
const router = express.Router();
const db = require('../db');

// Ambil semua santri
router.get('/', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM santri');
    res.json(results);
  } catch (err) {
    console.error('Gagal ambil data santri:', err);
    res.status(500).json({ error: 'Gagal ambil data santri' });
  }
});

// Ambil santri nonaktif
router.get('/nonaktif', async (req, res) => {
  try {
    const [results] = await db.query("SELECT * FROM santri WHERE LOWER(status) = 'nonaktif'");
    res.json(results);
  } catch (err) {
    console.error('Gagal ambil data santri nonaktif:', err);
    res.status(500).json({ error: 'Gagal ambil data santri nonaktif' });
  }
});

// Ambil santri berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const [results] = await db.query('SELECT * FROM santri WHERE id = ?', [id]);
    if (results.length === 0) {
      return res.status(404).json({ error: 'Santri tidak ditemukan' });
    }
    res.json(results[0]);
  } catch (err) {
    console.error('Gagal ambil data santri:', err);
    res.status(500).json({ error: 'Gagal ambil data santri' });
  }
});

// Tambah santri baru
router.post('/', async (req, res) => {
  try {
    const {
      nama, alias, jk, tgl_lahir, wali,
      alamat, tgl_masuk, kelas_utama,
      kelas_extra, kelompok, status
    } = req.body;

    const sql = `
      INSERT INTO santri 
      (nama, alias, jk, tgl_lahir, wali, alamat, tgl_masuk, kelas_utama, kelas_extra, kelompok, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      nama, alias, jk, tgl_lahir, wali, alamat,
      tgl_masuk, kelas_utama, kelas_extra, kelompok, status || 'aktif'
    ];

    const [result] = await db.query(sql, values);
    res.json({ message: 'Santri berhasil ditambahkan', id: result.insertId });
  } catch (err) {
    console.error('Gagal menambahkan santri:', err.sqlMessage || err);
    res.status(500).json({ error: 'Gagal menambahkan santri', details: err.sqlMessage || err });
  }
});

// Update (kelola) santri
router.put('/kelola/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { kelas_utama, kelas_extra, kelompok, status } = req.body;

    const sql = `
      UPDATE santri SET
        kelas_utama = ?, 
        kelas_extra = ?, 
        kelompok = ?, 
        status = ?
      WHERE id = ?
    `;

    const values = [
      kelas_utama || null,
      kelas_extra || null,
      kelompok || null,
      status || 'aktif',
      id
    ];

    const [result] = await db.query(sql, values);
    res.json({ message: 'Kelola santri berhasil diperbarui' });
  } catch (err) {
    console.error('Gagal update santri:', err.sqlMessage || err);
    res.status(500).json({ error: 'Gagal update kelola santri', details: err.sqlMessage || err });
  }
});

module.exports = router;
