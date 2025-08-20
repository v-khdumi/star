const { Pool } = require('pg');

// Azure PostgreSQL Configuration
process.env.DATABASE_URL = 'postgresql://aadmin:Parolamea123%40@kha.postgres.database.azure.com:5432/?sslmode=require';
process.env.DB_HOST = 'kha.postgres.database.azure.com';
process.env.DB_PORT = '5432';
process.env.DB_NAME = '';
process.env.DB_USER = 'aadmin';
process.env.DB_PASSWORD = 'Parolamea123@';
process.env.DB_SSL = 'true';

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'performing_arts',
  password: process.env.DB_PASSWORD || 'admin123',
  port: process.env.DB_PORT || 5432,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function checkDatabaseInfo() {
  try {
    console.log('🔍 Checking database info...');
    
    // Check current database
    const dbQuery = 'SELECT current_database()';
    const dbResult = await pool.query(dbQuery);
    console.log(`📊 Connected to database: ${dbResult.rows[0].current_database}`);
    
    // Check for directus_files table
    const tableQuery = `
      SELECT 
        schemaname, 
        tablename, 
        tableowner 
      FROM pg_tables 
      WHERE tablename = 'directus_files'
    `;
    const tableResult = await pool.query(tableQuery);
    console.log(`📊 directus_files table exists: ${tableResult.rows.length > 0 ? 'YES' : 'NO'}`);
    
    if (tableResult.rows.length > 0) {
      console.log('📊 Table info:', tableResult.rows[0]);
      
      // Count rows
      const countResult = await pool.query('SELECT COUNT(*) FROM directus_files');
      console.log(`📊 Row count: ${countResult.rows[0].count}`);
    }
    
    // Check for all tables containing 'files' or 'image'
    const allTablesQuery = `
      SELECT 
        schemaname, 
        tablename 
      FROM pg_tables 
      WHERE tablename LIKE '%file%' 
         OR tablename LIKE '%image%'
      ORDER BY tablename
    `;
    const allTablesResult = await pool.query(allTablesQuery);
    console.log(`📊 Tables containing 'file' or 'image':`);
    allTablesResult.rows.forEach(table => {
      console.log(`   ${table.schemaname}.${table.tablename}`);
    });
    
    // Check for production image table
    const prodImageQuery = `
      SELECT COUNT(*) 
      FROM __production_image 
      WHERE production_id = 31078
    `;
    const prodImageResult = await pool.query(prodImageQuery);
    console.log(`📊 Images for production 31078: ${prodImageResult.rows[0].count}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkDatabaseInfo();
