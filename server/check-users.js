const pool = require('./config/database');

async function checkUsers() {
  try {
    console.log('🔍 Checking users in database...');
    
    const result = await pool.query('SELECT id, email, first_name, last_name, role, status FROM __users ORDER BY id');
    
    console.log('👥 Users found:');
    result.rows.forEach(user => {
      console.log(`  - ID: ${user.id}, Email: ${user.email}, Role: ${user.role}, Status: ${user.status}`);
    });
    
    console.log(`\n📊 Total users: ${result.rows.length}`);
    
  } catch (error) {
    console.error('❌ Error checking users:', error);
  } finally {
    process.exit(0);
  }
}

checkUsers();
