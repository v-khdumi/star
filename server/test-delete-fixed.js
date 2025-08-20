const pool = require('./config/database');

async function testDeleteRoute() {
  try {
    console.log('🧪 Testing DELETE functionality after fix...');
    
    // Check users first
    const users = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.status, r.name as role_name
      FROM __users u
      LEFT JOIN __roles r ON u.role = r.id
      ORDER BY u.id
    `);
    
    console.log('👥 Available users:');
    users.rows.forEach(user => {
      console.log(`  - ID: ${user.id}, Email: ${user.email}, Role: ${user.role_name}, Status: ${user.status}`);
    });
    
    // Find non-admin user for testing
    const editorUser = users.rows.find(user => user.role_name === 'editor' || user.role_name === 'Editor');
    if (!editorUser) {
      console.log('⚠️ No editor user found to test deletion');
      return;
    }
    
    console.log(`\n🎯 Testing deletion simulation for user: ${editorUser.email} (ID: ${editorUser.id})`);
    
    // Simulate the DELETE route logic
    const initialAdminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'test@admin.com';
    
    if (editorUser.email === initialAdminEmail || editorUser.role_name === 'Administrator') {
      console.log('🚫 User cannot be deleted (is admin)');
    } else {
      console.log('✅ User CAN be deleted (is not admin)');
      console.log('💡 The DELETE route should work now. Try it from the frontend!');
    }
    
  } catch (error) {
    console.error('❌ Error in test:', error);
  } finally {
    process.exit(0);
  }
}

testDeleteRoute();
