const pool = require('./config/database');

async function checkAboutContentStructure() {
  try {
    console.log('🔍 Checking about_content table structure...');
    
    // Check if table exists
    const tableExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'about_content'
      );
    `);
    
    console.log('📋 Table exists:', tableExists.rows[0].exists);
    
    if (tableExists.rows[0].exists) {
      // Get column structure
      const result = await pool.query(`
        SELECT column_name, data_type, is_nullable 
        FROM information_schema.columns 
        WHERE table_name = 'about_content'
        ORDER BY ordinal_position
      `);
      
      console.log('📋 about_content table columns:');
      result.rows.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
      });
      
      // Check sample data
      console.log('\n🔍 Sample about_content data:');
      const sampleData = await pool.query('SELECT * FROM about_content LIMIT 1');
      if (sampleData.rows.length > 0) {
        console.log('Sample data columns:', Object.keys(sampleData.rows[0]));
        console.log('Sample data:', sampleData.rows[0]);
      } else {
        console.log('No data in about_content table');
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking about_content structure:', error);
  } finally {
    process.exit(0);
  }
}

checkAboutContentStructure();
