const pool = require('./config/database');

async function testHomepageEndpoint() {
  try {
    console.log('🔍 Testing homepage settings...');
    
    // Check current settings
    const result = await pool.query('SELECT * FROM homepage_settings ORDER BY id LIMIT 1');
    
    if (result.rows.length > 0) {
      console.log('✅ Current homepage settings:', result.rows[0]);
    } else {
      console.log('❌ No homepage settings found');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testHomepageEndpoint();
