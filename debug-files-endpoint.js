const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'REDACTED',
  password: 'REDACTED',
  port: 5432,
});

async function testFileServing() {
  try {
    console.log('🔍 Testing file serving endpoint...');

    // Get a recent file ID
    const recentFileQuery = `
      SELECT id, filename_download, type, filesize, 
             CASE 
               WHEN data IS NOT NULL THEN 'HAS_DATA' 
               ELSE 'NO_DATA' 
             END as data_status
      FROM directus_files 
      ORDER BY created_on DESC 
      LIMIT 5
    `;
    
    const recentFiles = await pool.query(recentFileQuery);
    
    console.log('📁 Recent files in database:');
    recentFiles.rows.forEach((file, i) => {
      console.log(`${i + 1}. ${file.id}`);
      console.log(`   Filename: ${file.filename_download}`);
      console.log(`   Type: ${file.type}`);
      console.log(`   Size: ${file.filesize} bytes`);
      console.log(`   Data: ${file.data_status}`);
      console.log('');
    });

    // Test specific file
    if (recentFiles.rows.length > 0) {
      const testFileId = recentFiles.rows[0].id;
      console.log(`🧪 Testing file ID: ${testFileId}`);
      
      const fileQuery = `
        SELECT id, filename_download, title, type, filesize, 
               LENGTH(data) as data_length,
               CASE 
                 WHEN data IS NOT NULL THEN 'HAS_DATA' 
                 ELSE 'NO_DATA' 
               END as data_status
        FROM directus_files
        WHERE id = $1
      `;
      
      const fileResult = await pool.query(fileQuery, [testFileId]);
      
      if (fileResult.rows.length > 0) {
        const file = fileResult.rows[0];
        console.log('✅ File details:');
        console.log('   ID:', file.id);
        console.log('   Filename:', file.filename_download);
        console.log('   Type:', file.type);
        console.log('   Size:', file.filesize);
        console.log('   Data Length:', file.data_length);
        console.log('   Data Status:', file.data_status);
        
        console.log('\n🌐 Test this URL in browser:');
        console.log(`   http://localhost:3002/api/files/${testFileId}`);
      }
    }
    
    await pool.end();
  } catch (error) {
    console.error('❌ Error:', error);
    await pool.end();
  }
}

testFileServing();
