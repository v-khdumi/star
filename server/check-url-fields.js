const pool = require('./config/database');

(async () => {
  try {
    console.log('🔍 Checking existing URL fields in performing_arts database...\n');
    
    const tables = ['__institution', '__person', '__production', '__work'];
    
    for (const table of tables) {
      console.log(`=== Table: ${table} ===`);
      const result = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1 
        AND column_name LIKE '%url%'
        ORDER BY column_name
      `, [table]);
      
      if (result.rows.length > 0) {
        result.rows.forEach(row => {
          console.log(`- ${row.column_name}: ${row.data_type}`);
        });
      } else {
        console.log('- No URL fields found');
      }
      console.log('');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
})();
