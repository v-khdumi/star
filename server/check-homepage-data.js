const pool = require('./config/database');

async function checkHomepageData() {
  try {
    console.log('🏠 Checking homepage_settings table...');
    
    // Check if table exists and what data it contains
    const result = await pool.query('SELECT * FROM homepage_settings ORDER BY id DESC LIMIT 1');
    
    if (result.rows.length === 0) {
      console.log('❌ No data in homepage_settings table');
    } else {
      console.log('✅ Current homepage_settings data:');
      console.log(JSON.stringify(result.rows[0], null, 2));
    }
    
    // Now update with correct images
    console.log('🔄 Updating homepage settings with correct images...');
    
    const updateResult = await pool.query(`
      UPDATE homepage_settings 
      SET 
        hero_background_image = '/assets/images/production.png',
        logo_url = '/assets/images/logo_inp_directia_patrimoniului_digital.jpg',
        updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `);
    
    if (updateResult.rows.length > 0) {
      console.log('✅ Homepage settings updated successfully:');
      console.log(JSON.stringify(updateResult.rows[0], null, 2));
    } else {
      console.log('❌ No rows updated');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkHomepageData();
