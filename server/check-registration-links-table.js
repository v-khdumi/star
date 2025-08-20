const pool = require('./config/database');

async function checkRegistrationLinksTable() {
  try {
    console.log('🔍 Checking registration_links table structure...');
    
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'registration_links'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 registration_links columns:');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });
    
    // Check if there's any data
    const dataCount = await pool.query('SELECT COUNT(*) FROM registration_links');
    console.log(`📊 Rows in registration_links: ${dataCount.rows[0].count}`);
    
    if (parseInt(dataCount.rows[0].count) > 0) {
      const sampleData = await pool.query('SELECT * FROM registration_links LIMIT 1');
      console.log('🔍 Sample data:', sampleData.rows[0]);
    }
    
  } catch (error) {
    console.error('❌ Error checking registration_links table:', error);
  } finally {
    process.exit(0);
  }
}

checkRegistrationLinksTable();
