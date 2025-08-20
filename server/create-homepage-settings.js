const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// PostgreSQL connection configuration
const pool = new Pool({
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  user: process.env.DB_USER || 'aadmin',
  password: process.env.DB_PASSWORD || 'Parolamea123@',
  database: process.env.DB_NAME || 'performing_arts',
  port: process.env.DB_PORT || 5432,
  ssl: {
    rejectUnauthorized: false,
    require: true
  }
});

async function createHomepageSettings() {
  try {
    console.log('🔍 Creating homepage settings table...');
    
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS homepage_settings (
        id SERIAL PRIMARY KEY,
        setting_key VARCHAR(100) UNIQUE NOT NULL,
        setting_value TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_by INTEGER REFERENCES __users(id)
      );
    `;
    
    await pool.query(createTableSQL);
    console.log('✅ Table homepage_settings created successfully');
    
    const insertDefaultsSQL = `
      INSERT INTO homepage_settings (setting_key, setting_value) VALUES
        ('hero_background_image', '/assets/images/production.png'),
        ('hero_background_opacity', '0.25'), 
        ('hero_background_blend_mode', 'soft-light'),
        ('recent_section_title', 'Premiere recente')
      ON CONFLICT (setting_key) DO NOTHING;
    `;
    
    await pool.query(insertDefaultsSQL);
    console.log('✅ Default homepage settings inserted');
    
    const createIndexSQL = `
      CREATE INDEX IF NOT EXISTS idx_homepage_settings_key ON homepage_settings(setting_key);
    `;
    
    await pool.query(createIndexSQL);
    console.log('✅ Index created on homepage_settings');
    
    // Verify the data
    const verifyResult = await pool.query('SELECT * FROM homepage_settings ORDER BY setting_key');
    console.log('📊 Current homepage settings:');
    verifyResult.rows.forEach(row => {
      console.log(`  ${row.setting_key}: ${row.setting_value}`);
    });
    
  } catch (error) {
    console.error('❌ Error creating homepage settings:', error.message);
  } finally {
    await pool.end();
  }
}

createHomepageSettings();
