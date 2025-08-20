const pool = require('./config/database');

console.log('🚀 Starting migration using server database config...');

async function migrateToNewTables() {
  try {
    console.log('🔌 Testing database connection...');
    
    // Test connection
    const testResult = await pool.query('SELECT NOW() as time, current_database() as db');
    console.log('✅ Connected to database:', testResult.rows[0].db);
    console.log('⏰ Server time:', testResult.rows[0].time);
    
    // Check existing data
    console.log('\n📊 Checking existing directus tables...');
    try {
      const usersCount = await pool.query('SELECT COUNT(*) FROM directus_users');
      console.log('👥 Found', usersCount.rows[0].count, 'users in directus_users');
    } catch (e) {
      console.log('⚠️ directus_users table not found:', e.message);
    }
    
    try {
      const rolesCount = await pool.query('SELECT COUNT(*) FROM directus_roles');  
      console.log('🎭 Found', rolesCount.rows[0].count, 'roles in directus_roles');
    } catch (e) {
      console.log('⚠️ directus_roles table not found:', e.message);
    }
    
    // Create __roles table
    console.log('\n🔧 Creating __roles table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS __roles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        admin_access BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ __roles table ready');
    
    // Create __users table  
    console.log('\n🔧 Creating __users table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS __users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        role UUID REFERENCES __roles(id),
        status VARCHAR(50) DEFAULT 'active',
        institution_id INTEGER,
        last_access TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ __users table ready');
    
    // Check if we need to migrate data
    const currentRolesCount = await pool.query('SELECT COUNT(*) FROM __roles');
    const currentUsersCount = await pool.query('SELECT COUNT(*) FROM __users');
    
    console.log('\n📈 Current migration status:');
    console.log('__roles count:', currentRolesCount.rows[0].count);
    console.log('__users count:', currentUsersCount.rows[0].count);
    
    // If tables are empty, try to migrate data
    if (currentRolesCount.rows[0].count === '0') {
      console.log('\n🔄 Migrating roles...');
      try {
        await pool.query(`
          INSERT INTO __roles (id, name, description, admin_access)
          SELECT 
            id::uuid, 
            name, 
            COALESCE(description, ''), 
            COALESCE(admin_access, false)
          FROM directus_roles
        `);
        console.log('✅ Roles migrated successfully');
      } catch (e) {
        console.log('⚠️ Error migrating roles:', e.message);
        
        // Create default roles if migration fails
        console.log('🔧 Creating default roles...');
        await pool.query(`
          INSERT INTO __roles (name, description, admin_access) VALUES
          ('Administrator', 'Full system access', true),
          ('editor', 'Content editing access', false)
          ON CONFLICT (name) DO NOTHING
        `);
        console.log('✅ Default roles created');
      }
    }
    
    if (currentUsersCount.rows[0].count === '0') {
      console.log('\n🔄 Migrating users...');
      try {
        await pool.query(`
          INSERT INTO __users (id, email, password, first_name, last_name, role, status, institution_id, last_access)
          SELECT 
            u.id::uuid, 
            u.email, 
            u.password, 
            u.first_name, 
            u.last_name, 
            u.role::uuid, 
            u.status, 
            u.institution_id, 
            u.last_access
          FROM directus_users u
        `);
        console.log('✅ Users migrated successfully');
      } catch (e) {
        console.log('⚠️ Error migrating users:', e.message);
        
        // Create test admin user
        console.log('🔧 Creating test admin user...');
        const adminRoleResult = await pool.query("SELECT id FROM __roles WHERE name = 'Administrator'");
        if (adminRoleResult.rows.length > 0) {
          const bcrypt = require('bcryptjs');
          const hashedPassword = await bcrypt.hash('REDACTED', 10);
          
          await pool.query(`
            INSERT INTO __users (email, password, first_name, last_name, role, status) 
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (email) DO NOTHING
          `, ['test@admin.com', hashedPassword, 'Test', 'Admin', adminRoleResult.rows[0].id, 'active']);
          
          console.log('✅ Test admin user created: test@admin.com / REDACTED');
        }
      }
    }
    
    // Final verification
    console.log('\n✅ Migration completed! Final status:');
    const finalRoles = await pool.query('SELECT COUNT(*) FROM __roles');
    const finalUsers = await pool.query('SELECT COUNT(*) FROM __users');
    console.log('📊 __roles:', finalRoles.rows[0].count);
    console.log('📊 __users:', finalUsers.rows[0].count);
    
    // Show sample data
    const sampleRoles = await pool.query('SELECT name, admin_access FROM __roles ORDER BY admin_access DESC');
    console.log('\n🎭 Available roles:');
    sampleRoles.rows.forEach(role => {
      console.log(`- ${role.name} (admin: ${role.admin_access})`);
    });
    
    console.log('\n🎉 Ready to test authentication!');
    
  } catch (error) {
    console.error('❌ Migration error:', error);
  } finally {
    console.log('\n🔚 Closing database connection...');
    await pool.end();
  }
}

migrateToNewTables();
