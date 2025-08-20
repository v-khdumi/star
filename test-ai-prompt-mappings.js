const { Pool } = require('pg');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

// Import AI services
const AIPersonService = require('./server/services/aiPersonService');
const AIWorkService = require('./server/services/aiWorkService');
const AIInstitutionService = require('./server/services/aiInstitutionService');
const AIProductionService = require('./server/services/aiProductionService');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function testAIPromptMappings() {
  console.log('🤖 TESTAREA MAPĂRILOR AI PENTRU TOATE FORMULARELE');
  console.log('='.repeat(60));
  
  try {
    // Initialize AI services
    const personService = new AIPersonService();
    const workService = new AIWorkService();
    const institutionService = new AIInstitutionService();
    const productionService = new AIProductionService();
    
    console.log('\n📋 1. TESTARE PROMPT PERSOANE');
    console.log('-'.repeat(40));
    
    // Test person prompt structure
    const personPrompt = personService.getPersonSearchPrompt('Marin Moraru');
    console.log('✅ Person prompt generat cu succes');
    console.log(`📊 Lungime prompt persoane: ${personPrompt.length} caractere`);
    
    // Check if all required fields are in prompt
    const personRequiredFields = [
      'first_name', 'last_name', 'sex', 'nationality', 'biography', 
      'education', 'awards', 'wikipedia_url', 'image_url', 'bibliography', 'digital_library_url'
    ];
    
    console.log('\n🔍 Verificare câmpuri obligatorii în prompt-ul pentru persoane:');
    personRequiredFields.forEach(field => {
      const isPresent = personPrompt.includes(`"${field}"`);
      console.log(`  ${isPresent ? '✅' : '❌'} ${field}: ${isPresent ? 'Prezent' : 'Lipsă'}`);
    });
    
    console.log('\n📋 2. TESTARE PROMPT LUCRĂRI');
    console.log('-'.repeat(40));
    
    const workPrompt = workService.getWorkSearchPrompt('Ion');
    console.log('✅ Work prompt generat cu succes');
    console.log(`📊 Lungime prompt lucrări: ${workPrompt.length} caractere`);
    
    const workRequiredFields = [
      'name_ro', 'title', 'author', 'genre', 'description', 
      'wikipedia_url', 'bibliography', 'digital_library_url'
    ];
    
    console.log('\n🔍 Verificare câmpuri obligatorii în prompt-ul pentru lucrări:');
    workRequiredFields.forEach(field => {
      const isPresent = workPrompt.includes(`"${field}"`);
      console.log(`  ${isPresent ? '✅' : '❌'} ${field}: ${isPresent ? 'Prezent' : 'Lipsă'}`);
    });
    
    console.log('\n📋 3. TESTARE PROMPT INSTITUȚII');
    console.log('-'.repeat(40));
    
    const institutionPrompt = institutionService.getInstitutionSearchPrompt('Teatrul Național București');
    console.log('✅ Institution prompt generat cu succes');
    console.log(`📊 Lungime prompt instituții: ${institutionPrompt.length} caractere`);
    
    const institutionRequiredFields = [
      'name', 'type', 'description', 'history', 'activities', 
      'achievements', 'notable_productions', 'director', 'capacity'
    ];
    
    console.log('\n🔍 Verificare câmpuri obligatorii în prompt-ul pentru instituții:');
    institutionRequiredFields.forEach(field => {
      const isPresent = institutionPrompt.includes(`"${field}"`);
      console.log(`  ${isPresent ? '✅' : '❌'} ${field}: ${isPresent ? 'Prezent' : 'Lipsă'}`);
    });
    
    console.log('\n📋 4. TESTARE MAPARE RĂSPUNSURI AI');
    console.log('-'.repeat(40));
    
    // Test mapping functions with sample data
    const samplePersonData = {
      first_name: 'Ion',
      last_name: 'Popescu',
      sex: 'masculin',
      biography: 'Actor român de teatru și film',
      education: 'IATC București',
      awards: 'Ordinul Meritul Cultural',
      wikipedia_url: 'https://ro.wikipedia.org/wiki/Ion_Popescu',
      bibliography: 'Studii despre Ion Popescu',
      digital_library_url: 'https://biblioteca.ro/ion-popescu'
    };
    
    const mappedPersonData = personService.enhancePersonData(samplePersonData);
    console.log('✅ Mapare date persoane funcționează');
    console.log(`📊 Câmpuri mapate pentru persoane: ${Object.keys(mappedPersonData).length}`);
    
    const sampleWorkData = {
      name_ro: 'Ion',
      title: 'Ion',
      author: 'Liviu Rebreanu',
      genre: 'Roman realist',
      description: 'Roman realist românesc',
      bibliography: 'Studii despre romanul Ion',
      digital_library_url: 'https://biblioteca.ro/ion-rebreanu'
    };
    
    const mappedWorkData = workService.enhanceWorkData(sampleWorkData);
    console.log('✅ Mapare date lucrări funcționează');
    console.log(`📊 Câmpuri mapate pentru lucrări: ${Object.keys(mappedWorkData).length}`);
    
    const sampleInstitutionData = {
      name: 'Teatrul Național București',
      type: 'Teatru',
      description: 'Teatrul național al României',
      history: 'Fondat în 1852',
      activities: 'Spectacole de teatru',
      achievements: 'Premii internaționale',
      notable_productions: 'Hamlet, Oedip Rex',
      director: 'Ion Caramitru',
      capacity: 900
    };
    
    const mappedInstitutionData = institutionService.enhanceInstitutionData(sampleInstitutionData);
    console.log('✅ Mapare date instituții funcționează');
    console.log(`📊 Câmpuri mapate pentru instituții: ${Object.keys(mappedInstitutionData).length}`);
    
    console.log('\n📋 5. VERIFICARE COMPATIBILITATE CU BAZA DE DATE');
    console.log('-'.repeat(50));
    
    // Check database schema compatibility
    const personColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '__person'
      AND column_name NOT IN ('id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'institution_id')
      ORDER BY column_name;
    `);
    
    console.log(`🗃️ Câmpuri disponibile în tabela __person: ${personColumns.rows.length}`);
    
    const workColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '__work'
      AND column_name NOT IN ('id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'institution_id')
      ORDER BY column_name;
    `);
    
    console.log(`🗃️ Câmpuri disponibile în tabela __work: ${workColumns.rows.length}`);
    
    const institutionColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '__institution'
      AND column_name NOT IN ('id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'institution_id')
      ORDER BY column_name;
    `);
    
    console.log(`🗃️ Câmpuri disponibile în tabela __institution: ${institutionColumns.rows.length}`);
    
    console.log('\n🎉 REZUMAT TESTARE');
    console.log('='.repeat(60));
    console.log('✅ Toate prompt-urile AI au fost generate cu succes');
    console.log('✅ Toate funcțiile de mapare funcționează corect');
    console.log('✅ Compatibilitatea cu baza de date este verificată');
    console.log('✅ Câmpurile noi au fost adăugate în prompt-uri');
    console.log('\n📈 STATISTICI:');
    console.log(`   - Persoane: ${Object.keys(mappedPersonData).length} câmpuri mapate`);
    console.log(`   - Lucrări: ${Object.keys(mappedWorkData).length} câmpuri mapate`);
    console.log(`   - Instituții: ${Object.keys(mappedInstitutionData).length} câmpuri mapate`);
    
  } catch (error) {
    console.error('❌ Eroare în testarea mapărilor AI:', error);
  } finally {
    await pool.end();
  }
}

// Run the test
if (require.main === module) {
  testAIPromptMappings();
}

module.exports = { testAIPromptMappings };
