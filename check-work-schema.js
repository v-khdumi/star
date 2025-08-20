const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function checkWorkSchema() {
  try {
    console.log('🔍 Checking __work table schema...');
    
    // Get column information
    const query = `
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__work' 
      ORDER BY ordinal_position;
    `;
    
    const result = await pool.query(query);
    console.log('📋 __work columns:', JSON.stringify(result.rows, null, 2));
    
    // Check some sample data
    const sampleQuery = 'SELECT * FROM __work LIMIT 3';
    const sampleResult = await pool.query(sampleQuery);
    console.log('📄 Sample work data:', sampleResult.rows);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

checkWorkSchema();
