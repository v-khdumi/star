const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'REDACTED',
  password: 'REDACTED',
  port: 5432,
});

async function checkGallery() {
  try {
    console.log('🔍 Checking gallery images for institution 84...');

    const result = await pool.query(`
      SELECT 
        ii.id as association_id,
        ii.image_id,
        ii.title,
        ii.description,
        ii.position,
        ii.rank,
        df.filename_download,
        df.type
      FROM __institution_image ii
      LEFT JOIN directus_files df ON ii.image_id = df.id::text
      WHERE ii.institution_id = 84
      ORDER BY ii.position ASC, ii.rank ASC, ii.id ASC
    `);

    console.log('📊 Gallery query results:');
    console.log('Total rows:', result.rows.length);
    
    if (result.rows.length === 0) {
      console.log('⚠️ No images found in __institution_image for institution 84');
    } else {
      result.rows.forEach((row, i) => {
        console.log(`Row ${i + 1}:`, {
          association_id: row.association_id,
          image_id: row.image_id,
          title: row.title,
          filename: row.filename_download,
          type: row.type
        });
      });
    }

    // Check if there are recent uploads
    console.log('\n🔍 Checking recent directus_files uploads...');
    const recentFiles = await pool.query(`
      SELECT id, filename_download, filename_disk, uploaded_on, type
      FROM directus_files 
      ORDER BY uploaded_on DESC 
      LIMIT 10
    `);

    console.log('Recent files:', recentFiles.rows.length);
    recentFiles.rows.forEach((file, i) => {
      console.log(`File ${i + 1}:`, {
        id: file.id,
        filename_download: file.filename_download,
        filename_disk: file.filename_disk,
        uploaded_on: file.uploaded_on,
        type: file.type
      });
    });

    await pool.end();
  } catch (error) {
    console.error('❌ Error:', error);
    await pool.end();
  }
}

checkGallery();
