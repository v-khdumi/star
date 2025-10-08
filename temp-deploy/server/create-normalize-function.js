// Script to create the normalize_text function in PostgreSQL
const pool = require('./config/database');
const fs = require('fs');
const path = require('path');

async function createNormalizeTextFunction() {
  try {
    console.log('🔧 Creating normalize_text function in PostgreSQL...');
    
    // Read the SQL migration file
    const sqlPath = path.join(__dirname, 'migrations', '004_create_normalize_text_function.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    // Execute the SQL
    await pool.query(sql);
    
    console.log('✅ normalize_text function created successfully!');
    
    // Test the function
    const testResult = await pool.query("SELECT normalize_text('Încercăm să normalizăm această propoziție cu diacritice: ăâîșțĂÂÎȘȚ') as normalized");
    console.log('🧪 Test result:', testResult.rows[0].normalized);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating normalize_text function:', error);
    process.exit(1);
  }
}

createNormalizeTextFunction();
