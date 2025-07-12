const pool = require('./config/database');

async function createAITable() {
  try {
    console.log('🚀 Creating AI settings table...');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ai_settings (
        id SERIAL PRIMARY KEY,
        enabled BOOLEAN DEFAULT true,
        max_tokens INTEGER DEFAULT 1500,
        temperature DECIMAL(3,2) DEFAULT 0.7,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_by UUID
      );
    `);

    // Insert default settings if none exist
    const checkResult = await pool.query('SELECT COUNT(*) FROM ai_settings');
    if (parseInt(checkResult.rows[0].count) === 0) {
      await pool.query('INSERT INTO ai_settings (enabled, max_tokens, temperature) VALUES (true, 1500, 0.7)');
      console.log('✅ Default AI settings inserted');
    }

    console.log('✅ AI settings table created successfully');

    // Check current settings
    const result = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    console.log('📋 Current AI settings:', result.rows[0]);

  } catch (error) {
    console.error('❌ Error creating AI table:', error);
  } finally {
    await pool.end();
  }
}

createAITable();
