const pool = require('./config/database');

async function addEditorRole() {
  console.log('🔄 Adding editor role to __roles table...');
  
  try {
    // Check if editor role already exists
    const existingRole = await pool.query(`
      SELECT id, name FROM __roles WHERE name = 'editor'
    `);
    
    if (existingRole.rows.length > 0) {
      console.log('✅ Editor role already exists:', existingRole.rows[0]);
      return;
    }
    
    // Add editor role
    const result = await pool.query(`
      INSERT INTO __roles (id, name, icon, description, admin_access)
      VALUES (gen_random_uuid(), 'editor', 'account_circle', 'Content editor with limited access', false)
      RETURNING *
    `);
    
    console.log('✅ Editor role added:', result.rows[0]);
    
    // Show all roles
    const allRoles = await pool.query('SELECT id, name, description, admin_access FROM __roles ORDER BY name');
    console.log('\n📊 All roles:');
    allRoles.rows.forEach(role => {
      console.log(`  - ${role.name}: ${role.description || 'No description'} (Admin: ${role.admin_access})`);
    });
    
  } catch (error) {
    console.error('❌ Error adding editor role:', error);
  }
  
  process.exit(0);
}

addEditorRole();
