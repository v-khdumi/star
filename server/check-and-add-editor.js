const pool = require('./config/database');

async function checkRoles() {
  console.log('🔍 Checking existing roles...');
  
  try {
    const roles = await pool.query('SELECT id, name, description, admin_access FROM __roles ORDER BY name');
    console.log('📊 Current roles:');
    roles.rows.forEach(role => {
      console.log(`  - ID: ${role.id}, Name: "${role.name}", Admin: ${role.admin_access}`);
    });
      // Check if editor role exists
    const editorExists = await pool.query(`SELECT id FROM __roles WHERE name = 'editor'`);
    
    if (editorExists.rows.length === 0) {
      console.log('\n🔄 Adding editor role...');
      const result = await pool.query(`
        INSERT INTO __roles (id, name, icon, description, admin_access)
        VALUES (gen_random_uuid(), 'editor', 'account_circle', 'Content editor with limited access', false)
        RETURNING *
      `);
      console.log('✅ Editor role added:', result.rows[0]);
    } else {
      console.log('\nℹ️ Editor role already exists');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  
  process.exit(0);
}

checkRoles();
