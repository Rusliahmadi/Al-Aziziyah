const express = require('express');
const router = express.Router();
const db = require('../db'); // koneksi MySQL dengan mysql2/promise

// Simpan jurnal
router.post('/', async (req, res) => {
  const {
    tanggal, hari, kelas, sesi, guru,
    materi_id, materi_nama,
    mulai_hal, mulai_ayat,
    sampai_hal, sampai_ayat,
    target, tercapai, status,
    jam_mulai, jam_selesai,
    kelas_kosong
  } = req.body;

  const sql = `INSERT INTO jurnal 
    (tanggal, hari, kelas, sesi, guru, kelas_kosong, materi_id, materi_nama,
     mulai_hal, mulai_ayat, sampai_hal, sampai_ayat,
     target, tercapai, status, jam_mulai, jam_selesai)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const values = [
    tanggal, hari, kelas, sesi, guru, kelas_kosong ? 1 : 0,
    materi_id, materi_nama, mulai_hal, mulai_ayat,
    sampai_hal, sampai_ayat, target, tercapai,
    status, jam_mulai, jam_selesai
  ];

  try {
    await db.query(sql, values);
    res.json({ success: true });
  } catch (err) {
    console.error('Gagal simpan jurnal:', err);
    res.status(500).json({ message: 'Gagal menyimpan jurnal' });
  }
});

// Ambil semua jurnal
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM jurnal ORDER BY tanggal DESC');
    res.json(rows);
  } catch (err) {
    console.error('Gagal ambil jurnal:', err);
    res.status(500).json({ message: 'Gagal ambil data jurnal' });
  }
});

module.exports = router;
