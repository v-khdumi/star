const { Pool } = require('pg');

// Check both databases
const pools = {
  performing_arts: new Pool({
    host: 'kha.postgres.database.azure.com',
    port: 5432,
    database: 'performing_arts',
    user: 'aadmin',
    password: 'Parolamea123@',
    ssl: { rejectUnauthorized: false }
  }),
  : new Pool({
    host: 'kha.postgres.database.azure.com',
    port: 5432,
    database: '',
    user: 'aadmin',
    password: 'Parolamea123@',
    ssl: { rejectUnauthorized: false }
  })
};

async function compareDatabases() {
  try {
    console.log('🔍 Comparing both databases...\n');
    
    for (const [dbName, pool] of Object.entries(pools)) {
      console.log(`📊 Database: ${dbName}`);
      console.log('='.repeat(40));
      
      const keyTables = ['__production', '__person', '__institution', '__work'];
      
      for (const tableName of keyTables) {
        try {
          const countResult = await pool.query(`SELECT COUNT(*) FROM ${tableName}`);
          console.log(`  ${tableName}: ${countResult.rows[0].count} records`);
        } catch (error) {
          console.log(`  ${tableName}: Table not found`);
        }
      }
      
      // Check for production 31078 specifically
      try {
        const prodResult = await pool.query('SELECT title FROM __production WHERE id = 31078');
        if (prodResult.rows.length > 0) {
          console.log(`  ✅ Production 31078: "${prodResult.rows[0].title}"`);
          
          // Check for images for this production
          const imageResult = await pool.query('SELECT COUNT(*) FROM __production_image WHERE production_id = 31078');
          console.log(`  📷 Images for production 31078: ${imageResult.rows[0].count}`);
        } else {
          console.log(`  ❌ Production 31078: Not found`);
        }
      } catch (error) {
        console.log(`  ❌ Production 31078: Error - ${error.message}`);
      }
      
      console.log('');
    }
    
    console.log('💡 SOLUTION:');
    console.log('Backend is using  but data is in performing_arts');
    console.log('Need to either:');
    console.log('1. Change backend to use performing_arts database');
    console.log('2. Migrate data from performing_arts to ');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    for (const pool of Object.values(pools)) {
      await pool.end();
    }
  }
}

compareDatabases();
