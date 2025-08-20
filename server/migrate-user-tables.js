const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  user: process.env.DB_USER || 'aadmin',
  password: process.env.DB_PASSWORD || 'Parolamea123@',
  database: process.env.DB_NAME || 'performing_arts',
  port: process.env.DB_PORT || 5432,
  ssl: {
    rejectUnauthorized: false,
    require: true
  }
});

async function migrateUserTables() {
  try {
    console.log('🔄 Starting user tables migration...');
    
    // 1. Check existing directus tables
    console.log('\n1️⃣ Checking existing tables...');
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND (table_name = 'directus_users' OR table_name = 'directus_roles')
    `);
    
    console.log('Found tables:', tablesResult.rows.map(r => r.table_name));
    
    // 2. Check data in existing tables
    if (tablesResult.rows.find(r => r.table_name === 'directus_roles')) {
      const rolesCount = await pool.query('SELECT COUNT(*) FROM directus_roles');
      console.log('Roles count:', rolesCount.rows[0].count);
      
      const rolesData = await pool.query('SELECT id, name FROM directus_roles LIMIT 5');
      console.log('Sample roles:', rolesData.rows);
    }
    
    if (tablesResult.rows.find(r => r.table_name === 'directus_users')) {
      const usersCount = await pool.query('SELECT COUNT(*) FROM directus_users');
      console.log('Users count:', usersCount.rows[0].count);
      
      const usersData = await pool.query('SELECT id, email, first_name, last_name, status FROM directus_users LIMIT 5');
      console.log('Sample users:', usersData.rows);
    }
    
    // 3. Create __roles table
    console.log('\n2️⃣ Creating __roles table...');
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
    
    // 4. Create __users table
    console.log('\n3️⃣ Creating __users table...');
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
    
    // 5. Migrate roles data
    console.log('\n4️⃣ Migrating roles...');
    if (tablesResult.rows.find(r => r.table_name === 'directus_roles')) {
      const existingRoles = await pool.query('SELECT COUNT(*) FROM __roles');
      if (existingRoles.rows[0].count === '0') {
        await pool.query(`
          INSERT INTO __roles (id, name, description, admin_access)
          SELECT id, name, description, COALESCE(admin_access, false)
          FROM directus_roles
        `);
        console.log('✅ Roles migrated');
      } else {
        console.log('ℹ️ Roles already exist, skipping migration');
      }
    }
    
    // 6. Migrate users data
    console.log('\n5️⃣ Migrating users...');
    if (tablesResult.rows.find(r => r.table_name === 'directus_users')) {
      const existingUsers = await pool.query('SELECT COUNT(*) FROM __users');
      if (existingUsers.rows[0].count === '0') {
        await pool.query(`
          INSERT INTO __users (id, email, password, first_name, last_name, role, status, institution_id, last_access)
          SELECT id, email, password, first_name, last_name, role, status, institution_id, last_access
          FROM directus_users
        `);
        console.log('✅ Users migrated');
      } else {
        console.log('ℹ️ Users already exist, skipping migration');
      }
    }
    
    // 7. Verify migration
    console.log('\n6️⃣ Verifying migration...');
    const newRolesCount = await pool.query('SELECT COUNT(*) FROM __roles');
    const newUsersCount = await pool.query('SELECT COUNT(*) FROM __users');
    
    console.log('New roles count:', newRolesCount.rows[0].count);
    console.log('New users count:', newUsersCount.rows[0].count);
    
    // Sample data from new tables
    const sampleRoles = await pool.query('SELECT id, name, admin_access FROM __roles LIMIT 3');
    console.log('Sample migrated roles:', sampleRoles.rows);
    
    const sampleUsers = await pool.query('SELECT id, email, first_name, last_name, status FROM __users LIMIT 3');
    console.log('Sample migrated users:', sampleUsers.rows);
    
    console.log('\n✅ Migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

migrateUserTables();
