// Quick script to check AI settings in database
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  user: process.env.DB_USER || 'aadmin', 
  password: process.env.DB_PASSWORD || 'Parolamea123@',
  database: process.env.DB_NAME || 'performing_arts',
  port: process.env.DB_PORT || 5432,
  ssl: { rejectUnauthorized: false, require: true }
});

async function checkAISettings() {
  try {
    const result = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    
    if (result.rows.length === 0) {
      console.log('❌ No AI settings found in database');
      return;
    }
    
    const settings = result.rows[0];
    
    console.log('\n🤖 AI Settings Status Check');
    console.log('============================');
    console.log(`🔧 General AI:   ${settings.enabled ? '✅ ENABLED' : '❌ DISABLED'}`);
    console.log(`💬 Chat AI:      ${settings.chat_enabled ? '✅ ENABLED' : '❌ DISABLED'}`);
    console.log(`📄 Page AI:      ${settings.page_enabled ? '✅ ENABLED' : '❌ DISABLED'}`);
    console.log(`🔍 Search AI:    ${settings.search_enabled ? '✅ ENABLED' : '❌ DISABLED'}`);
    console.log(`⏰ Last updated: ${new Date(settings.updated_at).toLocaleString('ro-RO')}`);
    console.log(`🏷️  Model:        ${settings.model}`);
    console.log(`🎛️  Max tokens:   ${settings.max_tokens}`);
    console.log(`🌡️  Temperature:  ${settings.temperature}`);
    
    console.log('\n📋 Test Instructions:');
    console.log('1. Go to http://localhost:3002/admin');
    console.log('2. Click on "AI Management"');
    console.log('3. Toggle any AI feature');
    console.log('4. Run this script again: node check-ai-settings.js');
    console.log('5. Restart both frontend and backend');
    console.log('6. Check again to confirm persistence\n');
    
  } catch (error) {
    console.error('❌ Database Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkAISettings();
