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

async function checkFileData() {
  try {
    console.log('🔍 Starting binary data check...');
    
    // Test connection first
    console.log('🔗 Testing database connection...');
    await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');
    
    console.log('🔍 Checking binary data in directus_files...');
    
    // First check if table exists and count rows
    const countQuery = 'SELECT COUNT(*) FROM directus_files';
    const countResult = await pool.query(countQuery);
    console.log(`📊 Total files in directus_files: ${countResult.rows[0].count}`);
    
    // Check a few specific files for binary data
    const query = `
      SELECT 
        id, 
        filename_download, 
        type, 
        filesize,
        CASE 
          WHEN data IS NULL THEN 'NO DATA'
          WHEN LENGTH(data) = 0 THEN 'EMPTY DATA'
          ELSE CONCAT('HAS DATA (', LENGTH(data), ' bytes)')
        END as data_status
      FROM directus_files 
      WHERE type LIKE 'image/%' 
      ORDER BY id 
      LIMIT 10
    `;
    
    console.log('🔍 Executing query...');
    const result = await pool.query(query);
    console.log(`📊 Found ${result.rows.length} image files:`);
    
    result.rows.forEach((file, index) => {
      console.log(`   ${index + 1}. ${file.id}: ${file.filename_download || 'no name'} - ${file.data_status}`);
    });
    
    // Also check for any files with data
    const hasDataQuery = `
      SELECT COUNT(*) as count 
      FROM directus_files 
      WHERE data IS NOT NULL AND LENGTH(data) > 0
    `;
    const hasDataResult = await pool.query(hasDataQuery);
    console.log(`📊 Files with actual binary data: ${hasDataResult.rows[0].count}`);
    
    console.log('✅ Check complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('❌ Stack:', error.stack);
  } finally {
    console.log('🔚 Closing database connection...');
    await pool.end();
    console.log('✅ Connection closed');
  }
}

checkFileData();
