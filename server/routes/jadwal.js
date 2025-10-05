// router jadwal.js

const express = require('express');
const router = express.Router();
const db = require('../db'); // mysql2 pool

// GET jadwal by kelas, hari, sesi
router.get('/filter', async (req, res) => {
  const { kelas, hari, sesi } = req.query;

  if (!kelas || !hari || !sesi) {
    return res.status(400).json({ message: 'kelas, hari, dan sesi diperlukan' });
  }

  try {
    const [rows] = await db.query(
      `SELECT * FROM jadwal_kbm WHERE kelas = ? AND hari = ? AND sesi = ?`,
      [kelas, hari, sesi]
    );
    res.json(rows);
  } catch (err) {
    console.error('Gagal filter jadwal:', err);
    res.status(500).json({ message: 'Gagal mengambil jadwal' });
  }
});

// GET semua jadwal
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM jadwal_kbm ORDER BY hari, FIELD(sesi, "Pagi", "Siang", "Malam", "Ba\'da Subuh")');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data jadwal' });
  }
});

// POST tambah jadwal baru
router.post('/', async (req, res) => {
  const { hari, sesi, kelas, guru } = req.body;
  if (!hari || !sesi || !kelas || !guru) return res.status(400).json({ message: 'Data tidak lengkap' });

  try {
    const [result] = await db.query(
      'INSERT INTO jadwal_kbm (hari, sesi, kelas, guru) VALUES (?, ?, ?, ?)',
      [hari, sesi, kelas, guru]
    );
    res.status(201).json({ id: result.insertId, message: 'Jadwal berhasil ditambahkan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menambahkan jadwal' });
  }
});

// PUT update jadwal
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { hari, sesi, kelas, guru } = req.body;
  if (!hari || !sesi || !kelas || !guru) return res.status(400).json({ message: 'Data tidak lengkap' });

  try {
    const [result] = await db.query(
      'UPDATE jadwal_kbm SET hari=?, sesi=?, kelas=?, guru=? WHERE id=?',
      [hari, sesi, kelas, guru, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    res.json({ message: 'Jadwal berhasil diupdate' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengupdate jadwal' });
  }
});

// DELETE jadwal
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.query('DELETE FROM jadwal_kbm WHERE id=?', [id]);
    
    // Tetap balas sukses meskipun tidak ada yang dihapus
    if (result.affectedRows === 0) {
      console.warn(`Jadwal ID ${id} tidak ditemukan, tapi dianggap berhasil dihapus.`);
    }

    res.status(200).json({ message: 'Jadwal berhasil dihapus (atau sudah tidak ada)' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus jadwal' });
  }
});

module.exports = router;
