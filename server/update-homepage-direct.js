const pool = require('./config/database');

async function updateHomepageSettings() {
  try {
    console.log('🏠 Updating homepage settings directly in database...');
    
    // First, let's see what's currently in the database
    const current = await pool.query('SELECT * FROM homepage_settings');
    console.log('Current data:', current.rows);
    
    // Update with correct image paths
    const result = await pool.query(`
      UPDATE homepage_settings 
      SET 
        hero_background_image = '/assets/images/production.png',
        logo_url = '/assets/images/logo_inp_directia_patrimoniului_digital.jpg',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
      RETURNING *
    `);
    
    console.log('✅ Updated homepage settings:', result.rows[0]);
    
    // Verify the update
    const verification = await pool.query('SELECT * FROM homepage_settings WHERE id = 1');
    console.log('✅ Verification - Current settings:', verification.rows[0]);
    
  } catch (error) {
    console.error('❌ Error updating homepage settings:', error);
  } finally {
    process.exit(0);
  }
}

updateHomepageSettings();
