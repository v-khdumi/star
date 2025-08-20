const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'performing_arts2',
  password: 'parola',
  port: 5432,
});

async function checkVocabularyTable() {
  try {
    console.log('🔍 Checking vocabulary_requests table structure...');

    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'vocabulary_requests'
      ORDER BY ordinal_position;
    `);

    if (result.rows.length === 0) {
      console.log('❌ Table vocabulary_requests does not exist!');
      return;
    }

    console.log('📋 Current vocabulary_requests table columns:');
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
    });

    // Check if approved_by column exists
    const hasApprovedBy = result.rows.some(row => row.column_name === 'approved_by');
    
    if (!hasApprovedBy) {
      console.log('❌ Missing "approved_by" column!');
      console.log('');
      console.log('🔧 To fix this, run the following SQL command:');
      console.log('ALTER TABLE vocabulary_requests ADD COLUMN approved_by INTEGER REFERENCES users(id);');
    } else {
      console.log('✅ "approved_by" column exists!');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkVocabularyTable();
