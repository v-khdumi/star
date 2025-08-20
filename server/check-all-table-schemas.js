const pool = require('./config/database');

async function checkAllTableSchemas() {
  try {
    console.log('🔍 Checking schemas for all main tables...\n');
    
    const tables = ['__person', '__production', '__work', '__institution'];
    
    for (const tableName of tables) {
      console.log(`📋 Table: ${tableName}`);
      console.log('=' .repeat(50));
      
      const result = await pool.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [tableName]);
      
      if (result.rows.length === 0) {
        console.log(`❌ Table ${tableName} not found\n`);
        continue;
      }
      
      result.rows.forEach((col, index) => {
        const nullable = col.is_nullable === 'YES' ? '(nullable)' : '(required)';
        const defaultVal = col.column_default ? ` [default: ${col.column_default}]` : '';
        console.log(`  ${index + 1:2}. ${col.column_name:25} : ${col.data_type:20} ${nullable}${defaultVal}`);
      });
      
      console.log(`\n✅ Total columns: ${result.rows.length}\n`);
    }
    
  } catch (error) {
    console.error('❌ Error checking schemas:', error);
  } finally {
    process.exit(0);
  }
}

checkAllTableSchemas();
