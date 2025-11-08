// Script to enable PostgreSQL unaccent extension for diacritic-insensitive search
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://admin:123@localhost:5432/star'
});

async function enableUnaccentExtension() {
  console.log('🔧 Enabling PostgreSQL unaccent extension...');
  
  try {
    // Check if extension exists
    const checkResult = await pool.query(`
      SELECT * FROM pg_extension WHERE extname = 'unaccent'
    `);
    
    if (checkResult.rows.length > 0) {
      console.log('✅ unaccent extension is already enabled');
    } else {
      console.log('⚙️ Creating unaccent extension...');
      await pool.query('CREATE EXTENSION IF NOT EXISTS unaccent');
      console.log('✅ unaccent extension created successfully!');
    }
    
    // Test the unaccent function
    console.log('\n🧪 Testing unaccent function...');
    const testResult = await pool.query(`
      SELECT 
        unaccent('O scrisoare pierdută') as normalized1,
        unaccent('O scrisoare pierduta') as normalized2,
        unaccent('O noapte furtunoasă') as normalized3,
        unaccent('O noapte furtunoasa') as normalized4
    `);
    
    console.log('Test results:');
    console.log(testResult.rows[0]);
    console.log('\n✅ All values should be identical when normalized!');
    
    // Test a real search query
    console.log('\n🔍 Testing search with diacritics...');
    const searchResult = await pool.query(`
      SELECT COUNT(*) as count, 
             string_agg(DISTINCT title, ', ') as sample_titles
      FROM __production 
      WHERE unaccent(title) ILIKE unaccent('%O scrisoare pierduta%')
         OR unaccent(title_ro) ILIKE unaccent('%O scrisoare pierduta%')
    `);
    
    console.log(`Found ${searchResult.rows[0].count} productions`);
    console.log(`Sample titles: ${searchResult.rows[0].sample_titles?.substring(0, 200)}...`);
    
    console.log('\n✅ Setup complete! Search should now work with or without diacritics.');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\n⚠️ You may need to run this as a database superuser:');
    console.error('   psql -U postgres -d star -c "CREATE EXTENSION IF NOT EXISTS unaccent;"');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

enableUnaccentExtension();
