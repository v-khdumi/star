const { Pool } = require('pg');

// Database connection
const pool = new Pool({
  connectionString: 'postgresql://aadmin:REDACTED@kha.postgres.database.azure.com:5432/REDACTED?sslmode=require'
});

async function investigateDatabase() {
  try {
    console.log('🔍 Investigating database content and correlations...\n');
    
    // 1. Check sample person data
    console.log('=== SAMPLE PERSON DATA ===');
    const personQuery = `
      SELECT 
        id, first_name, last_name, main_profession, 
        birth_date, birth_place, death_date, death_place,
        biography, education, awards, achievements,
        wikipedia_url, imdb_url, cinemagia_url,
        image_url, nationality, sex,
        countries_of_activity
      FROM persons 
      WHERE (biography IS NOT NULL AND biography != '') 
         OR (education IS NOT NULL AND education != '')
         OR (awards IS NOT NULL AND awards != '')
      ORDER BY id ASC 
      LIMIT 3
    `;
    
    const persons = await pool.query(personQuery);
    console.log(`Found ${persons.rows.length} persons with rich data:`);
    persons.rows.forEach((person, index) => {
      console.log(`\n${index + 1}. ${person.first_name} ${person.last_name} (ID: ${person.id})`);
      console.log(`   Profession: ${person.main_profession || 'N/A'}`);
      console.log(`   Birth: ${person.birth_date || 'N/A'} in ${person.birth_place || 'N/A'}`);
      console.log(`   Death: ${person.death_date || 'N/A'} in ${person.death_place || 'N/A'}`);
      console.log(`   Biography length: ${person.biography ? person.biography.length : 0} chars`);
      console.log(`   Education: ${person.education ? 'YES' : 'NO'}`);
      console.log(`   Awards: ${person.awards ? 'YES' : 'NO'}`);
      console.log(`   Wikipedia: ${person.wikipedia_url ? 'YES' : 'NO'}`);
      console.log(`   Image: ${person.image_url ? 'YES' : 'NO'}`);
    });

    // 2. Check related data for persons
    console.log('\n\n=== PERSON RELATIONSHIPS ===');
    const relationsQuery = `
      SELECT 
        p.id, p.first_name, p.last_name,
        COUNT(DISTINCT pp.production_id) as production_count,
        COUNT(DISTINCT pw.work_id) as work_count
      FROM persons p
      LEFT JOIN production_persons pp ON p.id = pp.person_id
      LEFT JOIN person_works pw ON p.id = pw.person_id
      WHERE p.id IN (SELECT id FROM persons LIMIT 5)
      GROUP BY p.id, p.first_name, p.last_name
      ORDER BY production_count DESC, work_count DESC
    `;
    
    const relations = await pool.query(relationsQuery);
    console.log('Person relationships:');
    relations.rows.forEach(rel => {
      console.log(`${rel.first_name} ${rel.last_name}: ${rel.production_count} productions, ${rel.work_count} works`);
    });

    // 3. Check sample production data
    console.log('\n\n=== SAMPLE PRODUCTION DATA ===');
    const productionQuery = `
      SELECT 
        id, title, subtitle, director, genre, 
        premiere_date, venue_name, venue_city,
        synopsis, description, program_notes,
        image_url, wikipedia_url
      FROM productions 
      WHERE (synopsis IS NOT NULL AND synopsis != '') 
         OR (description IS NOT NULL AND description != '')
      ORDER BY id ASC 
      LIMIT 3
    `;
    
    const productions = await pool.query(productionQuery);
    console.log(`Found ${productions.rows.length} productions with rich data:`);
    productions.rows.forEach((prod, index) => {
      console.log(`\n${index + 1}. ${prod.title} (ID: ${prod.id})`);
      console.log(`   Subtitle: ${prod.subtitle || 'N/A'}`);
      console.log(`   Director: ${prod.director || 'N/A'}`);
      console.log(`   Genre: ${prod.genre || 'N/A'}`);
      console.log(`   Premiere: ${prod.premiere_date || 'N/A'}`);
      console.log(`   Venue: ${prod.venue_name || 'N/A'} in ${prod.venue_city || 'N/A'}`);
      console.log(`   Synopsis length: ${prod.synopsis ? prod.synopsis.length : 0} chars`);
      console.log(`   Description length: ${prod.description ? prod.description.length : 0} chars`);
      console.log(`   Image: ${prod.image_url ? 'YES' : 'NO'}`);
    });

    // 4. Check works data
    console.log('\n\n=== SAMPLE WORKS DATA ===');
    const worksQuery = `
      SELECT 
        id, title_ro, title_original, author_name, genre,
        written_date, publication_date, publication_place,
        description, summary, notes,
        wikipedia_url, image_url
      FROM works 
      WHERE (description IS NOT NULL AND description != '') 
         OR (summary IS NOT NULL AND summary != '')
      ORDER BY id ASC 
      LIMIT 3
    `;
    
    const works = await pool.query(worksQuery);
    console.log(`Found ${works.rows.length} works with rich data:`);
    works.rows.forEach((work, index) => {
      console.log(`\n${index + 1}. ${work.title_ro || work.title_original} (ID: ${work.id})`);
      console.log(`   Author: ${work.author_name || 'N/A'}`);
      console.log(`   Genre: ${work.genre || 'N/A'}`);
      console.log(`   Written: ${work.written_date || 'N/A'}`);
      console.log(`   Published: ${work.publication_date || 'N/A'} in ${work.publication_place || 'N/A'}`);
      console.log(`   Description length: ${work.description ? work.description.length : 0} chars`);
      console.log(`   Summary length: ${work.summary ? work.summary.length : 0} chars`);
      console.log(`   Image: ${work.image_url ? 'YES' : 'NO'}`);
    });

    // 5. Check institutions data
    console.log('\n\n=== SAMPLE INSTITUTIONS DATA ===');
    const institutionsQuery = `
      SELECT 
        id, name, short_name, city, country,
        founding_date, description, history,
        website, email, phone,
        director, capacity
      FROM institutions 
      WHERE (description IS NOT NULL AND description != '') 
         OR (history IS NOT NULL AND history != '')
      ORDER BY id ASC 
      LIMIT 3
    `;
    
    const institutions = await pool.query(institutionsQuery);
    console.log(`Found ${institutions.rows.length} institutions with rich data:`);
    institutions.rows.forEach((inst, index) => {
      console.log(`\n${index + 1}. ${inst.name} (ID: ${inst.id})`);
      console.log(`   Short name: ${inst.short_name || 'N/A'}`);
      console.log(`   Location: ${inst.city || 'N/A'}, ${inst.country || 'N/A'}`);
      console.log(`   Founded: ${inst.founding_date || 'N/A'}`);
      console.log(`   Director: ${inst.director || 'N/A'}`);
      console.log(`   Capacity: ${inst.capacity || 'N/A'}`);
      console.log(`   Description length: ${inst.description ? inst.description.length : 0} chars`);
      console.log(`   History length: ${inst.history ? inst.history.length : 0} chars`);
      console.log(`   Contact: ${inst.email || 'N/A'}, ${inst.phone || 'N/A'}`);
    });

  } catch (error) {
    console.error('Error investigating database:', error);
  } finally {
    await pool.end();
  }
}

investigateDatabase();
