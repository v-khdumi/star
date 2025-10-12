// Script to clean up duplicate image associations
// Removes incorrect associations of "mirela-popescu-site" from persons other than ID 1689

const pool = require('./config/database');

async function cleanupDuplicateImageAssociations() {
  console.log('🔍 Starting cleanup of duplicate image associations...\n');
  
  try {
    // Step 1: Use the specific image ID that has 223 associations
    // This was identified by investigate-all-images.js
    const targetImageId = 'ed8c1182-7bcd-4660-82eb-56a5445ee914';
    console.log(`📸 Step 1: Targeting specific image ID: ${targetImageId}\n`);
    
    // Verify the image exists
    const imageQuery = `
      SELECT id, filename_download 
      FROM directus_files 
      WHERE id::text = $1
    `;
    
    const imageResult = await pool.query(imageQuery, [targetImageId]);
    
    if (imageResult.rows.length === 0) {
      console.log(`❌ Image ID ${targetImageId} not found. Exiting.`);
      process.exit(0);
    }
    
    console.log(`✅ Image found: ${imageResult.rows[0].filename_download}\n`);
      // Step 2: Find all persons associated with this image
    console.log('👥 Step 2: Finding all persons associated with this image...');
    const personsQuery = `
      SELECT pi.id, pi.person_id, pi.image_id, p.first_name, p.last_name
      FROM __person_image pi
      LEFT JOIN __person p ON p.id = pi.person_id
      WHERE pi.image_id::text = $1
      ORDER BY pi.person_id
    `;
    
    const personsResult = await pool.query(personsQuery, [targetImageId]);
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
      process.exit(0);
    }
    
    console.log(`\n⚠️  Found ${incorrectAssociations.length} incorrect associations to remove.\n`);
      // Step 3: Delete incorrect associations
    console.log('🗑️  Step 3: Removing incorrect associations...');
    
    for (const assoc of incorrectAssociations) {
      // Use composite key (person_id, image_id) since junction table doesn't have a single id column
      const deleteQuery = `
        DELETE FROM __person_image 
        WHERE person_id = $1 AND image_id::text = $2
        RETURNING person_id, image_id
      `;
      
      const deleteResult = await pool.query(deleteQuery, [assoc.person_id, targetImageId]);
      
      if (deleteResult.rowCount > 0) {
        console.log(`   ✅ Deleted association (Person ${assoc.person_id}: ${assoc.first_name} ${assoc.last_name})`);
      } else {
        console.log(`   ❌ Failed to delete association for Person ${assoc.person_id}`);
      }
    }
    
    console.log(`\n✅ Successfully removed ${incorrectAssociations.length} incorrect associations!`);
      // Step 4: Verify the cleanup
    console.log('\n📊 Step 4: Verifying cleanup...');
    const verifyQuery = `
      SELECT pi.id, pi.person_id, pi.image_id, p.first_name, p.last_name
      FROM __person_image pi
      LEFT JOIN __person p ON p.id = pi.person_id
      WHERE pi.image_id::text = $1
      ORDER BY pi.person_id
    `;
    
    const verifyResult = await pool.query(verifyQuery, [targetImageId]);
    console.log(`   Remaining associations: ${verifyResult.rows.length}`);
    verifyResult.rows.forEach(assoc => {
      console.log(`   ✅ Person ID: ${assoc.person_id} (${assoc.first_name} ${assoc.last_name})`);
    });
    
    console.log('\n🎉 Cleanup completed successfully!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  }
}

// Run the cleanup
cleanupDuplicateImageAssociations();
