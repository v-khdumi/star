const { Pool } = require('pg');

// Database configuration
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://aadmin:Parolamea123%40@kha.postgres.database.azure.com:5432/performing_arts?sslmode=require'
});

async function updateHomepageSettings() {
  console.log('🏠 Updating homepage settings with correct image paths...');
  
  try {
    // Connect to database
    await pool.connect();
    console.log('✅ Connected to PostgreSQL database: performing_arts');

    // Update with correct image paths
    const updateQuery = `
      UPDATE homepage_settings 
      SET 
        hero_background_image = '/assets/images/production.png',
        logo_url = '/assets/images/logo_inp_directia_patrimoniului_digital.jpg',
        updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `;

    const result = await pool.query(updateQuery);
    
    if (result.rows.length > 0) {
      console.log('✅ Homepage settings updated successfully:', result.rows[0]);
    } else {
      console.log('❌ No settings found to update');
    }

  } catch (error) {
    console.error('❌ Error updating homepage settings:', error);
  } finally {
    await pool.end();
  }
}

updateHomepageSettings();
