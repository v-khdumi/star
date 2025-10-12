const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'REDACTED_v2',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD
});

async function verify() {
  try {
    console.log('🔍 Checking image association for Person 1689...\n');
    
    const result = await pool.query(`
      SELECT p.id, p.name, df.filename_download
      FROM __person_image pi
      JOIN __person p ON pi.person_id = p.id
      JOIN directus_files df ON pi.image_id = df.id
      WHERE pi.person_id = 1689
    `);
    
    console.log(`Found ${result.rowCount} association(s) for Person 1689:\n`);
    
    if (result.rows.length > 0) {
      result.rows.forEach(row => {
        console.log(`✅ Person: ${row.name} (ID: ${row.id})`);
        console.log(`   Image: ${row.filename_download}\n`);
      });
    } else {
      console.log('❌ No associations found for Person 1689');
    }
    
    await pool.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

verify();
