const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// Check if we should use local development database
const useDevelopmentDb = process.env.USE_SQLITE === 'true' || 
                        process.env.NODE_ENV === 'development' && 
                        !process.env.DB_HOST?.includes('azure.com');

if (useDevelopmentDb) {
  console.log('🔧 Using development SQLite database');
  module.exports = require('./database.dev.js');
} else {
  console.log('🔧 Using PostgreSQL database');
  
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
