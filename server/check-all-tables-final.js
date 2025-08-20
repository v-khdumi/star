const pool = require('./config/database');

async function checkAllTables() {
  try {
    console.log('🔍 Checking all problematic tables...');
    
    const tables = ['admin_notifications', 'vocabulary_requests', 'content_approval_requests', 'about_content', 'registration_links'];
    
    for (const tableName of tables) {
      console.log(`\n📋 Checking table: ${tableName}`);
      
      // Check if table exists
      const tableExists = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        );
      `, [tableName]);
      
      console.log(`  Table exists: ${tableExists.rows[0].exists}`);
      
      if (tableExists.rows[0].exists) {
        // Get column structure
        const result = await pool.query(`
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = $1
          ORDER BY ordinal_position
        `, [tableName]);
        
        console.log(`  Columns:`);
        result.rows.forEach(col => {
          console.log(`    - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
        });
        
        // Check data count
        const dataCount = await pool.query(`SELECT COUNT(*) FROM ${tableName}`);
        console.log(`  Data rows: ${dataCount.rows[0].count}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking tables:', error);
  } finally {
    process.exit(0);
  }
}

checkAllTables();
