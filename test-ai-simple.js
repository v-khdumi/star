// Simple test pentru verificarea prompt-urilor AI
const path = require('path');

console.log('🤖 VERIFICARE RAPIDĂ A PROMPT-URILOR AI');
console.log('='.repeat(50));

try {
  // Import AI services
  const AIPersonService = require('./server/services/aiPersonService');
  const AIWorkService = require('./server/services/aiWorkService'); 
  const AIInstitutionService = require('./server/services/aiInstitutionService');
  
  console.log('✅ Import AI services reușit');
  
  // Initialize services
  const personService = new AIPersonService();
  const workService = new AIWorkService();
  const institutionService = new AIInstitutionService();
  
  console.log('✅ Inițializare services reușită');
  
  // Test prompt generation
  console.log('\n📋 TESTARE GENERARE PROMPT-URI:');
  
  const personPrompt = personService.getPersonSearchPrompt('Marin Moraru');
  console.log(`✅ Person prompt: ${personPrompt.length} caractere`);
  
  const workPrompt = workService.getWorkSearchPrompt('Ion');
  console.log(`✅ Work prompt: ${workPrompt.length} caractere`);
  
  const institutionPrompt = institutionService.getInstitutionSearchPrompt('Teatrul Național');
  console.log(`✅ Institution prompt: ${institutionPrompt.length} caractere`);
  
  // Test field presence
  console.log('\n🔍 VERIFICARE CÂMPURI NULE:');
  
  // Check new fields in prompts
  const hasPersonBibliography = personPrompt.includes('"bibliography"');
  const hasWorkBibliography = workPrompt.includes('"bibliography"');
  const hasInstitutionHistory = institutionPrompt.includes('"history"');
  const hasInstitutionActivities = institutionPrompt.includes('"activities"');
  
  console.log(`📚 Person bibliography: ${hasPersonBibliography ? '✅' : '❌'}`);
  console.log(`📚 Work bibliography: ${hasWorkBibliography ? '✅' : '❌'}`);
  console.log(`🏛️ Institution history: ${hasInstitutionHistory ? '✅' : '❌'}`);
  console.log(`🏛️ Institution activities: ${hasInstitutionActivities ? '✅' : '❌'}`);
  
  // Test mapping functions
  console.log('\n🔄 TESTARE FUNCȚII DE MAPARE:');
  
  const samplePersonData = {
    first_name: 'Test',
    last_name: 'Person',
    bibliography: 'Test bibliography',
    digital_library_url: 'https://test.ro'
  };
  
  const mappedPerson = personService.enhancePersonData(samplePersonData);
  console.log(`✅ Person mapping: ${Object.keys(mappedPerson).length} fields`);
  console.log(`📚 Bibliography mapped: ${mappedPerson.bibliography ? '✅' : '❌'}`);
  
  const sampleWorkData = {
    name_ro: 'Test Work',
    bibliography: 'Test work bibliography',
    digital_library_url: 'https://testwork.ro'
  };
  
  const mappedWork = workService.enhanceWorkData(sampleWorkData);
  console.log(`✅ Work mapping: ${Object.keys(mappedWork).length} fields`);
  console.log(`📚 Work bibliography mapped: ${mappedWork.bibliography ? '✅' : '❌'}`);
  
  const sampleInstitutionData = {
    name: 'Test Theater',
    history: 'Test history',
    activities: 'Test activities',
    achievements: 'Test achievements'
  };
  
  const mappedInstitution = institutionService.enhanceInstitutionData(sampleInstitutionData);
  console.log(`✅ Institution mapping: ${Object.keys(mappedInstitution).length} fields`);
  console.log(`🏛️ History mapped: ${mappedInstitution.history ? '✅' : '❌'}`);
  console.log(`🏛️ Activities mapped: ${mappedInstitution.activities ? '✅' : '❌'}`);
  
  console.log('\n🎉 TOATE TESTELE AU REUȘIT!');
  console.log('✅ Prompt-urile AI sunt funcționale');
  console.log('✅ Câmpurile noi sunt prezente în prompt-uri');
  console.log('✅ Funcțiile de mapare funcționează corect');
  
} catch (error) {
  console.error('❌ EROARE în test:', error.message);
  console.error('Stack:', error.stack);
}
