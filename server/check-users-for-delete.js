const pool = require('./config/database');

async function checkUsersForDelete() {
  try {
    console.log('🔍 Checking current users in database...');
    
    const result = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.status, r.name as role_name 
      FROM __users u 
      LEFT JOIN __roles r ON u.role = r.id 
      ORDER BY u.id
    `);
    
    console.log('📋 Current users:');
    result.rows.forEach(user => {
      console.log(`  - ID: ${user.id}, Email: ${user.email}, Role: ${user.role_name || 'No role'}, Status: ${user.status}`);
    });
    
    // Find a non-admin user for testing
    const nonAdminUsers = result.rows.filter(user => 
      user.role_name !== 'Administrator' && 
      user.email !== 'test@admin.com'
    );
    
    if (nonAdminUsers.length > 0) {
      console.log('\n🎯 Non-admin users that can be deleted:');
      nonAdminUsers.forEach(user => {
        console.log(`  - ID: ${user.id}, Email: ${user.email}, Role: ${user.role_name || 'No role'}`);
      });
    } else {
      console.log('\n⚠️ No non-admin users found to test deletion with');
    }
    
  } catch (error) {
    console.error('❌ Error checking users:', error);
  } finally {
    process.exit(0);
  }
}

checkUsersForDelete();
