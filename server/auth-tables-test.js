const pool = require('./config/database');

console.log('🔍 Checking authentication tables...');

async function checkAuthTables() {
  try {
    // Check if __users table exists and get its structure
    console.log('\n=== __USERS TABLE ===');
    const usersExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = '__users'
      );
    `);
    
    if (usersExists.rows[0].exists) {
      console.log('✅ __users table exists');
      
      // Get table structure
      const usersStructure = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = '__users'
        ORDER BY ordinal_position;
      `);
      
      console.log('📋 __users columns:');
      usersStructure.rows.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
      });
      
      // Count records
      const usersCount = await pool.query('SELECT COUNT(*) FROM __users');
      console.log(`📊 Record count: ${usersCount.rows[0].count}`);
      
      // Show sample record
      const sampleUser = await pool.query('SELECT id, first_name, last_name, email, role FROM __users LIMIT 1');
      if (sampleUser.rows.length > 0) {
        console.log('🔍 Sample record:', sampleUser.rows[0]);
      }
    } else {
      console.log('❌ __users table does NOT exist');
    }

    // Check if __roles table exists and get its structure
    console.log('\n=== __ROLES TABLE ===');
    const rolesExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = '__roles'
      );
    `);
    
    if (rolesExists.rows[0].exists) {
      console.log('✅ __roles table exists');
      
      // Get table structure
      const rolesStructure = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = '__roles'
        ORDER BY ordinal_position;
      `);
      
      console.log('📋 __roles columns:');
      rolesStructure.rows.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
      });
      
      // Count records
      const rolesCount = await pool.query('SELECT COUNT(*) FROM __roles');
      console.log(`📊 Record count: ${rolesCount.rows[0].count}`);
      
      // Show all roles
      const allRoles = await pool.query('SELECT * FROM __roles ORDER BY name');
      console.log('🔍 All roles:');
      allRoles.rows.forEach(role => {
        console.log(`  - ${role.id}: ${role.name} (admin: ${role.admin_access})`);
      });
    } else {
      console.log('❌ __roles table does NOT exist');
    }

    // Test a JOIN query like the auth middleware uses
    console.log('\n=== TESTING AUTH JOIN QUERY ===');
    try {
      const testQuery = await pool.query(`
        SELECT u.id, u.first_name, u.last_name, u.email, u.role as role_id, r.name as role_name, r.admin_access
        FROM __users u
        LEFT JOIN __roles r ON u.role = r.id
        LIMIT 1;
      `);
      
      if (testQuery.rows.length > 0) {
        console.log('✅ Auth JOIN query successful');
        console.log('🔍 Sample auth data:', testQuery.rows[0]);
      } else {
        console.log('⚠️ Auth JOIN query returned no results');
      }
    } catch (joinError) {
      console.log('❌ Auth JOIN query failed:', joinError.message);
    }

    // Check for old directus tables
    console.log('\n=== CHECKING OLD DIRECTUS TABLES ===');
    const directusUsers = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'directus_users'
      );
    `);
    
    const directusRoles = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'directus_roles'
      );
    `);
    
    console.log(`directus_users exists: ${directusUsers.rows[0].exists}`);
    console.log(`directus_roles exists: ${directusRoles.rows[0].exists}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    process.exit(0);
  }
}

checkAuthTables();
