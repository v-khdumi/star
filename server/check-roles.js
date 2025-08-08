const pool = require('./config/database');

async function checkRoles() {
  try {
    console.log('🔍 Checking available roles...');
    const roles = await pool.query('SELECT * FROM directus_roles ORDER BY name');
    console.log('\n📋 Available roles:');
    roles.rows.forEach(role => {
      console.log(`  - ID: ${role.id}, Name: "${role.name}"`);
    });
    
    console.log('\n👤 Sample users with roles:');
    const users = await pool.query(`
      SELECT u.id, u.email, u.role, u.status, r.name as role_name 
      FROM directus_users u 
      LEFT JOIN directus_roles r ON u.role = r.id 
      LIMIT 5
    `);
    users.rows.forEach(user => {
      console.log(`  - ${user.email}: role_id=${user.role}, role_name="${user.role_name}", status=${user.status}`);
    });
    
    console.log('\n🔍 Checking for admin users specifically...');
    const adminUsers = await pool.query(`
      SELECT u.id, u.email, u.status, r.name as role_name 
      FROM directus_users u 
      LEFT JOIN directus_roles r ON u.role = r.id 
      WHERE r.name IN ('Administrator', 'admin', 'Admin')
    `);
    
    if (adminUsers.rows.length > 0) {
      console.log('✅ Found admin users:');
      adminUsers.rows.forEach(user => {
        console.log(`  - ${user.email}: role="${user.role_name}", status=${user.status}`);
      });
    } else {
      console.log('❌ No admin users found!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkRoles();
