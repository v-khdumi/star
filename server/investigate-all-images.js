const pool = require('./config/database');

async function investigateAllImages() {
  try {
    console.log('🔍 Investigating all mirela-popescu-site images...\n');

    // Find all matching images
    const imageQuery = `
      SELECT id, filename_download
      FROM directus_files
      WHERE filename_download ILIKE '%mirela-popescu-site%'
      ORDER BY id
    `;

    const imageResult = await pool.query(imageQuery);
    console.log(`✅ Found ${imageResult.rows.length} images:\n`);
    
    let totalAssociations = 0;
    let imageWithAssociations = null;
    
    for (const img of imageResult.rows) {
      console.log(`📸 Image ID: ${img.id}`);
      console.log(`   Filename: ${img.filename_download}`);

      // Check associations for each image
      const assocQuery = `
        SELECT pi.id, pi.person_id, p.first_name, p.last_name
        FROM __person_image pi
        LEFT JOIN __person p ON p.id = pi.person_id
        WHERE pi.image_id = $1
        ORDER BY pi.person_id
      `;

      const assocResult = await pool.query(assocQuery, [img.id]);     
      console.log(`   Associations: ${assocResult.rows.length}`);

      if (assocResult.rows.length > 0) {
        totalAssociations += assocResult.rows.length;
        imageWithAssociations = img.id;
        
        assocResult.rows.forEach(assoc => {
          console.log(`   ➜ Person ID: ${assoc.person_id} (${assoc.first_name} ${assoc.last_name})`);
        });
      }
      console.log('');
    }

    console.log('\n📊 Summary:');
    console.log(`   Total associations found: ${totalAssociations}`);
    
    if (totalAssociations > 1) {
      console.log(`   ⚠️  Image with multiple associations: ${imageWithAssociations}`);
      console.log(`   ✅ Correct person should be: ID 1689`);
    } else if (totalAssociations === 1) {
      console.log(`   ✅ Only one association found - this is correct!`);
    } else {
      console.log(`   ⚠️  No associations found - image may not be linked to any person!`);
    }

    await pool.end();
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

investigateAllImages();
