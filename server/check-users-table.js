const pool = require('./config/database');

async function checkUsersTable() {
  console.log('🔍 Checking __users table structure...');
  
  try {    // Test connection first
    await pool.query('SELECT NOW()');
    console.log('✅ Connection OK');
    
    // Check __users table structure
    const columns = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = '__users'
      ORDER BY ordinal_position
    `);
    
    console.log('📊 __users table columns:');
    columns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });
      // Check sample data (limited columns)
    const sampleData = await pool.query('SELECT id, email, role, status FROM __users LIMIT 3');
    console.log('\n📊 Sample __users data:');
    sampleData.rows.forEach(user => {
      console.log(`  - ${user.email}: role=${user.role}, status=${user.status}`);
    });
    
    // Check what roles exist
    console.log('\n📊 Available roles:');
    const roles = await pool.query('SELECT id, name FROM __roles ORDER BY name');
    roles.rows.forEach(role => {
      console.log(`  - ID: ${role.id}, Name: "${role.name}"`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  
  process.exit(0);
}

checkUsersTable();
