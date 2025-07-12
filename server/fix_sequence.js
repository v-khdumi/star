const pool = require('./config/database');

async function checkInstitutionSequence() {
  try {
    // Check max ID and total count
    const maxResult = await pool.query('SELECT MAX(id) as max_id, COUNT(*) as total FROM __institution');
    console.log('Institution table stats:');
    console.log('Max ID:', maxResult.rows[0].max_id);
    console.log('Total institutions:', maxResult.rows[0].total);
    
    // Try to get current sequence value (might fail if never used)
    try {
      const seqResult = await pool.query("SELECT currval(pg_get_serial_sequence('__institution', 'id')) as current_val");
      console.log('Current sequence value:', seqResult.rows[0].current_val);
    } catch (err) {
      console.log('Sequence not yet used, checking last value...');
      const lastResult = await pool.query("SELECT last_value FROM __institution_id_seq");
      console.log('Sequence last_value:', lastResult.rows[0].last_value);
    }
    
    // Check if sequence needs to be reset
    const maxId = maxResult.rows[0].max_id;
    if (maxId) {
      console.log(`Need to set sequence to: ${maxId + 1}`);
      const setSeqResult = await pool.query(`SELECT setval('__institution_id_seq', ${maxId})`);
      console.log('Sequence reset result:', setSeqResult.rows[0]);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkInstitutionSequence();
