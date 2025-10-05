// server/db.js
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'h3artz',
  database: 'pondok',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Tes koneksi
pool.getConnection()
  .then((conn) => {
    console.log("Connected to MySQL (with pool)");
    conn.release(); // Jangan lupa lepas koneksi kembali ke pool
  })
  .catch((err) => {
    console.error("MySQL connection failed:", err);
  });

module.exports = pool;
