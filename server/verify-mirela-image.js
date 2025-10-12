// Use the existing database pool from the config
const pool = require('./config/database');

async function verifyMirelaImage() {
  console.log('🔍 Verifying Mirela Popescu image association...\n');

  try {
    const targetImageId = 'ed8c1182-7bcd-4660-82eb-56a5445ee914';
    const targetPersonId = 1689;

    // Check the association
    const query = `
      SELECT 
        p.id as person_id,
        p.first_name,
        p.last_name,
        df.id as image_id,
        df.filename_download,
        pi.person_id,
        pi.image_id
      FROM __person_image pi
      JOIN __person p ON pi.person_id = p.id
      JOIN directus_files df ON pi.image_id::text = df.id::text
      WHERE pi.person_id = $1 AND pi.image_id = $2
    `;
    
    const result = await pool.query(query, [targetPersonId, targetImageId]);
    
    if (result.rows.length > 0) {
      const row = result.rows[0];
      const personName = `${row.first_name || ''} ${row.last_name || ''}`.trim();
      console.log('✅ Association EXISTS in database!');
      console.log(`\n📋 Details:`);
      console.log(`   Person: ${personName} (ID: ${row.person_id})`);
      console.log(`   Image: ${row.filename_download} (ID: ${row.image_id})`);
      console.log(`\n🎉 SUCCESS: Mirela Popescu is correctly associated with her image!`);
    } else {
      console.log('❌ Association NOT FOUND in database!');
      console.log(`   Looking for Person ID: ${targetPersonId}`);
      console.log(`   Looking for Image ID: ${targetImageId}`);
    }

  } catch (error) {
    console.error('\n❌ Error during verification:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
    console.log('\n✅ Database connection closed');
  }
}

// Run the verification
verifyMirelaImage();
