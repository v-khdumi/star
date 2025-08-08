const pool = require('./config/database');

console.log('🚀 Starting AI settings check script...');

async function checkAndCreateAISettings() {
  try {
    console.log('🔍 Checking ai_settings table...');
    
    // Check if ai_settings table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'ai_settings'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('📦 Creating ai_settings table...');
      await pool.query(`
        CREATE TABLE ai_settings (
          id SERIAL PRIMARY KEY,
          enabled BOOLEAN DEFAULT true,
          max_tokens INTEGER DEFAULT 1500,
          temperature DECIMAL(3,2) DEFAULT 0.7,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_by INTEGER REFERENCES directus_users(id)
        );
      `);
      console.log('✅ ai_settings table created');
    } else {
      console.log('✅ ai_settings table exists');
    }

    // Check if there are any settings rows
    const countResult = await pool.query('SELECT COUNT(*) FROM ai_settings');
    const count = parseInt(countResult.rows[0].count);

    if (count === 0) {
      console.log('📝 Inserting default AI settings...');
      await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature)
        VALUES (true, 1500, 0.7)
      `);
      console.log('✅ Default AI settings inserted');
    } else {
      console.log(`✅ AI settings rows exist: ${count}`);
    }

    // Show current settings
    const settings = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    console.log('🔧 Current AI settings:', settings.rows[0]);

    console.log('🎉 AI settings check completed successfully!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    process.exit(0);
  }
}

checkAndCreateAISettings();
