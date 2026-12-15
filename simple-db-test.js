const pool = require('./server/config/database');

console.log('Starting database investigation...');

async function checkData() {
  try {
    // Test simple query first
    const result = await pool.query('SELECT COUNT(*) FROM persons');
    console.log('Total persons:', result.rows[0].count);
    
    // Get some sample data
    const sample = await pool.query(`
      SELECT id, first_name, last_name, biography, education, awards 
      FROM persons 
      WHERE biography IS NOT NULL 
      LIMIT 3
    `);
    
    console.log('Sample persons with biography:');
    sample.rows.forEach(p => {
      console.log(`${p.first_name} ${p.last_name}: biography=${p.biography ? p.biography.substring(0, 50) + '...' : 'none'}`);
    });
    
  } catch (error) {
    console.error('Database error:', error.message);
  } finally {
    await pool.end();
  }
}

checkData();
