const pool = require('./config/database');

async function checkAllProblemTables() {
  try {
    console.log('🔍 Checking all problem tables...');
    
    const tables = ['admin_notifications', 'vocabulary_requests', 'content_approval_requests', 'about_content', 'registration_links'];
    
    for (const tableName of tables) {
      console.log(`\n📋 Checking ${tableName}:`);
      
      // Check if table exists
      const existsResult = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        );
      `, [tableName]);
      
      console.log(`   Exists: ${existsResult.rows[0].exists}`);
      
      if (existsResult.rows[0].exists) {
        // Get column structure
        const columnsResult = await pool.query(`
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = $1
          ORDER BY ordinal_position
        `, [tableName]);
        
        console.log('   Columns:');
        columnsResult.rows.forEach(col => {
          console.log(`     - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
        });
        
        // Check row count
        const countResult = await pool.query(`SELECT COUNT(*) FROM ${tableName}`);
        console.log(`   Rows: ${countResult.rows[0].count}`);
      }
    }
    
    console.log('\n🔍 Checking __users table id column type:');
    const usersIdType = await pool.query(`
      SELECT data_type 
      FROM information_schema.columns 
      WHERE table_name = '__users' AND column_name = 'id'
    `);
    console.log(`__users.id type: ${usersIdType.rows[0]?.data_type || 'NOT FOUND'}`);
    
  } catch (error) {
    console.error('❌ Error checking tables:', error);
  } finally {
    process.exit(0);
  }
}

checkAllProblemTables();
