const pool = require('./config/database');

async function getDropdownMappings() {
  try {
    console.log('=== CATEGORY MAPPINGS ===');
    const categories = await pool.query('SELECT id, name FROM __work_category ORDER BY id');
    categories.rows.forEach(row => {
      console.log(`  ID ${row.id}: ${row.name}`);
    });
    
    console.log('\n=== LANGUAGE MAPPINGS ===');
    const languages = await pool.query('SELECT * FROM __language ORDER BY id');
    console.log('Language table columns:', Object.keys(languages.rows[0] || {}));
    languages.rows.forEach(row => {
      console.log(`  Row:`, row);
    });
    
    console.log('\n=== PRODUCTION GENRE MAPPINGS ===');
    const genres = await pool.query('SELECT * FROM __production_genre ORDER BY id');
    console.log('Production genre table columns:', Object.keys(genres.rows[0] || {}));
    genres.rows.forEach(row => {
      console.log(`  Row:`, row);
    });
    
    // Check if there's a work genre table
    console.log('\n=== CHECKING FOR WORK GENRE TABLE ===');
    try {
      const workGenres = await pool.query('SELECT * FROM __work_genre LIMIT 5');
      console.log('Work genre found:', workGenres.rows);
    } catch (err) {
      console.log('No __work_genre table found');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

getDropdownMappings();
