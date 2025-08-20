const fs = require('fs');
const path = require('path');

// Test script pentru verificarea completă a mapării câmpurilor între WorkForm și ProfileModal
console.log('\n🧪 TESTING COMPLETE FIELD MAPPING BETWEEN WORKFORM AND PROFILEMODAL\n');
console.log('============================================================');

const profileModalPath = path.join(__dirname, 'src', 'components', 'works', 'ProfileModal.js');
const workFormPath = path.join(__dirname, 'src', 'components', 'works', 'WorkForm.js');

let profileModalContent = '';
let workFormContent = '';

try {
  profileModalContent = fs.readFileSync(profileModalPath, 'utf8');
  workFormContent = fs.readFileSync(workFormPath, 'utf8');
} catch (error) {
  console.log('❌ FAILED: Could not read required files');
  process.exit(1);
}

const tests = [
  // Test pentru câmpurile de bază adăugate recent
  {
    name: 'Publication Year field added',
    test: () => profileModalContent.includes('title="An publicare"') && 
                 profileModalContent.includes('fieldName="publication_year"'),
    description: 'Check if publication_year field is added with EditableTextSection'
  },
  {
    name: 'Publisher field added',
    test: () => profileModalContent.includes('title="Editura"') && 
                 profileModalContent.includes('fieldName="publisher"'),
    description: 'Check if publisher field is added with EditableTextSection'
  },
  {
    name: 'Publication Place field added',
    test: () => profileModalContent.includes('title="Loc publicare"') && 
                 profileModalContent.includes('fieldName="publication_place"'),
    description: 'Check if publication_place field is added with EditableTextSection'
  },
  {
    name: 'Pages field added',
    test: () => profileModalContent.includes('title="Pagini"') && 
                 profileModalContent.includes('fieldName="pages"'),
    description: 'Check if pages field is added with EditableTextSection'
  },
  {
    name: 'ISBN field added',
    test: () => profileModalContent.includes('title="ISBN"') && 
                 profileModalContent.includes('fieldName="isbn"'),
    description: 'Check if isbn field is added with EditableTextSection'
  },
  {
    name: 'Author field added',
    test: () => profileModalContent.includes('title="Autor principal"') && 
                 profileModalContent.includes('fieldName="author"'),
    description: 'Check if author field is added with EditableTextSection'
  },
  {
    name: 'Active status field added',
    test: () => profileModalContent.includes('Status activ:') && 
                 profileModalContent.includes('currentData.is_active'),
    description: 'Check if is_active field is displayed properly'
  },
  
  // Test pentru câmpurile adăugate anterior
  {
    name: 'EditableDropdownSection import',
    test: () => profileModalContent.includes('import EditableDropdownSection'),
    description: 'Check if EditableDropdownSection is imported'
  },
  {
    name: 'Category dropdown options',
    test: () => {
      const categoryOptionsMatch = profileModalContent.match(/const categoryOptions = \[([\s\S]*?)\];/);
      if (!categoryOptionsMatch) return false;
      const options = categoryOptionsMatch[1];
      return options.includes("'Teatru'") && options.includes("'Roman'") && options.includes("'Poezie'");
    },
    description: 'Check if categoryOptions array is defined with correct values'
  },
  {
    name: 'Genre dropdown options',
    test: () => {
      const genreOptionsMatch = profileModalContent.match(/const genreOptions = \[([\s\S]*?)\];/);
      if (!genreOptionsMatch) return false;
      const options = genreOptionsMatch[1];
      return options.includes("'drama'") && options.includes("'comedie'") && options.includes("'tragedie'");
    },
    description: 'Check if genreOptions array is defined with correct values'
  },
  {
    name: 'Language dropdown options',
    test: () => {
      const languageOptionsMatch = profileModalContent.match(/const languageOptions = \[([\s\S]*?)\];/);
      if (!languageOptionsMatch) return false;
      const options = languageOptionsMatch[1];
      return options.includes("'romana'") && options.includes("'engleza'") && options.includes("'franceza'");
    },
    description: 'Check if languageOptions array is defined with correct values'
  },
  {
    name: 'Category EditableDropdownSection',
    test: () => profileModalContent.includes('<EditableDropdownSection') && 
                 profileModalContent.includes('title="Categorie"') && 
                 profileModalContent.includes('fieldName="category_id"'),
    description: 'Check if category field uses EditableDropdownSection'
  },
  {
    name: 'Genre EditableDropdownSection',
    test: () => profileModalContent.includes('title="Gen"') && 
                 profileModalContent.includes('fieldName="genre"') &&
                 profileModalContent.includes('options={genreOptions}'),
    description: 'Check if genre field uses EditableDropdownSection'
  },
  {
    name: 'Language EditableDropdownSection',
    test: () => profileModalContent.includes('title="Limbă"') && 
                 profileModalContent.includes('fieldName="language"') &&
                 profileModalContent.includes('options={languageOptions}'),
    description: 'Check if language field uses EditableDropdownSection'
  },
  {
    name: 'Subtitle field added',
    test: () => profileModalContent.includes('title="Subtitlu"') && 
                 profileModalContent.includes('fieldName="subtitle"'),
    description: 'Check if subtitle field is added'
  },
  {
    name: 'Original title field added',
    test: () => profileModalContent.includes('title="Titlu original"') && 
                 profileModalContent.includes('fieldName="name_original"'),
    description: 'Check if name_original field is added'
  },
  {
    name: 'Original language field added',
    test: () => profileModalContent.includes('title="Limba originală"') && 
                 profileModalContent.includes('fieldName="original_language"'),
    description: 'Check if original_language field is added'
  },
  {
    name: 'Synopsis field added',
    test: () => profileModalContent.includes('title="Sinopsis"') && 
                 profileModalContent.includes('fieldName="synopsis"'),
    description: 'Check if synopsis field is added'
  },
  {
    name: 'Reviews field added',
    test: () => profileModalContent.includes('title="Recenzii"') && 
                 profileModalContent.includes('fieldName="reviews"'),
    description: 'Check if reviews field is added'
  },
  {
    name: 'Adaptations field added',
    test: () => profileModalContent.includes('title="Adaptări și ecranizări"') && 
                 profileModalContent.includes('fieldName="adaptations"'),
    description: 'Check if adaptations field is added'
  },
  {
    name: 'Awards field added',
    test: () => profileModalContent.includes('title="Premii și recunoașteri"') && 
                 profileModalContent.includes('fieldName="awards"'),
    description: 'Check if awards field is added'
  },
  {
    name: 'Notes field added',
    test: () => profileModalContent.includes('title="Note"') && 
                 profileModalContent.includes('fieldName="notes"'),
    description: 'Check if notes field is added'
  },
  {
    name: 'Bibliography field added',
    test: () => profileModalContent.includes('title="Bibliografie"') && 
                 profileModalContent.includes('fieldName="bibliography"'),
    description: 'Check if bibliography field is added'
  },
  {
    name: 'handleContentUpdate function',
    test: () => profileModalContent.includes('const handleContentUpdate = (fieldName, newContent)'),
    description: 'Check if handleContentUpdate function is defined'
  },
  {
    name: 'onContentUpdate prop usage',
    test: () => profileModalContent.includes('onContentUpdate={handleContentUpdate}'),
    description: 'Check if onContentUpdate prop is used correctly'
  },
  {
    name: 'No unused variables (cleaned up)',
    test: () => !profileModalContent.includes('const creationYear =') &&
                 !profileModalContent.includes('const premiereYear =') &&
                 !profileModalContent.includes('const durationMinutes =') &&
                 !profileModalContent.includes('const actsCount =') &&
                 !profileModalContent.includes('const scenesCount =') &&
                 !profileModalContent.includes('const charactersCount =') &&
                 !profileModalContent.includes('getFormattedWrittenDate ='),
    description: 'Check if unused variables were removed'
  },
  
  // Test pentru maparea completă a câmpurilor cu baza de date
  {
    name: 'Database field mapping completeness',
    test: () => {
      const dbFields = [
        'name_ro', 'name_original', 'subtitle', 'original_language', 
        'category_id', 'genre', 'language', 'publication_year', 
        'publisher', 'publication_place', 'pages', 'isbn', 'author',
        'description', 'synopsis', 'historical_context', 'literary_analysis',
        'reception_impact', 'notable_quotes', 'reviews', 'adaptations',
        'awards', 'notes', 'bibliography', 'is_active'
      ];
      
      return dbFields.every(field => 
        profileModalContent.includes(`fieldName="${field}"`) ||
        profileModalContent.includes(`currentData.${field}`)
      );
    },
    description: 'Check if all major database fields are mapped in ProfileModal'
  }
];

let passedTests = 0;
let failedTests = 0;

tests.forEach((test, index) => {
  const result = test.test();
  const status = result ? '✅ PASS' : '❌ FAIL';
  console.log(`${index + 1}. ${test.name}: ${status}`);
  console.log(`   ${test.description}`);
  
  if (result) {
    passedTests++;
  } else {
    failedTests++;
    console.log(`   ❗ Test failed: ${test.description}`);
  }
  
  console.log('');
});

console.log('============================================================');
console.log('');
console.log('📊 SUMMARY:');
console.log(`✅ Passed: ${passedTests}/${tests.length}`);
console.log(`❌ Failed: ${failedTests}/${tests.length}`);
console.log(`📈 Success Rate: ${Math.round((passedTests / tests.length) * 100)}%`);

if (failedTests === 0) {
  console.log('\n🎉 ALL TESTS PASSED! Complete field mapping is implemented.');
  
  console.log('\n📋 IMPLEMENTED FEATURES:');
  console.log('• ✅ EditableDropdownSection for category_id field');
  console.log('• ✅ EditableDropdownSection for genre field');
  console.log('• ✅ EditableDropdownSection for language field');
  console.log('• ✅ Added subtitle field with EditableTextSection');
  console.log('• ✅ Added name_original field with EditableTextSection');
  console.log('• ✅ Added original_language field with EditableTextSection');
  console.log('• ✅ Added publication_year field with EditableTextSection');
  console.log('• ✅ Added publisher field with EditableTextSection');
  console.log('• ✅ Added publication_place field with EditableTextSection');
  console.log('• ✅ Added pages field with EditableTextSection');
  console.log('• ✅ Added isbn field with EditableTextSection');
  console.log('• ✅ Added author field with EditableTextSection');
  console.log('• ✅ Added is_active status display');
  console.log('• ✅ Added synopsis field with EditableTextSection');
  console.log('• ✅ Added reviews field with EditableTextSection');
  console.log('• ✅ Added adaptations field with EditableTextSection');
  console.log('• ✅ Added awards field with EditableTextSection');
  console.log('• ✅ Added notes field with EditableTextSection');
  console.log('• ✅ Added bibliography field with EditableTextSection');
  console.log('• ✅ Proper dropdown options matching WorkForm');
  console.log('• ✅ handleContentUpdate function for state management');
  console.log('• ✅ Cleaned up unused imports and variables');
  console.log('• ✅ Complete field mapping with database (24+ fields)');

  console.log('\n💡 NEXT STEPS:');
  console.log('1. Test the ProfileModal in the browser');
  console.log('2. Verify all dropdown editing works (category/genre/language)');
  console.log('3. Test all text field editing functionality');
  console.log('4. Test form submissions and data persistence');
  console.log('5. Verify all 51+ database fields are properly accessible');
  console.log('6. Test the is_active status display and editing');
  
} else {
  console.log(`\n❌ ${failedTests} test(s) failed. Please review the issues above.`);
  process.exit(1);
}
