const pool = require('./config/database');

async function initializeHomepageSettings() {
  try {
    console.log('🏠 Initializing homepage settings...');
    
    // Create table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS homepage_settings (
        id SERIAL PRIMARY KEY,
        hero_background_image VARCHAR(500),
        logo_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log('✅ Homepage settings table created/verified');
    
    // Check if settings exist
    const result = await pool.query('SELECT * FROM homepage_settings WHERE id = 1');
    
    if (result.rows.length === 0) {
      console.log('🔄 Creating default homepage settings...');
      
      // Insert default settings with actual images
      const insertResult = await pool.query(`
        INSERT INTO homepage_settings (id, hero_background_image, logo_url, created_at, updated_at) 
        VALUES (1, $1, $2, NOW(), NOW()) 
        RETURNING *
      `, [
        '/assets/images/production.png', // Default hero background
        '/assets/images/logo_inp_directia_patrimoniului_digital.jpg' // Current header logo
      ]);
      
      console.log('✅ Default homepage settings created:', insertResult.rows[0]);
    } else {
      console.log('✅ Homepage settings already exist:', result.rows[0]);
      
      // Update existing settings if they're null
      if (!result.rows[0].hero_background_image || !result.rows[0].logo_url) {
        console.log('🔄 Updating null settings with defaults...');
        
        const updateResult = await pool.query(`
          UPDATE homepage_settings 
          SET 
            hero_background_image = COALESCE(hero_background_image, $1),
            logo_url = COALESCE(logo_url, $2),
            updated_at = NOW()
          WHERE id = 1
          RETURNING *
        `, [
          '/assets/images/production.png',
          '/assets/images/logo_inp_directia_patrimoniului_digital.jpg'
        ]);
        
        console.log('✅ Homepage settings updated:', updateResult.rows[0]);
      }
    }
    
  } catch (error) {
    console.error('❌ Error initializing homepage settings:', error);
  } finally {
    process.exit(0);
  }
}

initializeHomepageSettings();
