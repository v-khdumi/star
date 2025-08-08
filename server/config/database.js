const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// PostgreSQL connection with optimized settings
const pool = new Pool({
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'performing_arts',
  user: process.env.DB_USER || 'aadmin',
  password: process.env.DB_PASSWORD || 'Parolamea123@',
  ssl: process.env.DB_SSL === 'true' || true,
  // Connection pooling optimization
  max: 20, // Maximum number of connections in the pool
  idleTimeoutMillis: 30000, // Close idle connections after 30 seconds
  connectionTimeoutMillis: 2000, // Timeout after 2 seconds if no connection available  // Query optimization
  query_timeout: 30000, // 30 seconds query timeout for complex duplicate detection
  // Error handling
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000
});

// Handle pool errors
pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err);
});

// Handle pool connection events
//pool.on('connect', () => {
//  console.log('🗄️ New PostgreSQL connection established');
//});

//pool.on('remove', () => {
//  console.log('🔌 PostgreSQL connection removed from pool');
//});

module.exports = pool;
