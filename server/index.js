const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');

const app = express();

// ✅ Import route
const authRoutes = require("./routes/auth");
const santriRoutes = require('./routes/santri');
const kelasRoutes = require('./routes/kelas');
const kelompokRoutes = require('./routes/kelompok');
const raportRoutes = require('./routes/raport');
const guruRoutes = require('./routes/guru');
const materiRoutes = require('./routes/materi');
const absenRoutes = require('./routes/absen');
const jurnalRoutes = require('./routes/jurnal');
const jadwalRoutes = require('./routes/jadwal');
const absenKelompokRoutes = require('./routes/absen-kelompok');

// ✅ Middleware CORS
app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    const allowedOrigins = [/^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
    if (allowedOrigins.some((regex) => regex.test(origin))) {
      return callback(null, true);
    }
    return callback(new Error('Origin tidak diizinkan oleh CORS'));
  },
  credentials: true
}));

// ✅ Middleware Session
app.use(session({
  secret: 'rahasia-admin',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: false,
    maxAge: 1000 * 60 * 60 // 1 jam
  }
}));

// ✅ Static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, '..', 'public')));

// ✅ Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Middleware Auth
const { isAuthenticated, isAdmin } = require('./middleware/auth');

// ✅ Routes
app.use("/api", authRoutes); // Login, logout, session info
app.use('/api/santri', isAuthenticated, santriRoutes); // ✅ Ini yang sebelumnya hilang
app.use('/api/kelas', isAuthenticated, kelasRoutes);
app.use('/api/kelompok', isAuthenticated, kelompokRoutes);
app.use('/api/raport', isAuthenticated, raportRoutes);
app.use('/api/materi', isAuthenticated, materiRoutes);
app.use('/api/absen', isAuthenticated, absenRoutes);
app.use('/api/jurnal', isAuthenticated, jurnalRoutes);
app.use('/api/guru', isAuthenticated, guruRoutes); // Hanya admin
app.use('/api/jadwal', isAuthenticated, jadwalRoutes);
app.use('/api/absen-kelompok', isAuthenticated, absenKelompokRoutes);

// ✅ Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ Server backend berjalan di http://localhost:${PORT}`);
});
