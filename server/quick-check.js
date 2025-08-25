const pool = require('./config/database');

async function quickCheck() {
  try {
    // Check users
    const users = await pool.query(`
      SELECT u.email, u.status, r.name as role_name, u.password
      FROM __users u
      LEFT JOIN __roles r ON u.role = r.id
      ORDER BY u.email
    `);
    
    console.log('📋 Users in database:');
    users.rows.forEach(user => {
      console.log(`  - ${user.email} (${user.role_name}, ${user.status}) - Password: ${user.password ? 'YES' : 'NO'}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
  
  process.exit(0);
}

quickCheck();
