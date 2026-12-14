const { Pool } = require('pg');
require('./index');

const connectionString = process.env.DATABASE_URL;
const production = process.env.NODE_ENV === 'production';
if (production && !connectionString &&
    ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'].some(key => !process.env[key]?.trim())) {
  throw new Error('Production requires DATABASE_URL or all DB_HOST, DB_NAME, DB_USER and DB_PASSWORD settings');
}

const pool = new Pool({
  ...(connectionString ? { connectionString } : {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  }),
  ssl: process.env.DB_SSL === undefined ? production : process.env.DB_SSL === 'true',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  query_timeout: 30000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000
});

pool.on('error', err => {
  console.error('PostgreSQL pool error:', err);
});

module.exports = pool;
