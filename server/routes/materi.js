const express = require('express');
const router = express.Router();
const db = require('../db'); // Ini sudah koneksi pool dari mysql2/promise

// GET /api/materi/rekap
router.get('/rekap', async (req, res) => {
  try {
    const sql = `
      SELECT
        m.jenis,
        m.kelas,
        SUM(m.jumlah_halaman) AS jumlah_halaman,
        COALESCE(SUM(j.tercapai), 0) AS tercapai,
        ROUND(COALESCE(SUM(j.tercapai), 0) / SUM(m.jumlah_halaman) * 100, 1) AS persentase_tercapai
      FROM materi AS m
      LEFT JOIN jurnal AS j ON m.id = j.materi_id
      GROUP BY m.jenis, m.kelas
    `;
    const [results] = await db.query(sql);
    res.json({ success: true, data: results });
  } catch (err) {
    console.error('Gagal ambil rekap materi:', err);
    res.status(500).json({ success: false, message: 'Gagal ambil data rekap materi' });
  }
});

//GET /api/materi/progres-global
router.get('/progres-global', async (req, res) => {
  try {
    // Ambil semua materi + tanggal mulai dari jurnal
    const [materiList] = await db.query(`
    SELECT 
      m.id,
      m.jenis,
      m.materi,
      m.kelas,
      m.jumlah_halaman,
      m.nomor_halaman,
      m.target_per_hari,
      m.hari_diperlukan,
      (
        SELECT MIN(j.tanggal)
        FROM jurnal j
        WHERE j.materi_id = m.id AND j.kelas = m.kelas
      ) AS tanggal_mulai,
      (
        SELECT COALESCE(SUM(j.tercapai), 0)
        FROM jurnal j
        WHERE j.materi_id = m.id AND j.kelas = m.kelas
      ) AS halaman_tercapai,
      (
        SELECT MAX(j.sampai_hal)
        FROM jurnal j
        WHERE j.materi_id = m.id AND j.kelas = m.kelas
      ) AS halaman_terakhir
    FROM materi m
  `);

    const today = new Date();
    const result = [];

    for (const m of materiList) {
      if (!m.nomor_halaman || !m.tanggal_mulai) continue;

      const [halAwal, halAkhir] = m.nomor_halaman.split('-').map(Number);
      const totalHalaman = halAkhir - halAwal + 1;

      const tanggalMulai = new Date(m.tanggal_mulai);
      const hariKe = Math.floor((today - tanggalMulai) / (1000 * 60 * 60 * 24)) + 1;

      const halamanSeharusnya = Math.min(Math.ceil(hariKe * m.target_per_hari), totalHalaman);
      const halamanAktual = Math.min(m.halaman_tercapai, totalHalaman);

      let status = '';
      let keterangan = '';
      const selisih = halamanAktual - halamanSeharusnya;

      if (selisih > 0) {
        status = 'terlampaui';
        keterangan = `Terlampaui ${selisih} halaman`;
      } else if (selisih === 0) {
        status = 'terpenuhi';
        keterangan = 'Sesuai target';
      } else {
        status = 'tertinggal';
        keterangan = `Tertinggal ${Math.abs(selisih)} halaman`;
      }

      const hariTotal = m.hari_diperlukan;
      const countdown = Math.max(hariTotal - hariKe, 0);

      result.push({
        id: m.id,
        kelas: m.kelas,
        jenis: m.jenis,
        materi: m.materi,
        halaman_total: totalHalaman,
        halaman_tercapai: halamanAktual,
        halaman_target: halamanSeharusnya,
        hari_ke: hariKe,
        countdown,
        status,
        keterangan
      });
    }

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('Gagal ambil rekap harian materi:', err);
    res.status(500).json({ success: false, message: 'Gagal ambil data rekap harian' });
  }
});

// GET semua materi
router.get('/', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM materi');
    res.json(results);
  } catch (err) {
    console.error('Gagal mengambil data materi:', err);
    res.status(500).json({ error: 'Gagal mengambil data materi' });
  }
});

// GET materi by ID
router.get('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const [results] = await db.query('SELECT * FROM materi WHERE id = ?', [id]);
    if (results.length === 0) {
      return res.status(404).json({ error: 'Materi tidak ditemukan' });
    }
    res.json(results[0]);
  } catch (err) {
    console.error('Gagal mengambil materi:', err);
    res.status(500).json({ error: 'Gagal mengambil materi' });
  }
});

// POST buat materi baru
router.post('/', async (req, res) => {
  try {
    const {
      jenis,
      materi,
      kelas,
      jumlah_halaman,
      nomor_halaman,
      target_per_hari,
      hari_diperlukan
    } = req.body;

    const sql = `
      INSERT INTO materi (
        jenis, materi, kelas, jumlah_halaman,
        nomor_halaman, target_per_hari, hari_diperlukan
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      jenis, materi, kelas, jumlah_halaman,
      nomor_halaman, target_per_hari, hari_diperlukan
    ];

    const [result] = await db.query(sql, values);
    res.status(201).json({ message: 'Materi berhasil ditambahkan', id: result.insertId });
  } catch (err) {
    console.error('Gagal menambahkan materi:', err);
    res.status(500).json({ error: 'Gagal menambahkan materi' });
  }
});

// PUT update materi
router.put('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const {
      jenis,
      materi,
      kelas,
      jumlah_halaman,
      nomor_halaman,
      target_per_hari,
      hari_diperlukan
    } = req.body;

    const sql = `
      UPDATE materi SET
        jenis = ?, materi = ?, kelas = ?, jumlah_halaman = ?,
        nomor_halaman = ?, target_per_hari = ?, hari_diperlukan = ?
      WHERE id = ?
    `;

    const values = [
      jenis, materi, kelas, jumlah_halaman,
      nomor_halaman, target_per_hari, hari_diperlukan, id
    ];

    await db.query(sql, values);
    res.json({ message: 'Materi berhasil diperbarui' });
  } catch (err) {
    console.error('Gagal memperbarui materi:', err);
    res.status(500).json({ error: 'Gagal memperbarui materi' });
  }
});

// DELETE hapus materi
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const [result] = await db.query('DELETE FROM materi WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Materi tidak ditemukan' });
    }
    res.json({ message: 'Materi berhasil dihapus' });
  } catch (err) {
    console.error('Gagal menghapus materi:', err);
    res.status(500).json({ error: 'Gagal menghapus materi' });
  }
});

module.exports = router;
