const pool = require('./config/database');

async function checkAndUpdateHomepage() {
  try {
    console.log('🔍 Checking homepage_settings table...');
    
    // Check current data
    const currentData = await pool.query('SELECT * FROM homepage_settings WHERE id = 1');
    console.log('📊 Current data:', currentData.rows[0]);
    
    // Update with correct images
    const updateResult = await pool.query(`
      UPDATE homepage_settings 
      SET 
        hero_background_image = '/assets/images/production.png',
        logo_url = '/assets/images/logo_inp_directia_patrimoniului_digital.jpg',
        updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `);
    
    console.log('✅ Updated data:', updateResult.rows[0]);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkAndUpdateHomepage();
