const { Pool } = require('pg');

// Database configuration from config/database.js
const pool = new Pool({
  user: 'postgres',
  password: 'postgres', 
  host: 'localhost',
  port: 5432,
  database: 'arttech',
});

async function checkDatabaseData() {
  let client;
  try {
    console.log('🔍 Checking database data completeness...\n');
    
    client = await pool.connect();
    
    // Check each table for data completeness
    const tables = [
      { name: '__person', title: 'PERSOANE' },
      { name: '__institution', title: 'INSTITUȚII' },
      { name: '__production', title: 'SPECTACOLE' },
      { name: '__work', title: 'LUCRĂRI' }
    ];
    
    for (const table of tables) {
      console.log(`📊 ${table.title} (${table.name}):`);
      
      // Get total count
      const countResult = await client.query(`SELECT COUNT(*) as total FROM ${table.name}`);
      const totalCount = parseInt(countResult.rows[0].total);
      console.log(`  📈 Total records: ${totalCount}`);
      
      if (totalCount === 0) {
        console.log(`  ⚠️  No data found in ${table.name}`);
        continue;
      }
      
      // Get column info
      const columnsResult = await client.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [table.name]);
      
      console.log(`  📋 Columns (${columnsResult.rows.length}): ${columnsResult.rows.map(c => c.column_name).join(', ')}`);
      
      // Check for empty important fields
      const importantFields = getImportantFields(table.name);
      
      for (const field of importantFields) {
        try {
          const emptyResult = await client.query(`
            SELECT COUNT(*) as empty_count 
            FROM ${table.name} 
            WHERE ${field} IS NULL OR ${field} = ''
          `);
          const emptyCount = parseInt(emptyResult.rows[0].empty_count);
          const filledCount = totalCount - emptyCount;
          const percentage = totalCount > 0 ? ((filledCount / totalCount) * 100).toFixed(1) : 0;
          
          const status = percentage >= 80 ? '✅' : percentage >= 50 ? '⚠️' : '❌';
          console.log(`    ${status} ${field}: ${filledCount}/${totalCount} filled (${percentage}%)`);
        } catch (err) {
          console.log(`    ❓ ${field}: Column not found or error checking`);
        }
      }
      
      // Show a sample record to verify data structure
      const sampleResult = await client.query(`SELECT * FROM ${table.name} LIMIT 1`);
      if (sampleResult.rows.length > 0) {
        const sample = sampleResult.rows[0];
        console.log(`  📝 Sample record ID ${sample.id}:`);
        Object.keys(sample).forEach(key => {
          const value = sample[key];
          if (value !== null && value !== '') {
            const displayValue = typeof value === 'string' && value.length > 50 
              ? value.substring(0, 50) + '...' 
              : value;
            console.log(`    • ${key}: ${displayValue}`);
          }
        });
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

function getImportantFields(tableName) {
  switch (tableName) {
    case '__person':
      return ['first_name', 'last_name', 'biography', 'image_url', 'birth_date', 'profession', 'qualification'];
    case '__institution':
      return ['name', 'description', 'address', 'city', 'phone', 'email', 'image_url'];
    case '__production':
      return ['title', 'description', 'premiere_date', 'venue', 'director', 'synopsis'];
    case '__work':
      return ['title', 'description', 'author', 'publication_year', 'genre'];
    default:
      return [];
  }
}

checkDatabaseData().catch(console.error);
