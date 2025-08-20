const { Pool } = require('pg');
const path = require('path');

// Load environment variables from parent directory
require('dotenv').config({ path: path.join(__dirname, '../.env') });

console.log('🔧 Environment loaded:');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_USER:', process.env.DB_USER);

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || 'Parolamea123@',
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 5432,
  ssl: {
    rejectUnauthorized: false,
    require: true
  }
});

async function createAndMigrate() {
  try {
    console.log('\n🚀 Starting migration process...');
    
    // Test connection
    const timeResult = await pool.query('SELECT NOW() as current_time, current_database() as db_name');
    console.log('✅ Connected to database:', timeResult.rows[0].db_name);
    console.log('⏰ Current time:', timeResult.rows[0].current_time);
    
    // Check existing data
    console.log('\n📊 Checking existing data...');
    const usersCount = await pool.query('SELECT COUNT(*) FROM directus_users');
    const rolesCount = await pool.query('SELECT COUNT(*) FROM directus_roles');
    console.log('👥 Users in directus_users:', usersCount.rows[0].count);
    console.log('🎭 Roles in directus_roles:', rolesCount.rows[0].count);
    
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
    console.log('✅ __roles table created');
    
    // Migrate roles data
    console.log('\n📋 Migrating roles data...');
    const existingRolesCheck = await pool.query('SELECT COUNT(*) FROM __roles');
    if (existingRolesCheck.rows[0].count === '0') {
      await pool.query(`
        INSERT INTO __roles (id, name, description, admin_access)
        SELECT 
          id::uuid, 
          name, 
          description, 
          COALESCE(admin_access, false)
        FROM directus_roles
      `);
      
      const migratedRoles = await pool.query('SELECT COUNT(*) FROM __roles');
      console.log('✅ Migrated', migratedRoles.rows[0].count, 'roles');
    } else {
      console.log('ℹ️ Roles already migrated, skipping...');
    }
    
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
    console.log('✅ __users table created');
    
    // Migrate users data
    console.log('\n👥 Migrating users data...');
    const existingUsersCheck = await pool.query('SELECT COUNT(*) FROM __users');
    if (existingUsersCheck.rows[0].count === '0') {
      await pool.query(`
        INSERT INTO __users (id, email, password, first_name, last_name, role, status, institution_id, last_access)
        SELECT 
          id::uuid, 
          email, 
          password, 
          first_name, 
          last_name, 
          role::uuid, 
          status, 
          institution_id, 
          last_access
        FROM directus_users
      `);
      
      const migratedUsers = await pool.query('SELECT COUNT(*) FROM __users');
      console.log('✅ Migrated', migratedUsers.rows[0].count, 'users');
    } else {
      console.log('ℹ️ Users already migrated, skipping...');
    }
    
    // Verify migration
    console.log('\n✅ Migration completed! Final counts:');
    const finalRoles = await pool.query('SELECT COUNT(*) FROM __roles');
    const finalUsers = await pool.query('SELECT COUNT(*) FROM __users');
    console.log('📊 __roles:', finalRoles.rows[0].count);
    console.log('📊 __users:', finalUsers.rows[0].count);
    
    // Show sample data
    console.log('\n📋 Sample migrated data:');
    const sampleRoles = await pool.query('SELECT name, admin_access FROM __roles LIMIT 3');
    console.log('Roles:', sampleRoles.rows);
    
    const sampleUsers = await pool.query('SELECT email, first_name, last_name, status FROM __users LIMIT 3');
    console.log('Users:', sampleUsers.rows);
    
    console.log('\n🎉 Migration successful! Ready to test authentication.');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error(error);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

createAndMigrate();
