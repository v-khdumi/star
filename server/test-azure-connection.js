// Simple connection test
const { Client } = require('pg');

const client = new Client({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'performing_arts',
  user: 'aadmin',
  password: 'Parolamea123@',
  ssl: { rejectUnauthorized: false }
});

async function testConnection() {
  try {
    console.log('Connecting to Azure PostgreSQL...');
    await client.connect();
    console.log('✅ Connected successfully!');
    
    const result = await client.query('SELECT version(), current_database()');
    console.log('Database info:', result.rows[0]);
    
    // List tables
    const tables = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('\nTables found:');
    tables.rows.forEach(row => console.log(`- ${row.table_name}`));
    
  } catch (error) {
    console.error('❌ Connection error:', error.message);
  } finally {
    await client.end();
  }
}

testConnection();
