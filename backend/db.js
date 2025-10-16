require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,       // ⚡️ password must be string
  port: Number(process.env.DB_PORT)        // ⚡️ convert string to number
});

module.exports = pool;
