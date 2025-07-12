// Create normalize_text function in PostgreSQL database
// This script adds a function that normalizes text by removing diacritics
// Run with: node setup-normalize-function.js

const pool = require('./config/database');
const fs = require('fs');
const path = require('path');

// Helper to log to console and file
function log(message) {
  console.log(message);
  fs.appendFileSync(path.join(__dirname, 'normalize-function-log.txt'), message + '\n');
}

async function setupNormalizeFunction() {  try {
    log('📝 Creating normalize_text function in database...');
    
    // Create the function that normalizes text by removing diacritics
    const createFunctionQuery = `
      CREATE OR REPLACE FUNCTION normalize_text(input_text TEXT)
      RETURNS TEXT AS $$
      BEGIN
        -- Convert to lowercase
        input_text := LOWER(input_text);
        
        -- Replace Romanian specific characters
        input_text := TRANSLATE(input_text, 'ăâîșțĂÂÎȘȚ', 'aaistAAIST');
        
        -- Remove other diacritics using standard PostgreSQL function
        input_text := UNACCENT(input_text);
        
        RETURN input_text;
      EXCEPTION
        WHEN OTHERS THEN
          -- If UNACCENT extension is not available, use simpler replacement
          RETURN LOWER(TRANSLATE(input_text, 'ăâîșțĂÂÎȘȚ', 'aaistAAIST'));
      END;
      $$ LANGUAGE plpgsql IMMUTABLE;
    `;

    // Try to create the UNACCENT extension first (might require superuser privileges)
    try {
      await pool.query('CREATE EXTENSION IF NOT EXISTS unaccent;');
      log('✅ UNACCENT extension created or already exists');
    } catch (extensionError) {
      log('⚠️ Could not create UNACCENT extension. Will use basic translation instead.');
      log('   Error: ' + extensionError.message);
    }    // Create the normalize_text function
    await pool.query(createFunctionQuery);
    log('✅ normalize_text function created successfully');
    
    // Test the function to make sure it works
    const testResult = await pool.query("SELECT normalize_text('Ion Creangă') as normalized");
    log(`🧪 Test result: 'Ion Creangă' -> '${testResult.rows[0].normalized}'`);
    
    log('✅ Setup completed successfully');
  } catch (error) {
    log('❌ Error setting up normalize_text function: ' + error.message);
    log(error.stack);
    
    // Fallback to simpler function if the first attempt fails
    try {
      log('🔄 Attempting to create simplified normalize_text function...');
      
      const simpleFunctionQuery = `
        CREATE OR REPLACE FUNCTION normalize_text(input_text TEXT)
        RETURNS TEXT AS $$
        BEGIN
          RETURN LOWER(TRANSLATE(input_text, 'ăâîșțĂÂÎȘȚ', 'aaistAAIST'));
        END;
        $$ LANGUAGE plpgsql IMMUTABLE;
      `;
      
      await pool.query(simpleFunctionQuery);
      log('✅ Simplified normalize_text function created successfully');
      
      // Test the function
      const testResult = await pool.query("SELECT normalize_text('Ion Creangă') as normalized");
      log(`🧪 Test result: 'Ion Creangă' -> '${testResult.rows[0].normalized}'`);
    } catch (fallbackError) {
      log('❌ Fallback also failed: ' + fallbackError.message);
      log(fallbackError.stack);
    }  } finally {
    // Close the pool
    await pool.end();
    log('🔌 Database connection closed');
  }
}

// Run the setup
setupNormalizeFunction();
