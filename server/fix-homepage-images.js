const pool = require('./config/database');

async function fixHomepageImages() {
  try {
    console.log('🔧 Fixing homepage images with correct default paths...');
    
    const result = await pool.query(`
      UPDATE homepage_settings 
      SET 
        hero_background_image = '/assets/images/production.png',
        logo_url = '/assets/images/logo_inp_directia_patrimoniului_digital.jpg',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
      RETURNING *
    `);

    if (result.rows.length > 0) {
      console.log('✅ Homepage images updated successfully:');
      console.log(result.rows[0]);
    } else {
      console.log('⚠️ No homepage settings found to update');
    }

  } catch (error) {
    console.error('❌ Error fixing homepage images:', error);
  } finally {
    process.exit(0);
  }
}

fixHomepageImages();
