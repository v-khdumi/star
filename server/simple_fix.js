const pool = require('./config/database');

async function simpleCheck() {
  try {
    console.log('Checking institution sequence...');
    
    const result = await pool.query('SELECT MAX(id) FROM __institution');
    const maxId = result.rows[0].max;
    console.log('Max institution ID:', maxId);
    
    if (maxId) {
      console.log('Resetting sequence to:', maxId + 1);
      const seqResult = await pool.query('SELECT setval($1, $2)', ['__institution_id_seq', maxId]);
      console.log('✅ Sequence reset successfully to:', seqResult.rows[0].setval);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

simpleCheck();
