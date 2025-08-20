console.log('Script starting...');

try {
  const { Pool } = require('pg');
  console.log('✅ pg module loaded');

  const path = require('path');
  console.log('✅ path module loaded');

  require('dotenv').config({ path: path.join(__dirname, '../.env') });
  console.log('✅ dotenv configured');

  console.log('Environment check:');
  console.log('- DB_HOST:', process.env.DB_HOST || 'undefined');
  console.log('- DB_NAME:', process.env.DB_NAME || 'undefined');
  console.log('- DB_USER:', process.env.DB_USER || 'undefined');
  console.log('- DB_PASSWORD:', process.env.DB_PASSWORD ? 'SET' : 'undefined');

  const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 5432,
    ssl: {
      rejectUnauthorized: false,
      require: true
    }
  });

  console.log('✅ Pool created, attempting connection...');

  pool.query('SELECT NOW() as time')
    .then(result => {
      console.log('✅ Database connection successful!');
      console.log('Current time:', result.rows[0].time);
      return pool.end();
    })
    .then(() => {
      console.log('✅ Pool closed');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Database error:', error.message);
      process.exit(1);
    });

} catch (error) {
  console.error('❌ Script error:', error.message);
  process.exit(1);
}

// Timeout fallback
setTimeout(() => {
  console.log('⏰ Script timeout - forcing exit');
  process.exit(1);
}, 10000);
