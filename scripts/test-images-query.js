// Test script to check if persons have images in database
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  user: process.env.DB_USER || 'aadmin',
  password: process.env.DB_PASSWORD || 'REDACTED',
  database: process.env.DB_NAME || 'REDACTED_v2',
  port: process.env.DB_PORT || 5432,
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: false,
    require: true
  } : false,
});

async function testImagesQuery() {
  try {
    console.log('🔍 Testing images query...\n');
    
    // Test 1: Count total persons
    const totalPersonsResult = await pool.query('SELECT COUNT(*) as count FROM __person');
    console.log(`📊 Total persons in database: ${totalPersonsResult.rows[0].count}`);
    
    // Test 2: Count person_image associations
    const personImageResult = await pool.query('SELECT COUNT(*) as count FROM __person_image');
    console.log(`📊 Total person-image associations: ${personImageResult.rows[0].count}`);
    
    // Test 3: Count persons with images (with binary data)
    const personsWithImagesQuery = `
      SELECT COUNT(DISTINCT p.id) as count
      FROM __person p
      INNER JOIN __person_image pi ON p.id = pi.person_id
      INNER JOIN directus_files f ON f.id::text = pi.image_id::text
      WHERE f.data IS NOT NULL AND length(f.data) > 0
    `;
    const personsWithImagesResult = await pool.query(personsWithImagesQuery);
    console.log(`📊 Persons with images (binary data): ${personsWithImagesResult.rows[0].count}`);
    
    // Test 4: Check sample persons with images
    const sampleQuery = `
      SELECT DISTINCT p.id, p.first_name, p.last_name, COUNT(pi.id) as image_count
      FROM __person p
      INNER JOIN __person_image pi ON p.id = pi.person_id
      INNER JOIN directus_files f ON f.id::text = pi.image_id::text
      WHERE f.data IS NOT NULL AND length(f.data) > 0
      GROUP BY p.id, p.first_name, p.last_name
      LIMIT 5
    `;
    const sampleResult = await pool.query(sampleQuery);
    console.log('\n📸 Sample persons with images:');
    sampleResult.rows.forEach(row => {
      console.log(`  - ${row.first_name} ${row.last_name} (ID: ${row.id}, Images: ${row.image_count})`);
    });
    
    // Test 5: Check if directus_files has data
    const filesWithDataQuery = `
      SELECT COUNT(*) as count 
      FROM directus_files 
      WHERE data IS NOT NULL AND length(data) > 0
    `;
    const filesWithDataResult = await pool.query(filesWithDataQuery);
    console.log(`\n📁 Files with binary data: ${filesWithDataResult.rows[0].count}`);
    
    // Test 6: Sample files
    const sampleFilesQuery = `
      SELECT id, filename_download, filesize, length(data) as data_length
      FROM directus_files
      WHERE data IS NOT NULL AND length(data) > 0
      LIMIT 5
    `;
    const sampleFilesResult = await pool.query(sampleFilesQuery);
    console.log('\n📁 Sample files with data:');
    sampleFilesResult.rows.forEach(row => {
      console.log(`  - ${row.filename_download} (ID: ${row.id}, Size: ${row.filesize}, Data length: ${row.data_length})`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

testImagesQuery();
