const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

console.log('🔍 Testing environment variables...');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***SET***' : 'NOT SET');
console.log('DB_PORT:', process.env.DB_PORT);

// Test database connection
const { Pool } = require('pg');

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  ssl: {
    rejectUnauthorized: false,
    require: true
  }
};

console.log('🔧 Database config:', {
  host: dbConfig.host,
  user: dbConfig.user,
  password: dbConfig.password ? '***SET***' : 'NOT SET',
  database: dbConfig.database,
  port: dbConfig.port
});

const pool = new Pool(dbConfig);

pool.connect()
  .then(() => {
    console.log('✅ Connected to PostgreSQL database:', dbConfig.database);
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Database connection error:', err.message);
    process.exit(1);
  });
