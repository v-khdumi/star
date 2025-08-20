const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true'
});

async function debugWorksFilters() {
  try {
    console.log('🔍 Debugging Works Filter Data...\n');

    // 1. Check __WORK_CATEGORY table
    console.log('📋 __WORK_CATEGORY table:');
    const categoriesQuery = `SELECT * FROM "__WORK_CATEGORY" ORDER BY id LIMIT 10`;
    const categoriesResult = await pool.query(categoriesQuery);
    console.log(`Found ${categoriesResult.rows.length} categories:`);
    categoriesResult.rows.forEach(cat => {
      console.log(`  - ID ${cat.id}: "${cat.name}" (EN: "${cat.name_en}")`);
    });

    // 2. Check how many works have category_id
    console.log('\n🔍 Works with category_id:');
    const worksCatQuery = `
      SELECT category_id, COUNT(*) as count 
      FROM "__WORK" 
      WHERE category_id IS NOT NULL 
      GROUP BY category_id 
      ORDER BY category_id
    `;
    const worksCatResult = await pool.query(worksCatQuery);
    console.log(`Found ${worksCatResult.rows.length} category mappings:`);
    worksCatResult.rows.forEach(row => {
      console.log(`  - Category ID ${row.category_id}: ${row.count} works`);
    });

    // 3. Check genres in works
    console.log('\n🔍 Genres in __WORK table:');
    const genresQuery = `
      SELECT genre, COUNT(*) as count 
      FROM "__WORK" 
      WHERE genre IS NOT NULL AND genre != '' 
      GROUP BY genre 
      ORDER BY count DESC 
      LIMIT 20
    `;
    const genresResult = await pool.query(genresQuery);
    console.log(`Found ${genresResult.rows.length} genres:`);
    genresResult.rows.forEach(row => {
      console.log(`  - "${row.genre}": ${row.count} works`);
    });

    // 4. Check languages in works
    console.log('\n🔍 Languages in __WORK table:');
    const languagesQuery = `
      SELECT language, original_language, COUNT(*) as count 
      FROM "__WORK" 
      WHERE (language IS NOT NULL AND language != '') 
         OR (original_language IS NOT NULL AND original_language != '')
      GROUP BY language, original_language 
      ORDER BY count DESC 
      LIMIT 20
    `;
    const languagesResult = await pool.query(languagesQuery);
    console.log(`Found ${languagesResult.rows.length} language combinations:`);
    languagesResult.rows.forEach(row => {
      console.log(`  - Language: "${row.language}", Original: "${row.original_language}": ${row.count} works`);
    });

    // 5. Check publication places
    console.log('\n🔍 Publication Places in __WORK table:');
    const placesQuery = `
      SELECT publication_place, COUNT(*) as count 
      FROM "__WORK" 
      WHERE publication_place IS NOT NULL AND publication_place != '' 
      GROUP BY publication_place 
      ORDER BY count DESC 
      LIMIT 20
    `;
    const placesResult = await pool.query(placesQuery);
    console.log(`Found ${placesResult.rows.length} publication places:`);
    placesResult.rows.forEach(row => {
      console.log(`  - "${row.publication_place}": ${row.count} works`);
    });

    // 6. Check authors through __WORK_AUTHOR
    console.log('\n🔍 Authors through __WORK_AUTHOR table:');
    const authorsQuery = `
      SELECT COUNT(DISTINCT wa.author_id) as unique_authors,
             COUNT(*) as total_work_author_relations
      FROM "__WORK_AUTHOR" wa
    `;
    const authorsResult = await pool.query(authorsQuery);
    console.log(`Authors stats: ${authorsResult.rows[0].unique_authors} unique authors, ${authorsResult.rows[0].total_work_author_relations} work-author relations`);

    // 7. Sample author names
    console.log('\n🔍 Sample author names:');
    const authorNamesQuery = `
      SELECT DISTINCT p.id, CONCAT(p.first_name, ' ', p.last_name) as name
      FROM "__PERSON" p
      INNER JOIN "__WORK_AUTHOR" wa ON p.id = wa.author_id
      WHERE p.first_name IS NOT NULL AND p.last_name IS NOT NULL
      ORDER BY name
      LIMIT 10
    `;
    const authorNamesResult = await pool.query(authorNamesQuery);
    console.log(`Sample authors (${authorNamesResult.rows.length}):`);
    authorNamesResult.rows.forEach(author => {
      console.log(`  - ID ${author.id}: "${author.name}"`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

debugWorksFilters();
