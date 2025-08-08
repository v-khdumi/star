const { Pool } = require('pg');

// Database configuration matching config/database.js
const pool = new Pool({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'performing_arts',
  user: 'aadmin',
  password: 'Parolamea123@',
  ssl: true,
});

async function checkSchema() {
  let client;
  try {
    console.log('🔍 Checking database schema...\n');
    
    client = await pool.connect();
    
    // Check each entity table structure
    const tables = ['__person', '__institution', '__production', '__work'];
    
    for (const table of tables) {
      console.log(`📊 ${table.toUpperCase()} TABLE COLUMNS:`);
      
      const result = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [table]);
      
      result.rows.forEach(row => {
        console.log(`  • ${row.column_name}: ${row.data_type} ${row.is_nullable === 'NO' ? '(NOT NULL)' : '(NULLABLE)'}`);
      });
      
      // Get a sample record to understand the data
      const sampleResult = await client.query(`SELECT * FROM ${table} LIMIT 1`);
      if (sampleResult.rows.length > 0) {
        console.log(`  📝 Sample data fields: ${Object.keys(sampleResult.rows[0]).join(', ')}`);
      }
      
      console.log('');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

checkSchema().catch(console.error);
