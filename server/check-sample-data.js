const { Pool } = require('pg');

// Database configuration matching config/database.js
const pool = new Pool({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'performing_arts',
  user: 'aadmin',
  password: 'Parolamea123@',
  ssl: true,
});

async function checkSampleData() {
  let client;
  try {
    console.log('🔍 Checking sample data from each table...\n');
    
    client = await pool.connect();
    
    // Check Person data
    console.log('👤 SAMPLE PERSON DATA:');
    const personResult = await client.query(`
      SELECT 
        id, first_name, last_name, qualifier, biography, 
        birth_place, death_place, education, awards, 
        wikipedia_url, image_url, nationality
      FROM __person 
      WHERE biography IS NOT NULL AND biography != '' 
      LIMIT 2
    `);
    
    personResult.rows.forEach((person, index) => {
      console.log(`  Person ${index + 1}:`);
      console.log(`    ID: ${person.id}`);
      console.log(`    Name: ${person.first_name} ${person.last_name}`);
      console.log(`    Qualifier: ${person.qualifier || 'N/A'}`);
      console.log(`    Biography: ${person.biography ? person.biography.substring(0, 100) + '...' : 'N/A'}`);
      console.log(`    Birth Place: ${person.birth_place || 'N/A'}`);
      console.log(`    Education: ${person.education ? 'HAS DATA' : 'N/A'}`);
      console.log(`    Awards: ${person.awards ? 'HAS DATA' : 'N/A'}`);
      console.log(`    Wikipedia: ${person.wikipedia_url || 'N/A'}`);
      console.log(`    Image: ${person.image_url || 'N/A'}`);
      console.log('');
    });
    
    // Check Institution data
    console.log('🏛️ SAMPLE INSTITUTION DATA:');
    const institutionResult = await client.query(`
      SELECT 
        id, name, name_en, type_id, city, narrative, 
        description, website, director, capacity,
        facebook_url, awards, history
      FROM __institution 
      WHERE narrative IS NOT NULL AND narrative != '' 
      LIMIT 2
    `);
    
    institutionResult.rows.forEach((inst, index) => {
      console.log(`  Institution ${index + 1}:`);
      console.log(`    ID: ${inst.id}`);
      console.log(`    Name: ${inst.name}`);
      console.log(`    English Name: ${inst.name_en || 'N/A'}`);
      console.log(`    Type ID: ${inst.type_id || 'N/A'}`);
      console.log(`    City: ${inst.city || 'N/A'}`);
      console.log(`    Narrative: ${inst.narrative ? inst.narrative.substring(0, 100) + '...' : 'N/A'}`);
      console.log(`    Description: ${inst.description ? 'HAS DATA' : 'N/A'}`);
      console.log(`    Website: ${inst.website || 'N/A'}`);
      console.log(`    Director: ${inst.director || 'N/A'}`);
      console.log(`    Capacity: ${inst.capacity || 'N/A'}`);
      console.log(`    Facebook: ${inst.facebook_url || 'N/A'}`);
      console.log(`    Awards: ${inst.awards ? 'HAS DATA' : 'N/A'}`);
      console.log(`    History: ${inst.history ? 'HAS DATA' : 'N/A'}`);
      console.log('');
    });
    
    // Check Production data
    console.log('🎭 SAMPLE PRODUCTION DATA:');
    const productionResult = await client.query(`
      SELECT 
        id, title, title_ro, title_en, director, premiere_date,
        venue, synopsis, genre, language, awards, 
        wikipedia_url, duration, cast_members
      FROM __production 
      WHERE synopsis IS NOT NULL AND synopsis != '' 
      LIMIT 2
    `);
    
    productionResult.rows.forEach((prod, index) => {
      console.log(`  Production ${index + 1}:`);
      console.log(`    ID: ${prod.id}`);
      console.log(`    Title: ${prod.title || prod.title_ro}`);
      console.log(`    English Title: ${prod.title_en || 'N/A'}`);
      console.log(`    Director: ${prod.director || 'N/A'}`);
      console.log(`    Premiere Date: ${prod.premiere_date || 'N/A'}`);
      console.log(`    Venue: ${prod.venue || 'N/A'}`);
      console.log(`    Synopsis: ${prod.synopsis ? prod.synopsis.substring(0, 100) + '...' : 'N/A'}`);
      console.log(`    Genre: ${prod.genre || 'N/A'}`);
      console.log(`    Language: ${prod.language || 'N/A'}`);
      console.log(`    Duration: ${prod.duration || 'N/A'}`);
      console.log(`    Awards: ${prod.awards ? 'HAS DATA' : 'N/A'}`);
      console.log(`    Wikipedia: ${prod.wikipedia_url || 'N/A'}`);
      console.log(`    Cast: ${prod.cast_members ? 'HAS DATA' : 'N/A'}`);
      console.log('');
    });
    
    // Check Work data
    console.log('📚 SAMPLE WORK DATA:');
    const workResult = await client.query(`
      SELECT 
        id, title, name_ro, name_original, author, 
        description, genre, language, publication_year,
        publisher, synopsis, historical_context,
        literary_analysis, wikipedia_url, isbn
      FROM __work 
      WHERE description IS NOT NULL AND description != '' 
      LIMIT 2
    `);
    
    workResult.rows.forEach((work, index) => {
      console.log(`  Work ${index + 1}:`);
      console.log(`    ID: ${work.id}`);
      console.log(`    Title: ${work.title || work.name_ro}`);
      console.log(`    Original Name: ${work.name_original || 'N/A'}`);
      console.log(`    Author: ${work.author || 'N/A'}`);
      console.log(`    Description: ${work.description ? work.description.substring(0, 100) + '...' : 'N/A'}`);
      console.log(`    Genre: ${work.genre || 'N/A'}`);
      console.log(`    Language: ${work.language || 'N/A'}`);
      console.log(`    Publication Year: ${work.publication_year || 'N/A'}`);
      console.log(`    Publisher: ${work.publisher || 'N/A'}`);
      console.log(`    Synopsis: ${work.synopsis ? 'HAS DATA' : 'N/A'}`);
      console.log(`    Historical Context: ${work.historical_context ? 'HAS DATA' : 'N/A'}`);
      console.log(`    Literary Analysis: ${work.literary_analysis ? 'HAS DATA' : 'N/A'}`);
      console.log(`    Wikipedia: ${work.wikipedia_url || 'N/A'}`);
      console.log(`    ISBN: ${work.isbn || 'N/A'}`);
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

checkSampleData().catch(console.error);
