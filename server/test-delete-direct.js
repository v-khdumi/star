const pool = require('./config/database');

async function testDelete() {
  try {
    console.log('🔍 Testing DELETE functionality directly...');
    
    // First check what users we have
    console.log('\n1. Checking available users:');
    const usersResult = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role, r.name as role_name
      FROM __users u
      LEFT JOIN __roles r ON u.role = r.id
      ORDER BY u.id
    `);
    
    usersResult.rows.forEach(user => {
      console.log(`  - ID: ${user.id}, Email: ${user.email}, Role: ${user.role_name || 'Unknown'}`);
    });
    
    // Let's try to simulate the DELETE query parts
    const userId = 4; // Editor user
    console.log(`\n2. Testing user check for ID ${userId}:`);
    
    const userCheck = await pool.query(`
      SELECT u.*, r.name as role_name 
      FROM __users u
      LEFT JOIN __roles r ON u.role = r.id
      WHERE u.id = $1
    `, [userId]);
    
    if (userCheck.rows.length > 0) {
      const user = userCheck.rows[0];
      console.log(`  - Found user: ${user.email} with role: ${user.role_name}`);
      
      // Test the admin check logic
      const initialAdminEmail = 'test@admin.com';
      const isAdminOrInitial = user.email === initialAdminEmail || user.role_name === 'Administrator';
      console.log(`  - Is admin or initial admin: ${isAdminOrInitial}`);
      
      if (!isAdminOrInitial) {
        console.log('\n3. User can be deleted, testing DELETE query:');
        
        // This is the exact query from the route
        const deleteResult = await pool.query(`
          DELETE FROM __users 
          WHERE id = $1 
          RETURNING id, email, first_name, last_name, role, status
        `, [userId]);
        
        if (deleteResult.rows.length > 0) {
          console.log('  ✅ DELETE successful!');
          console.log('  - Deleted user data:', deleteResult.rows[0]);
          
          // Add the role_name back for response
          console.log('  - Final response data:', {
            ...deleteResult.rows[0],
            role_name: user.role_name
          });
        } else {
          console.log('  ❌ DELETE failed - no rows returned');
        }
      } else {
        console.log(`  🚫 Cannot delete admin user: ${user.email} (role: ${user.role_name})`);
      }
    } else {
      console.log(`  ❌ User with ID ${userId} not found`);
    }
    
  } catch (error) {
    console.error('❌ Error during test:', error);
  } finally {
    process.exit(0);
  }
}

testDelete();
