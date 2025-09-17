const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// Choose database based on environment
const isDevelopment = process.env.NODE_ENV !== 'production';
const useLocalDb = isDevelopment && process.env.USE_LOCAL_DB !== 'false';

if (useLocalDb) {
  console.log('🔧 Using SQLite database for development');
  module.exports = require('./database-dev');
} else {
  console.log('🔧 Using PostgreSQL database');
  const { Pool } = require('pg');

  // PostgreSQL connection configuration for Azure Database
  const dbConfig = {
    host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
    user: process.env.DB_USER || 'aadmin',
    password: process.env.DB_PASSWORD || 'REDACTED',
    database: process.env.DB_NAME || 'REDACTED',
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

  module.exports = pool;
}
