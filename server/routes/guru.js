const express = require('express');
const router = express.Router();
const db = require('../db'); // Pool dari mysql2/promise

// GET semua guru yang memiliki dapukan 'guru' atau 'guru bujang'
router.get('/', async (req, res) => {
  try {
    const [results] = await db.query(
      `SELECT * FROM guru WHERE LOWER(dapukan) IN (?, ?)`,
      ['guru', 'guru bujang']
    );
    res.json(results);
  } catch (err) {
    console.error('Gagal ambil data guru:', err);
    res.status(500).json({ error: 'Gagal ambil data guru' });
  }
});


// GET guru berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [results] = await db.query('SELECT * FROM guru WHERE id = ?', [id]);

    if (results.length === 0) {
      return res.status(404).json({ error: 'Guru tidak ditemukan' });
    }

    res.json(results[0]);
  } catch (err) {
    console.error('Gagal ambil data guru:', err);
    res.status(500).json({ error: 'Gagal ambil data guru' });
  }
});

// POST tambah guru baru
router.post('/', async (req, res) => {
  try {
    const {
      nama, alamat, no_hp, dapukan,
      mulai_bertugas, wali_kelas, wali_kelompok
    } = req.body;

    const sql = `
      INSERT INTO guru (nama, alamat, no_hp, dapukan, mulai_bertugas, wali_kelas, wali_kelompok)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      nama, alamat, no_hp, dapukan,
      mulai_bertugas, wali_kelas || '', wali_kelompok || ''
    ];

    const [result] = await db.query(sql, values);

    res.status(201).json({ message: 'Guru berhasil ditambahkan', id: result.insertId });
  } catch (err) {
    console.error('Gagal tambah guru:', err);
    res.status(500).json({ error: 'Gagal tambah guru', details: err.message });
  }
});

// PUT update guru berdasarkan ID
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nama, alamat, no_hp, dapukan,
      mulai_bertugas, wali_kelas, wali_kelompok
    } = req.body;

    const sql = `
      UPDATE guru SET
        nama = ?, alamat = ?, no_hp = ?, dapukan = ?,
        mulai_bertugas = ?, wali_kelas = ?, wali_kelompok = ?
      WHERE id = ?
    `;

    const values = [
      nama, alamat, no_hp, dapukan,
      mulai_bertugas, wali_kelas || '', wali_kelompok || '', id
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Guru tidak ditemukan' });
    }

    res.json({ message: 'Guru berhasil diperbarui' });
  } catch (err) {
    console.error('Gagal update guru:', err);
    res.status(500).json({ error: 'Gagal update guru', details: err.message });
  }
});

// DELETE guru berdasarkan ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query('DELETE FROM guru WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Guru tidak ditemukan' });
    }

    res.json({ message: 'Guru berhasil dihapus' });
  } catch (err) {
    console.error('Gagal hapus guru:', err);
    res.status(500).json({ error: 'Gagal hapus guru', details: err.message });
  }
});

module.exports = router;
