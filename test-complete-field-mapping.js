/**
 * Test script pentru verificarea mapării complete a câmpurilor
 * între WorkForm și ProfileModal
 */

const fs = require('fs');
const path = require('path');

// Funcție pentru citirea fișierelor
function readFile(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    console.error(`❌ Error reading ${filePath}:`, error.message);
    return null;
  }
}

// Paths
const workFormPath = './src/components/works/WorkForm.js';
const workBasicInfoTabPath = './src/components/works/WorkBasicInfoTab.js';
const profileModalPath = './src/components/works/ProfileModal.js';

console.log('🔍 VERIFICARE MAPARE COMPLETĂ CÂMPURI WORK\n');

// Citire fișiere
const workFormContent = readFile(workFormPath);
const workBasicInfoTabContent = readFile(workBasicInfoTabPath);
const profileModalContent = readFile(profileModalPath);

if (!workFormContent || !workBasicInfoTabContent || !profileModalContent) {
  console.log('❌ Nu s-au putut citi toate fișierele necesare');
  process.exit(1);
}

// Lista completă de câmpuri din baza de date (51 câmpuri)
const allDatabaseFields = [
  'id', 'name_ro', 'name_original', 'subtitle', 'original_language',
  'category_id', 'genre', 'language', 'short_desc', 'synopsis',
  'publication_year', 'publisher', 'publication_place', 'pages', 'isbn',
  'author', 'year_written', 'premiere_year', 'creation_year',
  'duration_minutes', 'acts_count', 'scenes_count', 'characters_count',
  'historical_context', 'literary_analysis', 'reception_impact',
  'notable_quotes', 'reviews', 'adaptations', 'awards', 'notes',
  'bibliography', 'wikipedia_url', 'goodreads_url', 'digital_library_url',
  'imdb_url', 'cinemagia_url', 'trailer_url', 'external_url_1',
  'external_url_2', 'external_url_3', 'external_url_4', 'external_url_5',
  'image', 'image_alt_text', 'image_caption', 'is_active',
  'created_at', 'updated_at', 'type', 'subgenre', 'city', 'country'
];

// Câmpurile de bază din WorkBasicInfoTab care ar trebui să fie editabile în ProfileModal
const basicInfoEditableFields = [
  'name_ro', 'name_original', 'subtitle', 'original_language',
  'category_id', 'genre', 'language', 'publication_year', 
  'publisher', 'publication_place', 'pages', 'isbn', 'author', 'is_active'
];

// Câmpurile adăugate în ProfileModal (noi)
const newProfileModalFields = [
  'synopsis', 'reviews', 'adaptations', 'awards', 'notes', 'bibliography'
];

console.log('📋 VERIFICARE CÂMPURI EDITABILE ÎN PROFILEMODAL\n');

let testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

function addTestResult(testName, passed, details = '') {
  testResults.tests.push({ testName, passed, details });
  if (passed) {
    testResults.passed++;
    console.log(`✅ ${testName}`);
  } else {
    testResults.failed++;
    console.log(`❌ ${testName}${details ? ': ' + details : ''}`);
  }
}

// Test 1-14: Verificare câmpuri de bază din WorkBasicInfoTab
basicInfoEditableFields.forEach((field, index) => {
  const testNum = index + 1;
  
  if (field === 'is_active') {
    // Special test for is_active checkbox display
    const hasActiveStatus = profileModalContent.includes('Status activ:') &&
                           profileModalContent.includes('currentData.is_active');
    addTestResult(
      `Test ${testNum}: Campo ${field} (status display)`,
      hasActiveStatus,
      hasActiveStatus ? '' : 'Status activ nu este afișat'
    );
  } else if (['category_id', 'genre', 'language'].includes(field)) {
    // Test pentru dropdown fields
    const hasEditableDropdown = profileModalContent.includes(`fieldName="${field}"`) &&
                                profileModalContent.includes('EditableDropdownSection');
    addTestResult(
      `Test ${testNum}: Campo ${field} (EditableDropdownSection)`,
      hasEditableDropdown,
      hasEditableDropdown ? '' : 'EditableDropdownSection nu este prezent'
    );
  } else {
    // Test pentru text fields
    const hasEditableText = profileModalContent.includes(`fieldName="${field}"`) &&
                           profileModalContent.includes('EditableTextSection');
    addTestResult(
      `Test ${testNum}: Campo ${field} (EditableTextSection)`,
      hasEditableText,
      hasEditableText ? '' : 'EditableTextSection nu este prezent'
    );
  }
});

// Test 15-20: Verificare câmpuri noi adăugate
newProfileModalFields.forEach((field, index) => {
  const testNum = basicInfoEditableFields.length + index + 1;
  const hasEditableText = profileModalContent.includes(`fieldName="${field}"`) &&
                         profileModalContent.includes('EditableTextSection');
  addTestResult(
    `Test ${testNum}: Campo nou ${field} (EditableTextSection)`,
    hasEditableText,
    hasEditableText ? '' : 'Câmp nou nu este prezent'
  );
});

// Test 21: Verificare import EditableDropdownSection
const testNum21 = basicInfoEditableFields.length + newProfileModalFields.length + 1;
const hasDropdownImport = profileModalContent.includes("import EditableDropdownSection from '../common/EditableDropdownSection'");
addTestResult(
  `Test ${testNum21}: Import EditableDropdownSection`,
  hasDropdownImport
);

// Test 22: Verificare dropdown options arrays
const testNum22 = testNum21 + 1;
const hasDropdownOptions = profileModalContent.includes('categoryOptions') &&
                          profileModalContent.includes('genreOptions') &&
                          profileModalContent.includes('languageOptions');
addTestResult(
  `Test ${testNum22}: Dropdown options arrays`,
  hasDropdownOptions
);

// Test 23: Verificare handleContentUpdate function
const testNum23 = testNum22 + 1;
const hasContentUpdateFunction = profileModalContent.includes('const handleContentUpdate = (fieldName, newContent)');
addTestResult(
  `Test ${testNum23}: handleContentUpdate function`,
  hasContentUpdateFunction
);

// Test 24: Verificare că nu mai sunt variabile nefolosite
const testNum24 = testNum23 + 1;
const hasNoUnusedVars = !profileModalContent.includes('publicationPlace') && // removed
                       !profileModalContent.includes('getFormattedPublicationDate'); // removed
addTestResult(
  `Test ${testNum24}: Curățare variabile nefolosite`,
  hasNoUnusedVars,
  hasNoUnusedVars ? '' : 'Încă există variabile nefolosite'
);

// Afișare rezultate finale
console.log('\n' + '='.repeat(60));
console.log('📊 REZULTATE FINALE TESTARE');
console.log('='.repeat(60));
console.log(`✅ Teste trecute: ${testResults.passed}`);
console.log(`❌ Teste eșuate: ${testResults.failed}`);
console.log(`📈 Rata de succes: ${((testResults.passed / (testResults.passed + testResults.failed)) * 100).toFixed(1)}%`);

if (testResults.failed === 0) {
  console.log('\n🎉 TOATE TESTELE AU TRECUT! Maparea câmpurilor este completă.');
  console.log('\n📋 ProfileModal acum include:');
  console.log('   • Toate câmpurile de bază din WorkBasicInfoTab');
  console.log('   • Componente EditableDropdownSection pentru dropdown fields');
  console.log('   • Componente EditableTextSection pentru text fields');
  console.log('   • Afișare status pentru câmpul is_active');
  console.log('   • Câmpuri noi: synopsis, reviews, adaptations, awards, notes, bibliography');
  console.log('   • Cod curat fără variabile nefolosite');
} else {
  console.log('\n⚠️ Unele teste au eșuat. Verifică detaliile de mai sus.');
}

console.log('\n' + '='.repeat(60));
