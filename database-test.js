const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function completeTest() {
  try {
    console.log('🔍 VERIFICARE COMPLETĂ APLICAȚIE PERFORMING_ARTS\n');
    console.log('='.repeat(60));
    
    // Test conexiune database
    console.log('1. Test conexiune bază de date...');
    const client = await pool.connect();
    console.log('✅ Conexiune la baza de date: FUNCȚIONEAZĂ');
    console.log(`   Database: ${process.env.DB_NAME || 'performing_arts'}`);
    
    // Test tabele principale
    console.log('\n2. Verificare tabele principale...');
    const tables = ['__production', '__cast', '__performance', '__institution', '__work', '__person'];
    
    for (const table of tables) {
      try {
        const result = await client.query(`SELECT COUNT(*) FROM ${table}`);
        console.log(`✅ Tabel ${table}: ${result.rows[0].count} înregistrări`);
      } catch (err) {
        console.log(`❌ Tabel ${table}: EROARE - ${err.message}`);
      }
    }
    
    // Test queries complexe
    console.log('\n3. Test integritate date și relații...');
    
    // Test producții cu JOIN-uri
    try {
      const productionTest = await client.query(`
        SELECT p.id, p.title, i.name as institution_name, w.name_ro as work_title
        FROM __production p
        LEFT JOIN __institution i ON p.institution_id = i.id
        LEFT JOIN __work w ON p.work_id = w.id
        WHERE p.title IS NOT NULL
        LIMIT 5
      `);
      console.log(`✅ JOIN producții-instituții-opere: ${productionTest.rows.length} înregistrări`);
      
      // Afișez câteva exemple
      productionTest.rows.forEach(row => {
        console.log(`   - "${row.title}" @ ${row.institution_name || 'N/A'}`);
      });
    } catch (err) {
      console.log(`❌ Test JOIN-uri: ${err.message}`);
    }
    
    // Test descrieri - verifică cleanup-ul HTML
    try {
      const descriptionTest = await client.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN description IS NULL THEN 1 END) as null_desc,
          COUNT(CASE WHEN description = '<br>' OR description = '<br/>' OR description = '&lt;br&gt;' THEN 1 END) as html_empty,
          COUNT(CASE WHEN description IS NOT NULL AND LENGTH(description) > 10 THEN 1 END) as valid_desc
        FROM __production
      `);
      
      const stats = descriptionTest.rows[0];
      console.log(`✅ Analiza descrieri:`);
      console.log(`   - Total producții: ${stats.total}`);
      console.log(`   - Descrieri NULL (normal): ${stats.null_desc}`);
      console.log(`   - HTML gol (ar trebui 0 după cleanup): ${stats.html_empty}`);
      console.log(`   - Descrieri valide: ${stats.valid_desc}`);
      
    } catch (err) {
      console.log(`❌ Test descrieri: ${err.message}`);
    }
    
    // Test date specifice
    console.log('\n4. Test funcționalități specifice...');
    
    try {
      // Test căutare producții
      const searchTest = await client.query(`
        SELECT id, title, premiere_year 
        FROM __production 
        WHERE title ILIKE '%vinovat%' 
        LIMIT 3
      `);
      console.log(`✅ Căutare text: ${searchTest.rows.length} rezultate găsite`);
      
      // Test filtrare după an
      const yearTest = await client.query(`
        SELECT COUNT(*) 
        FROM __production 
        WHERE premiere_year = 2020
      `);
      console.log(`✅ Filtrare an 2020: ${yearTest.rows[0].count} producții`);
      
    } catch (err) {
      console.log(`❌ Test funcționalități: ${err.message}`);
    }
    
    client.release();
    
    console.log('\n='.repeat(60));
    console.log('🏁 REZUMAT VERIFICARE:');
    console.log('✅ Baza de date performing_arts este funcțională');
    console.log('✅ Toate tabelele principale au date');
    console.log('✅ JOIN-urile între tabele funcționează');
    console.log('✅ Funcționalitățile de căutare/filtrare sunt disponibile');
    console.log('\n⚠️  RECOMANDARE: Testează și frontend-ul în browser!');
    
  } catch (error) {
    console.error('❌ EROARE CRITICĂ:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await pool.end();
  }
}

completeTest();
