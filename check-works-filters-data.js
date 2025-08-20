const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function checkWorksFiltersData() {
  try {
    console.log('🔍 Checking works filter data...\n');

    // Check categories
    console.log('📋 CATEGORIES (__WORK_CATEGORY):');
    const categoriesQuery = 'SELECT * FROM __WORK_CATEGORY ORDER BY id LIMIT 20';
    const categoriesResult = await pool.query(categoriesQuery);
    console.log(`Found ${categoriesResult.rows.length} categories:`);
    categoriesResult.rows.forEach(row => {
      console.log(`  - ID ${row.id}: "${row.name}"`);
    });

    // Check works with categories
    console.log('\n📚 WORKS with categories:');
    const worksWithCategoriesQuery = `
      SELECT w.id, w.title, w.name_original, wc.name as category_name, w.genre, w.language, w.publication_place
      FROM __WORK w
      LEFT JOIN __WORK_CATEGORY wc ON w.category_id = wc.id
      WHERE w.title IS NOT NULL OR w.name_original IS NOT NULL
      LIMIT 10
    `;
    const worksResult = await pool.query(worksWithCategoriesQuery);
    console.log(`Sample works with categories (${worksResult.rows.length}):`);
    worksResult.rows.forEach(row => {
      console.log(`  - ID ${row.id}: "${row.title || row.name_original}" | Category: ${row.category_name || 'NULL'} | Genre: ${row.genre || 'NULL'} | Lang: ${row.language || 'NULL'} | Place: ${row.publication_place || 'NULL'}`);
    });

    // Check distinct values in work fields
    console.log('\n🎭 DISTINCT VALUES in __WORK:');
    
    // Genres
    const genresQuery = `SELECT DISTINCT genre FROM __WORK WHERE genre IS NOT NULL AND genre != '' ORDER BY genre`;
    const genresResult = await pool.query(genresQuery);
    console.log(`Genres (${genresResult.rows.length}):`);
    genresResult.rows.slice(0, 10).forEach(row => console.log(`  - "${row.genre}"`));
    if (genresResult.rows.length > 10) console.log(`  ... and ${genresResult.rows.length - 10} more`);

    // Languages 
    const languagesQuery = `SELECT DISTINCT language FROM __WORK WHERE language IS NOT NULL AND language != '' ORDER BY language`;
    const languagesResult = await pool.query(languagesQuery);
    console.log(`\nLanguages (${languagesResult.rows.length}):`);
    languagesResult.rows.forEach(row => console.log(`  - "${row.language}"`));

    // Original Languages
    const originalLanguagesQuery = `SELECT DISTINCT original_language FROM __WORK WHERE original_language IS NOT NULL AND original_language != '' ORDER BY original_language`;
    const originalLanguagesResult = await pool.query(originalLanguagesQuery);
    console.log(`\nOriginal Languages (${originalLanguagesResult.rows.length}):`);
    originalLanguagesResult.rows.forEach(row => console.log(`  - "${row.original_language}"`));

    // Publication Places
    const placesQuery = `SELECT DISTINCT publication_place FROM __WORK WHERE publication_place IS NOT NULL AND publication_place != '' ORDER BY publication_place`;
    const placesResult = await pool.query(placesQuery);
    console.log(`\nPublication Places (${placesResult.rows.length}):`);
    placesResult.rows.slice(0, 15).forEach(row => console.log(`  - "${row.publication_place}"`));
    if (placesResult.rows.length > 15) console.log(`  ... and ${placesResult.rows.length - 15} more`);

    // Authors via junction table
    console.log('\n👥 AUTHORS (via __WORK_AUTHOR):');
    const authorsQuery = `
      SELECT COUNT(DISTINCT p.id) as author_count
      FROM __PERSON p
      INNER JOIN __WORK_AUTHOR wa ON p.id = wa.author_id
    `;
    const authorsResult = await pool.query(authorsQuery);
    console.log(`Total authors linked to works: ${authorsResult.rows[0].author_count}`);

    // Sample authors
    const sampleAuthorsQuery = `
      SELECT DISTINCT p.id, CONCAT(p.first_name, ' ', p.last_name) as name
      FROM __PERSON p
      INNER JOIN __WORK_AUTHOR wa ON p.id = wa.author_id
      ORDER BY name
      LIMIT 10
    `;
    const sampleAuthorsResult = await pool.query(sampleAuthorsQuery);
    console.log('Sample authors:');
    sampleAuthorsResult.rows.forEach(row => console.log(`  - ID ${row.id}: "${row.name}"`));

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

checkWorksFiltersData();
