const { Pool } = require('pg');
const pool = require('./config/database');

async function createHomepageSettingsTable() {
  try {
    console.log('🔍 Verificând tabelul homepage_settings...');
    
    // Check if table exists
    const checkResult = await pool.query(`
      SELECT * FROM homepage_settings LIMIT 1
    `);
    
    console.log('✅ Tabelul homepage_settings există deja, rows:', checkResult.rowCount);
    if (checkResult.rows.length > 0) {
      console.log('📋 Date existente:', checkResult.rows[0]);
    }
    
    await pool.end();
  } catch (error) {
    if (error.message.includes('does not exist')) {
      console.log('🔧 Tabelul nu există, îl creez...');
      
      try {
        // Create table
        await pool.query(`
          CREATE TABLE homepage_settings (
            id SERIAL PRIMARY KEY,
            hero_background_image VARCHAR(500) DEFAULT '/assets/images/production.png',
            recent_section_title VARCHAR(100) DEFAULT 'Date noi introduse',
            show_latest_items BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);
        
        console.log('✅ Tabelul homepage_settings a fost creat cu succes');
        
        // Insert default values
        const result = await pool.query(`
          INSERT INTO homepage_settings (hero_background_image, recent_section_title, show_latest_items) 
          VALUES ('/assets/images/production.png', 'Date noi introduse', true) 
          RETURNING *
        `);
        
        console.log('✅ Date implicite introduse:', result.rows[0]);
        await pool.end();
      } catch (createError) {
        console.error('❌ Eroare la crearea tabelului:', createError.message);
        await pool.end();
      }
    } else {
      console.error('❌ Eroare neașteptată:', error.message);
      await pool.end();
    }
  }
}

createHomepageSettingsTable();
