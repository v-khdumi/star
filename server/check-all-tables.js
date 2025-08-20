const pool = require('./config/database');

async function checkAllTables() {
  try {
    const tables = ['admin_notifications', 'registration_links', 'vocabulary_requests', 'content_approval_requests', 'about_content'];
    
    for (const table of tables) {
      console.log(`\n🔍 Checking ${table}...`);
      
      const exists = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        );
      `, [table]);
      
      if (exists.rows[0].exists) {
        console.log(`✅ ${table} exists`);
        
        const structure = await pool.query(`
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_name = $1
          ORDER BY ordinal_position
        `, [table]);
        
        console.log(`📋 Columns:`);
        structure.rows.forEach(col => {
          console.log(`  - ${col.column_name}: ${col.data_type}`);
        });
      } else {
        console.log(`❌ ${table} does not exist`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

checkAllTables();
