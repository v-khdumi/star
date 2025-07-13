const pool = require('./config/database');

(async () => {
  try {
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'registration_links' 
      ORDER BY ordinal_position
    `);
    
    console.log('Registration links table columns:');
    result.rows.forEach(row => {
      console.log(`- ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
    });
    
    // Also show some sample data
    const sampleResult = await pool.query('SELECT * FROM registration_links LIMIT 3');
    console.log('\nSample data:');
    console.log(sampleResult.rows);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
})();
