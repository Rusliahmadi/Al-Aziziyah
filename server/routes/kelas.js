const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM kelas');
    res.json(results);
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ error: 'DB error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM kelas WHERE id = ?', [req.params.id]);
    res.status(200).json(results[0] || {});
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ error: 'DB error' });
  }
});

router.post('/', async (req, res) => {
  const { nama, wali_kelas, ketua, ku, penerobos } = req.body;
  const sql = 'INSERT INTO kelas (nama, wali_kelas, ketua, ku, penerobos) VALUES (?, ?, ?, ?, ?)';
  try {
    await db.query(sql, [nama, wali_kelas, ketua, ku, penerobos]);
    res.json({ message: 'Disimpan' });
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ error: 'DB error' });
  }
});

router.put('/:id', async (req, res) => {
  const { nama, wali_kelas, ketua, ku, penerobos } = req.body;
  const sql = 'UPDATE kelas SET nama=?, wali_kelas=?, ketua=?, ku=?, penerobos=? WHERE id=?';
  try {
    await db.query(sql, [nama, wali_kelas, ketua, ku, penerobos, req.params.id]);
    res.json({ message: 'Diperbarui' });
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ error: 'DB error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM kelas WHERE id = ?', [req.params.id]);
    res.json({ message: 'Dihapus' });
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ error: 'DB error' });
  }
});

module.exports = router;
