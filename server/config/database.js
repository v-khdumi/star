const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// PostgreSQL connection configuration for Azure Database
const dbConfig = {
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  user: process.env.DB_USER || 'aadmin',
  password: process.env.DB_PASSWORD || 'Parolamea123@',
  database: process.env.DB_NAME || 'performing_arts',
  port: process.env.DB_PORT || 5432,
  ssl: {
    rejectUnauthorized: false,
    require: true
  },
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
