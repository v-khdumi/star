const pool = require('./config/database');

async function checkAdminUser() {
  try {
    const result = await pool.query(`
      SELECT 
        u.id, 
        u.email, 
        u.first_name, 
        u.last_name, 
        u.status,
        r.name as role_name
      FROM directus_users u 
      LEFT JOIN directus_roles r ON u.role = r.id 
      WHERE u.email = 'test@admin.com'
    `);
    
    console.log('Admin user details:', result.rows[0]);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkAdminUser();
