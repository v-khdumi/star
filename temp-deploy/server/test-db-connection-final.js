const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://aadmin:REDACTED@kha.postgres.database.azure.com:5432/REDACTED2?sslmode=require'
});

async function testConnection() {
  try {
    console.log('Testing database connection...');
    const result = await pool.query('SELECT version()');
    console.log('✅ Connected! Database version:', result.rows[0].version);
    
    // Test tables
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name LIKE '__%%'
      LIMIT 5;
    `);
    console.log('Tables found:', tables.rows.map(r => r.table_name));
    
    // Test form_fields table
    const formFieldsExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'form_fields'
      );
    `);
    console.log('form_fields table exists:', formFieldsExists.rows[0].exists);
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
  } finally {
    await pool.end();
  }
}

testConnection();
