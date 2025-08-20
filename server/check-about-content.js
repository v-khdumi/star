const pool = require('./config/database');

async function checkAboutContent() {
  try {
    console.log('📋 about_content table structure:');
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'about_content' 
      ORDER BY ordinal_position
    `);
    
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

checkAboutContent();
