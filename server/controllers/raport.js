const db = require('../db'); // Pastikan koneksi mysql ada

exports.getSantri = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM santri');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
};

exports.getMateri = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM materi');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
};

exports.getRaport = async (req, res) => {
  const { santri_id, kelas } = req.query;

  try {
    if (santri_id && kelas) {
      const [rows] = await db.query(
        'SELECT * FROM raport WHERE santri_id = ? AND kelas = ?',
        [santri_id, kelas]
      );
      return res.json(rows[0] || {});
    }

    const [rows] = await db.query('SELECT * FROM raport');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
};

exports.saveRaport = async (req, res) => {
  const { santri_id, kelas, materi, masuk_tanggal, halaman, persen, lulus_tanggal } = req.body;

  try {
    const [existing] = await db.query(
      'SELECT id FROM raport WHERE santri_id = ? AND kelas = ? AND materi = ?',
      [santri_id, kelas, materi]
    );

    if (existing.length > 0) {
      await db.query(
        'UPDATE raport SET masuk_tanggal = ?, halaman = ?, persen = ?, lulus_tanggal = ? WHERE id = ?',
        [masuk_tanggal, halaman, persen, lulus_tanggal, existing[0].id]
      );
    } else {
      await db.query(
        'INSERT INTO raport (santri_id, kelas, materi, masuk_tanggal, halaman, persen, lulus_tanggal) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [santri_id, kelas, materi, masuk_tanggal, halaman, persen, lulus_tanggal]
      );
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
};
