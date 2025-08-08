const pool = require('./config/database');

async function checkDataCompleteness() {
  try {
    console.log('🔍 Checking data completeness for persons...');
    
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_persons,
        COUNT(biography) as has_biography,
        COUNT(education) as has_education,
        COUNT(awards) as has_awards,
        COUNT(achievements) as has_achievements,
        COUNT(career_highlights) as has_career_highlights,
        COUNT(birth_place) as has_birth_place,
        COUNT(death_place) as has_death_place,
        COUNT(wikipedia_url) as has_wikipedia_url,
        COUNT(imdb_url) as has_imdb_url,
        COUNT(cinemagia_url) as has_cinemagia_url,
        COUNT(image_url) as has_image_url,
        COUNT(other_names) as has_other_names,
        COUNT(sex) as has_sex,
        COUNT(nationality) as has_nationality,
        COUNT(bibliography) as has_bibliography,
        COUNT(digital_library_url) as has_digital_library_url
      FROM __person
    `);
    
    console.log('\n📊 Completitudea datelor pentru persoane:');
    const data = result.rows[0];
    console.log(`Total persoane: ${data.total_persons}`);
    console.log(`Biografie: ${data.has_biography} (${((data.has_biography/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Educație: ${data.has_education} (${((data.has_education/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Premii: ${data.has_awards} (${((data.has_awards/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Realizări: ${data.has_achievements} (${((data.has_achievements/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Momente din carieră: ${data.has_career_highlights} (${((data.has_career_highlights/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Locul nașterii: ${data.has_birth_place} (${((data.has_birth_place/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Locul decesului: ${data.has_death_place} (${((data.has_death_place/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Wikipedia URL: ${data.has_wikipedia_url} (${((data.has_wikipedia_url/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`IMDb URL: ${data.has_imdb_url} (${((data.has_imdb_url/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Cinemagia URL: ${data.has_cinemagia_url} (${((data.has_cinemagia_url/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Image URL: ${data.has_image_url} (${((data.has_image_url/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Alte nume: ${data.has_other_names} (${((data.has_other_names/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Sex: ${data.has_sex} (${((data.has_sex/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Naționalitate: ${data.has_nationality} (${((data.has_nationality/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Bibliografie: ${data.has_bibliography} (${((data.has_bibliography/data.total_persons)*100).toFixed(1)}%)`);
    console.log(`Digital library URL: ${data.has_digital_library_url} (${((data.has_digital_library_url/data.total_persons)*100).toFixed(1)}%)`);
    
    // Check some specific examples
    console.log('\n🔍 Checking for examples with complete data...');
    const examples = await pool.query(`
      SELECT 
        id, 
        first_name, 
        last_name, 
        biography, 
        education, 
        awards, 
        achievements, 
        career_highlights,
        birth_place,
        death_place,
        wikipedia_url,
        imdb_url,
        cinemagia_url,
        image_url,
        other_names,
        sex,
        nationality,
        bibliography,
        digital_library_url
      FROM __person 
      WHERE biography IS NOT NULL OR education IS NOT NULL OR awards IS NOT NULL
      LIMIT 5
    `);
    
    console.log(`\n📋 Exemple de persoane cu date completate (${examples.rows.length} găsite):`);
    examples.rows.forEach((person, index) => {
      console.log(`\n${index + 1}. ${person.first_name} ${person.last_name} (ID: ${person.id})`);
      const fields = [
        { name: 'Biography', value: person.biography },
        { name: 'Education', value: person.education },
        { name: 'Awards', value: person.awards },
        { name: 'Achievements', value: person.achievements },
        { name: 'Career highlights', value: person.career_highlights },
        { name: 'Birth place', value: person.birth_place },
        { name: 'Death place', value: person.death_place },
        { name: 'Wikipedia URL', value: person.wikipedia_url },
        { name: 'IMDb URL', value: person.imdb_url },
        { name: 'Cinemagia URL', value: person.cinemagia_url },
        { name: 'Image URL', value: person.image_url },
        { name: 'Other names', value: person.other_names },
        { name: 'Sex', value: person.sex },
        { name: 'Nationality', value: person.nationality },
        { name: 'Bibliography', value: person.bibliography },
        { name: 'Digital library URL', value: person.digital_library_url }
      ];
      
      const completedFields = fields.filter(f => f.value);
      const emptyFields = fields.filter(f => !f.value);
      
      console.log(`   ✅ Câmpuri completate: ${completedFields.map(f => f.name).join(', ')}`);
      console.log(`   ❌ Câmpuri goale: ${emptyFields.map(f => f.name).join(', ')}`);
    });
    
    // Check productions data completeness
    console.log('\n🔍 Checking data completeness for productions...');
    const prodResult = await pool.query(`
      SELECT 
        COUNT(*) as total_productions,
        COUNT(description) as has_description,
        COUNT(synopsis) as has_synopsis,
        COUNT(awards) as has_awards,
        COUNT(crew) as has_crew,
        COUNT(cast_members) as has_cast_members,
        COUNT(team_members) as has_team_members,
        COUNT(program_notes) as has_program_notes,
        COUNT(internal_notes) as has_internal_notes,
        COUNT(bibliography) as has_bibliography,
        COUNT(digital_library_url) as has_digital_library_url,
        COUNT(wikipedia_url) as has_wikipedia_url,
        COUNT(imdb_url) as has_imdb_url,
        COUNT(cinemagia_url) as has_cinemagia_url,
        COUNT(trailer_url) as has_trailer_url,
        COUNT(official_site) as has_official_site,
        COUNT(image_url) as has_image_url
      FROM __production
    `);
    
    console.log('\n📊 Completitudea datelor pentru producții:');
    const prodData = prodResult.rows[0];
    console.log(`Total producții: ${prodData.total_productions}`);
    console.log(`Descriere: ${prodData.has_description} (${((prodData.has_description/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Sinopsis: ${prodData.has_synopsis} (${((prodData.has_synopsis/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Premii: ${prodData.has_awards} (${((prodData.has_awards/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Echipa tehnică: ${prodData.has_crew} (${((prodData.has_crew/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Distribuția: ${prodData.has_cast_members} (${((prodData.has_cast_members/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Membrii echipei: ${prodData.has_team_members} (${((prodData.has_team_members/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Note program: ${prodData.has_program_notes} (${((prodData.has_program_notes/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Note interne: ${prodData.has_internal_notes} (${((prodData.has_internal_notes/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Bibliografie: ${prodData.has_bibliography} (${((prodData.has_bibliography/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Digital library URL: ${prodData.has_digital_library_url} (${((prodData.has_digital_library_url/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Wikipedia URL: ${prodData.has_wikipedia_url} (${((prodData.has_wikipedia_url/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`IMDb URL: ${prodData.has_imdb_url} (${((prodData.has_imdb_url/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Cinemagia URL: ${prodData.has_cinemagia_url} (${((prodData.has_cinemagia_url/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Trailer URL: ${prodData.has_trailer_url} (${((prodData.has_trailer_url/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Site oficial: ${prodData.has_official_site} (${((prodData.has_official_site/prodData.total_productions)*100).toFixed(1)}%)`);
    console.log(`Image URL: ${prodData.has_image_url} (${((prodData.has_image_url/prodData.total_productions)*100).toFixed(1)}%)`);
    
    await pool.end();
    console.log('\n✅ Analysis complete!');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkDataCompleteness();
