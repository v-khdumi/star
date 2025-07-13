const pool = require('./config/database');

(async () => {
  try {
    console.log('🔍 Checking column types...');
    
    // Check __production.created_by column type
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = '__production' AND column_name = 'created_by'
    `);
    console.log('__production.created_by column:', result.rows);
    
    // Check directus_users.id column type
    const userResult = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'directus_users' AND column_name = 'id'
    `);
    console.log('directus_users.id column:', userResult.rows);
    
    // Check sample user data
    const sampleUsers = await pool.query(`
      SELECT id, email, first_name, last_name 
      FROM directus_users 
      LIMIT 3
    `);
    console.log('Sample user IDs and types:');
    sampleUsers.rows.forEach(user => {
      console.log(`  ${user.email}: ${user.id} (type: ${typeof user.id})`);
    });
    
    await pool.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await pool.end();
    process.exit(1);
  }
})();
