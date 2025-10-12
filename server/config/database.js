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
pool.on('connect', (client) => {
  console.log('✅ Connected to PostgreSQL database:', process.env.DB_NAME);
  
  // Test query to verify connection and schema
  client.query('SELECT current_database(), current_schema(), version()', (err, result) => {
    if (!err && result.rows.length > 0) {
      console.log('📊 Database context:', {
        database: result.rows[0].current_database,
        schema: result.rows[0].current_schema,
        version: result.rows[0].version.split(' ')[0] + ' ' + result.rows[0].version.split(' ')[1]
      });
    }
  });
  
  // Test if production table exists
  client.query('SELECT COUNT(*) as count FROM __production', (err, result) => {
    if (!err && result.rows.length > 0) {
      console.log('✅ __production table accessible, total rows:', result.rows[0].count);
    } else if (err) {
      console.error('❌ Cannot access __production table:', err.message);
    }
  });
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
