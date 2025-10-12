// Use the existing database pool from the config
const pool = require('./config/database');

async function restoreCorrectImageAssociation() {
  console.log('🔄 Restoring correct image association for Mirela Popescu...\n');

  try {
    console.log('✅ Connected to PostgreSQL database');

    const targetImageId = 'ed8c1182-7bcd-4660-82eb-56a5445ee914';
    const targetPersonId = 1689;    // Step 1: Verify the person exists
    console.log('\n👤 Step 1: Verifying Person ID 1689 exists...');
    const personQuery = `
      SELECT id, first_name, last_name 
      FROM __person 
      WHERE id = $1
    `;
    const personResult = await pool.query(personQuery, [targetPersonId]);
    
    if (personResult.rows.length === 0) {
      console.log('❌ Person ID 1689 not found in database!');
      return;
    }
    
    const personName = `${personResult.rows[0].first_name || ''} ${personResult.rows[0].last_name || ''}`.trim();
    console.log(`   ✅ Person found: ${personName} (ID: ${personResult.rows[0].id})`);

    // Step 2: Verify the image exists
    console.log('\n📸 Step 2: Verifying image exists...');
    const imageQuery = `
      SELECT id, filename_download 
      FROM directus_files 
      WHERE id = $1
    `;
    const imageResult = await pool.query(imageQuery, [targetImageId]);
    
    if (imageResult.rows.length === 0) {
      console.log('❌ Image not found in database!');
      return;
    }
    
    console.log(`   ✅ Image found: ${imageResult.rows[0].filename_download} (ID: ${imageResult.rows[0].id})`);

    // Step 3: Check if association already exists
    console.log('\n🔍 Step 3: Checking if association already exists...');
    const checkQuery = `
      SELECT person_id, image_id 
      FROM __person_image 
      WHERE person_id = $1 AND image_id = $2
    `;
    const checkResult = await pool.query(checkQuery, [targetPersonId, targetImageId]);
    
    if (checkResult.rows.length > 0) {
      console.log('   ⚠️  Association already exists! No need to insert.');
      return;
    }
    
    console.log('   ✅ No existing association found. Proceeding with insert...');

    // Step 4: Insert the correct association
    console.log('\n➕ Step 4: Inserting correct association...');
    const insertQuery = `
      INSERT INTO __person_image (person_id, image_id)
      VALUES ($1, $2)
      RETURNING person_id, image_id
    `;
    const insertResult = await pool.query(insertQuery, [targetPersonId, targetImageId]);
    
    console.log(`   ✅ Successfully inserted association:`);
    console.log(`      Person ID: ${insertResult.rows[0].person_id} (Mirela Popescu)`);
    console.log(`      Image ID: ${insertResult.rows[0].image_id} (mirela-popescu-site.jpg)`);    // Step 5: Verify the association was created
    console.log('\n📊 Step 5: Verifying association...');
    const verifyQuery = `
      SELECT p.id, p.first_name, p.last_name, df.filename_download
      FROM __person_image pi
      JOIN __person p ON pi.person_id = p.id
      JOIN directus_files df ON pi.image_id::text = df.id::text
      WHERE pi.person_id = $1 AND pi.image_id = $2
    `;
    const verifyResult = await pool.query(verifyQuery, [targetPersonId, targetImageId]);
    
    if (verifyResult.rows.length > 0) {
      const row = verifyResult.rows[0];
      const verifyName = `${row.first_name || ''} ${row.last_name || ''}`.trim();
      console.log(`   ✅ Association verified successfully!`);
      console.log(`      Person: ${verifyName} (ID: ${row.id})`);
      console.log(`      Image: ${row.filename_download}`);
    } else {
      console.log('   ❌ Association verification failed!');
    }

    console.log('\n🎉 Restoration completed successfully!');

  } catch (error) {
    console.error('\n❌ Error during restoration:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
    console.log('\n✅ Database connection closed');
  }
}

// Run the restoration
restoreCorrectImageAssociation();
