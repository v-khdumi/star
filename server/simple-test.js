console.log('🔍 Starting test...');

const pool = require('./config/database');

async function simpleTest() {
  try {
    console.log('📊 Checking users table...');
    const result = await pool.query('SELECT id, email FROM __users LIMIT 3');
    console.log('Users found:', result.rows.length);
    result.rows.forEach(user => {
      console.log(`  - ${user.id}: ${user.email}`);
    });
    
    console.log('✅ Test completed successfully');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    console.log('🔚 Exiting...');
    process.exit(0);
  }
}

simpleTest();
