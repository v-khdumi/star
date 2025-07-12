const pool = require('./config/database');

console.log('Testing database connection...');

pool.query('SELECT 1 as test')
  .then(result => {
    console.log('Database connection successful:', result.rows);
    // Check __production table structure
    return pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__production' 
      ORDER BY ordinal_position
    `);
  })
  .then(result => {
    console.log('\n📋 __production table structure:');
    result.rows.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type}${col.is_nullable === 'NO' ? ' NOT NULL' : ''}`);
    });
      // Check recent productions
    return pool.query(`
      SELECT id, title, description, last_edit_date, premiere_date, director, venue
      FROM "__production"
      ORDER BY last_edit_date DESC
      LIMIT 5
    `);
  })
  .then(result => {    console.log('\n📊 Recent productions:');
    result.rows.forEach(prod => {
      console.log(`   - ID: ${prod.id}, Title: ${prod.title || 'N/A'}`);
      console.log(`     Director: ${prod.director || 'N/A'}, Venue: ${prod.venue || 'N/A'}`);
      console.log(`     Premiere: ${prod.premiere_date || 'N/A'}, Last Edit: ${prod.last_edit_date || 'N/A'}`);
      console.log('');
    });
    
    // Check total count
    return pool.query('SELECT COUNT(*) as count FROM "__production"');
  })
  .then(result => {
    console.log(`\n📈 Total productions: ${result.rows[0].count}`);
    process.exit(0);
  })
  .catch(error => {
    console.error('Database error:', error.message);
    process.exit(1);
  });
