const { Pool } = require('pg');

// Azure PostgreSQL Configuration
const pool = new Pool({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'REDACTED2', // Based on .env
  user: 'aadmin',
  password: 'REDACTED',
  ssl: { rejectUnauthorized: false }
});

async function checkImageTables() {
  try {
    console.log('🔍 Checking image and gallery tables...');
    
    // Check current database
    const dbResult = await pool.query('SELECT current_database()');
    console.log(`📊 Connected to database: ${dbResult.rows[0].current_database}`);
    
    // List all tables
    const tablesResult = await pool.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename
    `);
    
    console.log(`📋 All tables (${tablesResult.rows.length}):`);
    tablesResult.rows.forEach(row => {
      console.log(`  - ${row.tablename}`);
    });
    
    // Look for image-related tables
    const imageTablesResult = await pool.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
        AND (tablename LIKE '%image%' OR tablename LIKE '%gallery%' OR tablename LIKE '%photo%')
      ORDER BY tablename
    `);
    
    console.log(`\n📷 Image-related tables (${imageTablesResult.rows.length}):`);
    imageTablesResult.rows.forEach(row => {
      console.log(`  - ${row.tablename}`);
    });
    
    // Check for any tables with BYTEA columns (for storing binary image data)
    const byteaColumnsResult = await pool.query(`
      SELECT table_name, column_name, data_type
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
        AND data_type = 'bytea'
      ORDER BY table_name, column_name
    `);
    
    console.log(`\n📊 Tables with BYTEA columns for binary data (${byteaColumnsResult.rows.length}):`);
    byteaColumnsResult.rows.forEach(row => {
      console.log(`  - ${row.table_name}.${row.column_name} (${row.data_type})`);
    });
    
    // Check some key tables
    const keyTables = ['__production', '__person', '__institution', '__work'];
    
    for (const tableName of keyTables) {
      try {
        const countResult = await pool.query(`SELECT COUNT(*) FROM ${tableName}`);
        console.log(`📊 ${tableName}: ${countResult.rows[0].count} records`);
      } catch (error) {
        console.log(`❌ ${tableName}: Table not found`);
      }
    }    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkImageTables();
