const { Pool } = require('pg');

async function listDatabases() {
  const pool = new Pool({
    host: 'kha.postgres.database.azure.com',
    port: 5432,
    database: 'postgres', // conectez la postgres pentru a vedea toate bazele de date
    user: 'aadmin',
    password: 'REDACTED',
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
    
    // Test REDACTED
    try {
      const pool1 = new Pool({
        host: 'kha.postgres.database.azure.com',
        port: 5432,
        database: 'REDACTED',
        user: 'aadmin',
        password: 'REDACTED',
        ssl: { rejectUnauthorized: false }
      });
      
      const countResult1 = await pool1.query('SELECT COUNT(*) FROM directus_files');
      console.log(`✅ REDACTED: ${countResult1.rows[0].count} files in directus_files`);
      await pool1.end();
    } catch (error) {
      console.log(`❌ REDACTED: ${error.message}`);
    }
    
    // Test REDACTED2
    try {
      const pool2 = new Pool({
        host: 'kha.postgres.database.azure.com',
        port: 5432,
        database: 'REDACTED2',
        user: 'aadmin',
        password: 'REDACTED',
        ssl: { rejectUnauthorized: false }
      });
      
      const countResult2 = await pool2.query('SELECT COUNT(*) FROM directus_files');
      console.log(`✅ REDACTED2: ${countResult2.rows[0].count} files in directus_files`);
      await pool2.end();
    } catch (error) {
      console.log(`❌ REDACTED2: ${error.message}`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

listDatabases();
