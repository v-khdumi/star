const pool = require('./config/database');

async function checkRolesColumns() {
  console.log('🔍 Checking directus_roles and __roles columns...');
  
  try {
    // Check directus_roles columns
    console.log('\n=== DIRECTUS_ROLES COLUMNS ===');
    const directusResult = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'directus_roles'
      ORDER BY ordinal_position
    `);
    
    directusResult.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
    });
    
    // Check __roles columns
    console.log('\n=== __ROLES COLUMNS ===');
    const rolesResult = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__roles'
      ORDER BY ordinal_position
    `);
    
    rolesResult.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
    });
    
    // Check if admin_access exists in directus_roles
    console.log('\n=== CHECKING FOR ADMIN_ACCESS ===');
    const adminAccessCheck = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'directus_roles' AND column_name = 'admin_access'
    `);
    
    if (adminAccessCheck.rows.length > 0) {
      console.log('✅ admin_access column exists in directus_roles');
      
      // Show sample data
      const sampleData = await pool.query(`
        SELECT id, name, admin_access 
        FROM directus_roles
      `);
      
      console.log('📊 Sample directus_roles data:');
      sampleData.rows.forEach(row => {
        console.log(`  - ${row.name}: admin_access = ${row.admin_access}`);
      });
    } else {
      console.log('❌ admin_access column does not exist in directus_roles');
    }
      } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkRolesColumns();
