// Script to clean up duplicate image associations
// Removes incorrect associations of "mirela-popescu-site" from persons other than ID 1689

const { Pool } = require('pg');
require('dotenv').config({ path: require('path').join(__dirname, '../server/.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'star_database',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'admin',
});

async function cleanupDuplicateImageAssociations() {
  const client = await pool.connect();
  
  try {
    console.log('🔍 Starting cleanup of duplicate image associations...\n');
    
    // Step 1: Find the image_id for "mirela-popescu-site"
    console.log('📸 Step 1: Finding image ID for "mirela-popescu-site"...');
    const imageQuery = `
      SELECT id, filename_download 
      FROM directus_files 
      WHERE filename_download ILIKE '%mirela-popescu-site%'
      OR filename_download ILIKE '%mirela%popescu%'
      ORDER BY id
      LIMIT 10
    `;
    
    const imageResult = await client.query(imageQuery);
    console.log(`   Found ${imageResult.rows.length} images matching "mirela-popescu":`);
    imageResult.rows.forEach(img => {
      console.log(`   - ID: ${img.id}, Filename: ${img.filename_download}`);
    });
    
    if (imageResult.rows.length === 0) {
      console.log('❌ No image found matching "mirela-popescu-site". Exiting.');
      return;
    }
    
    // Use the first matching image (or you can select specific one)
    const targetImageId = imageResult.rows[0].id;
    console.log(`\n✅ Using image ID: ${targetImageId} (${imageResult.rows[0].filename_download})\n`);
    
    // Step 2: Find all persons associated with this image
    console.log('👥 Step 2: Finding all persons associated with this image...');
    const personsQuery = `
      SELECT pi.id, pi.person_id, pi.image_id, p.first_name, p.last_name
      FROM __person_image pi
      LEFT JOIN persons p ON p.id = pi.person_id
      WHERE pi.image_id::text = $1
      ORDER BY pi.person_id
    `;
    
    const personsResult = await client.query(personsQuery, [targetImageId]);
    console.log(`   Found ${personsResult.rows.length} associations:\n`);
    
    const correctPersonId = 1689;
    const incorrectAssociations = [];
    
    personsResult.rows.forEach(assoc => {
      const isCorrect = assoc.person_id === correctPersonId;
      console.log(`   ${isCorrect ? '✅' : '❌'} Person ID: ${assoc.person_id} (${assoc.first_name} ${assoc.last_name}) - Association ID: ${assoc.id}`);
      
      if (!isCorrect) {
        incorrectAssociations.push(assoc);
      }
    });
    
    if (incorrectAssociations.length === 0) {
      console.log('\n✅ No incorrect associations found! Database is clean.');
      return;
    }
    
    console.log(`\n⚠️  Found ${incorrectAssociations.length} incorrect associations to remove.\n`);
    
    // Step 3: Confirm and delete incorrect associations
    console.log('🗑️  Step 3: Removing incorrect associations...');
    
    await client.query('BEGIN');
    
    for (const assoc of incorrectAssociations) {
      const deleteQuery = `
        DELETE FROM __person_image 
        WHERE id = $1
        RETURNING id, person_id, image_id
      `;
      
      const deleteResult = await client.query(deleteQuery, [assoc.id]);
      
      if (deleteResult.rowCount > 0) {
        console.log(`   ✅ Deleted association ID ${assoc.id} (Person ${assoc.person_id}: ${assoc.first_name} ${assoc.last_name})`);
      } else {
        console.log(`   ❌ Failed to delete association ID ${assoc.id}`);
      }
    }
    
    await client.query('COMMIT');
    
    console.log(`\n✅ Successfully removed ${incorrectAssociations.length} incorrect associations!`);
    
    // Step 4: Verify the cleanup
    console.log('\n📊 Step 4: Verifying cleanup...');
    const verifyQuery = `
      SELECT pi.id, pi.person_id, pi.image_id, p.first_name, p.last_name
      FROM __person_image pi
      LEFT JOIN persons p ON p.id = pi.person_id
      WHERE pi.image_id::text = $1
      ORDER BY pi.person_id
    `;
    
    const verifyResult = await client.query(verifyQuery, [targetImageId]);
    console.log(`   Remaining associations: ${verifyResult.rows.length}`);
    verifyResult.rows.forEach(assoc => {
      console.log(`   ✅ Person ID: ${assoc.person_id} (${assoc.first_name} ${assoc.last_name})`);
    });
    
    console.log('\n🎉 Cleanup completed successfully!');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error during cleanup:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the cleanup
cleanupDuplicateImageAssociations()
  .then(() => {
    console.log('\n✅ Script completed successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });
