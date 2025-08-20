const { Pool } = require('pg');

async function listDatabases() {
  const pool = new Pool({
    host: 'kha.postgres.database.azure.com',
    port: 5432,
    database: 'postgres', // conectez la postgres pentru a vedea toate bazele de date
    user: 'aadmin',
    password: 'Parolamea123@',
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('🔍 Listing all databases...');
    
    const result = await pool.query('SELECT datname FROM pg_database WHERE datistemplate = false ORDER BY datname');
    
    console.log('📊 Available databases:');
    result.rows.forEach(db => {
      console.log(`   - ${db.datname}`);
    });
    
    // Test connection to both databases
    console.log('\n🔗 Testing connections...');
    
    // Test performing_arts
    try {
      const pool1 = new Pool({
        host: 'kha.postgres.database.azure.com',
        port: 5432,
        database: 'performing_arts',
        user: 'aadmin',
        password: 'Parolamea123@',
        ssl: { rejectUnauthorized: false }
      });
      
      const countResult1 = await pool1.query('SELECT COUNT(*) FROM directus_files');
      console.log(`✅ performing_arts: ${countResult1.rows[0].count} files in directus_files`);
      await pool1.end();
    } catch (error) {
      console.log(`❌ performing_arts: ${error.message}`);
    }
    
    // Test 
    try {
      const pool2 = new Pool({
        host: 'kha.postgres.database.azure.com',
        port: 5432,
        database: '',
        user: 'aadmin',
        password: 'Parolamea123@',
        ssl: { rejectUnauthorized: false }
      });
      
      const countResult2 = await pool2.query('SELECT COUNT(*) FROM directus_files');
      console.log(`✅ : ${countResult2.rows[0].count} files in directus_files`);
      await pool2.end();
    } catch (error) {
      console.log(`❌ : ${error.message}`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

listDatabases();
