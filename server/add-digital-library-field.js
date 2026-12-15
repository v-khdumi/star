const pool = require('./config/database');

(async () => {
  try {
    console.log('🗄️ Adding digital_library_url field to configured database tables...\n');
    
    // Add digital_library_url column to all relevant tables
    const tables = ['__institution', '__person', '__production', '__work'];
    
    for (const table of tables) {
      try {
        console.log(`Adding digital_library_url to ${table}...`);
          // Add the column if it doesn't exist
        await pool.query(`
          ALTER TABLE ${table} 
          ADD COLUMN IF NOT EXISTS digital_library_url TEXT
        `);
        
        console.log(`✅ Successfully added digital_library_url to ${table}`);
      } catch (error) {
        console.error(`❌ Error adding to ${table}:`, error.message);
      }
    }
    
    console.log('\n🎉 Digital library URL field added to all forms!');
    console.log('The field will be available for:');
    console.log('- Institution forms (institutii)');
    console.log('- Person forms (persoane)');
    console.log('- Production forms (spectacole)');
    console.log('- Work forms (lucrari)');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
})();
