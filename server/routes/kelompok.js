const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM kelompok');
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM kelompok WHERE id = ?', [req.params.id]);
    if (results.length === 0) return res.status(404).json(null);
    res.json(results[0]);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

router.post('/', async (req, res) => {
  const { nama, wali1, wali2, ketua, ku, penerobos } = req.body;
  const sql = `INSERT INTO kelompok (nama, wali1, wali2, ketua, ku, penerobos) VALUES (?, ?, ?, ?, ?, ?)`;
  try {
    await db.query(sql, [nama, wali1, wali2, ketua, ku, penerobos]);
    res.json({ message: 'Disimpan' });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

router.put('/:id', async (req, res) => {
  const { nama, wali1, wali2, ketua, ku, penerobos } = req.body;
  const sql = `UPDATE kelompok SET nama=?, wali1=?, wali2=?, ketua=?, ku=?, penerobos=? WHERE id=?`;
  try {
    await db.query(sql, [nama, wali1, wali2, ketua, ku, penerobos, req.params.id]);
    res.json({ message: 'Diperbarui' });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM kelompok WHERE id = ?', [req.params.id]);
    res.json({ message: 'Dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

module.exports = router;
