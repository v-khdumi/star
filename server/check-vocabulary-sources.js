const pool = require('./config/database');

(async () => {
  try {
    console.log('🔍 Checking vocabulary_requests table...');
    const vocabResult = await pool.query('SELECT COUNT(*) as total, status, category FROM vocabulary_requests GROUP BY status, category ORDER BY category, status');
    console.log('📊 Vocabulary requests by category and status:');
    vocabResult.rows.forEach(row => {
      console.log(`  ${row.category} - ${row.status}: ${row.total}`);
    });

    console.log('\n📝 Sample vocabulary_requests records:');
    const sampleResult = await pool.query('SELECT * FROM vocabulary_requests ORDER BY created_at DESC LIMIT 10');
    sampleResult.rows.forEach(row => {
      console.log(`  ID: ${row.id}, Category: ${row.category}, Value: ${row.requested_value || row.value}, Status: ${row.status}`);
    });

    console.log('\n🔍 Checking other vocabulary sources...');

    // Check work genres
    try {
      const workGenres = await pool.query('SELECT DISTINCT genre FROM __work WHERE genre IS NOT NULL AND genre != \'\' LIMIT 10');
      console.log('📚 Work genres:', workGenres.rows.map(r => r.genre));
    } catch (err) {
      console.log('⚠️ Work genres error:', err.message);
    }

    // Check production genres
    try {
      const prodGenres = await pool.query('SELECT DISTINCT genre FROM __production WHERE genre IS NOT NULL AND genre != \'\' LIMIT 10');
      console.log('🎭 Production genres:', prodGenres.rows.map(r => r.genre));
    } catch (err) {
      console.log('⚠️ Production genres error:', err.message);
    }

    // Check professions
    try {
      const professions = await pool.query('SELECT DISTINCT qualifier FROM __person WHERE qualifier IS NOT NULL AND qualifier != \'\' LIMIT 10');
      console.log('👥 Professions:', professions.rows.map(r => r.qualifier));
    } catch (err) {
      console.log('⚠️ Professions error:', err.message);
    }

    // Check production types
    try {
      const prodTypes = await pool.query('SELECT DISTINCT production_type FROM __production WHERE production_type IS NOT NULL AND production_type != \'\' LIMIT 10');
      console.log('🎪 Production types:', prodTypes.rows.map(r => r.production_type));
    } catch (err) {
      console.log('⚠️ Production types error:', err.message);
    }

    // Check languages from works
    try {
      const languages = await pool.query('SELECT DISTINCT language FROM __work WHERE language IS NOT NULL AND language != \'\' LIMIT 10');
      console.log('🌐 Work languages:', languages.rows.map(r => r.language));
    } catch (err) {
      console.log('⚠️ Work languages error:', err.message);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
})();
