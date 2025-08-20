const pool = require('./config/database');

console.log('🚀 Starting AI settings table update...');

async function updateAISettingsTable() {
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
      console.log('📝 Creating ai_settings table...');
      await pool.query(`
        CREATE TABLE ai_settings (
          id SERIAL PRIMARY KEY,
          enabled BOOLEAN DEFAULT true,
          max_tokens INTEGER DEFAULT 1500,
          temperature DECIMAL(3,2) DEFAULT 0.7,
          chat_enabled BOOLEAN DEFAULT true,
          page_enabled BOOLEAN DEFAULT true,
          search_enabled BOOLEAN DEFAULT true,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_by INTEGER REFERENCES __users(id)
        );
      `);
      
      // Insert default settings
      await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature, chat_enabled, page_enabled, search_enabled)
        VALUES (true, 1500, 0.7, true, true, true)
      `);
      console.log('✅ ai_settings table created with default values');
    } else {
      console.log('✅ ai_settings table exists');
      
      // Add new columns if they don't exist
      try {
        console.log('📝 Adding new granular control columns...');
        await pool.query('ALTER TABLE ai_settings ADD COLUMN IF NOT EXISTS chat_enabled BOOLEAN DEFAULT true');
        await pool.query('ALTER TABLE ai_settings ADD COLUMN IF NOT EXISTS page_enabled BOOLEAN DEFAULT true');  
        await pool.query('ALTER TABLE ai_settings ADD COLUMN IF NOT EXISTS search_enabled BOOLEAN DEFAULT true');
        console.log('✅ Granular control columns added successfully');
      } catch (alterError) {
        console.log('ℹ️ Some columns might already exist:', alterError.message);
      }
    }

    // Check if there are any settings rows
    const countResult = await pool.query('SELECT COUNT(*) FROM ai_settings');
    const count = parseInt(countResult.rows[0].count);

    if (count === 0) {
      console.log('📝 Inserting default AI settings...');
      await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature, chat_enabled, page_enabled, search_enabled)
        VALUES (true, 1500, 0.7, true, true, true)
      `);
      console.log('✅ Default AI settings inserted');
    } else {
      console.log(`✅ AI settings rows exist: ${count}`);
      
      // Update existing rows to have granular control enabled by default if they're null
      await pool.query(`
        UPDATE ai_settings 
        SET 
          chat_enabled = COALESCE(chat_enabled, true),
          page_enabled = COALESCE(page_enabled, true),
          search_enabled = COALESCE(search_enabled, true),
          updated_at = CURRENT_TIMESTAMP
        WHERE chat_enabled IS NULL OR page_enabled IS NULL OR search_enabled IS NULL
      `);
      console.log('✅ Updated existing settings with granular controls');
    }

    // Show current settings
    const settings = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    console.log('🔧 Current AI settings:', settings.rows[0]);

    console.log('🎉 AI settings table update completed successfully!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    process.exit(0);
  }
}

updateAISettingsTable();
