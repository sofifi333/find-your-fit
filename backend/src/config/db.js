// Connection to the MySQL database.
//
// A "pool" keeps a few connections open and hands one out to each request,
// which is faster than connecting from scratch every time.
// Settings come from the .env file (see .env.example).

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'find_your_fit',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // return DATE columns as "2026-11-06" instead of JS Date objects
});

// Quick check used when the server starts, so a wrong password
// shows up immediately instead of on the first request.
async function testConnection() {
  const [rows] = await pool.query('SELECT 1 AS ok');
  return rows[0].ok === 1;
}

module.exports = { pool, testConnection };
