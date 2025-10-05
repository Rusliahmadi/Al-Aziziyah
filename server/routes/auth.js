const express = require('express');
const router = express.Router();

// ✅ Hardcoded user & role
const users = {
  admindb: 'karenaAllah',
  guru: '12345'
};

// ✅ POST /api/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (users[username] && users[username] === password) {
    req.session.user = username;
    req.session.role = (username === 'admin') ? 'admin' : 'wali';
    res.json({ message: 'Login berhasil', user: username, role: req.session.role });
  } else {
    res.status(401).json({ message: 'Username atau password salah' });
  }
});

// ✅ GET /api/me
router.get('/me', (req, res) => {
  if (req.session.user) {
    res.json({ user: req.session.user, role: req.session.role });
  } else {
    res.status(401).json({ message: 'Belum login' });
  }
});

// ✅ POST /api/logout
router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ message: 'Gagal logout' });
    res.json({ message: 'Logout berhasil' });
  });
});

module.exports = router;
