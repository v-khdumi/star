const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// PostgreSQL connection configuration - Auto-detect SSL based on environment
const dbConfig = {
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  user: process.env.DB_USER || 'aadmin',
  password: process.env.DB_PASSWORD || 'REDACTED',
  database: process.env.DB_NAME || 'REDACTED_v2',
  port: process.env.DB_PORT || 5432,
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: false,
    require: true
  } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 60000,
};

// Create PostgreSQL connection pool
const pool = new Pool(dbConfig);

// PostgreSQL pool is ready to use
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database:', process.env.DB_NAME);
});

// Handle pool errors
pool.on('error', (err) => {
  console.error('❌ PostgreSQL pool error:', err);
});
//pool.on('connect', () => {
//  console.log('🗄️ New PostgreSQL connection established');
//});

//pool.on('remove', () => {
//  console.log('🔌 PostgreSQL connection removed from pool');
//});

module.exports = pool;
