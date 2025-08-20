const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL // Must use Azure PostgreSQL connection string
});

async function checkVocabularyTable() {
  try {
    console.log('🔍 Checking vocabulary_requests table structure...');
    
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'vocabulary_requests' 
      ORDER BY ordinal_position
    `);
    
    console.log('📋 vocabulary_requests table columns:');
    if (result.rows.length > 0) {
      result.rows.forEach(row => {
        console.log(`  - ${row.column_name}: ${row.data_type}`);
      });
    } else {
      console.log('❌ Table vocabulary_requests not found or has no columns');
    }
    
    // Check if table exists at all
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'vocabulary_requests'
      )
    `);
    
    console.log('📊 Table exists:', tableCheck.rows[0].exists);
    
    await pool.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkVocabularyTable();
