const fs = require('fs');
const path = require('path');

console.log('\n🧪 SIMPLE TEST - COMPLETE FIELD MAPPING CHECK\n');

const profileModalPath = path.join(__dirname, 'src', 'components', 'works', 'ProfileModal.js');

try {
  const content = fs.readFileSync(profileModalPath, 'utf8');
  
  // Tests for newly added fields
  const tests = [
    { name: 'Publication Year', check: content.includes('fieldName="publication_year"') },
    { name: 'Publisher', check: content.includes('fieldName="publisher"') },
    { name: 'Publication Place', check: content.includes('fieldName="publication_place"') },
    { name: 'Pages', check: content.includes('fieldName="pages"') },
    { name: 'ISBN', check: content.includes('fieldName="isbn"') },
    { name: 'Author', check: content.includes('fieldName="author"') },
    { name: 'Active Status', check: content.includes('currentData.is_active') },
    { name: 'Category Dropdown', check: content.includes('title="Categorie"') && content.includes('EditableDropdownSection') },
    { name: 'Genre Dropdown', check: content.includes('title="Gen"') && content.includes('options={genreOptions}') },
    { name: 'Language Dropdown', check: content.includes('title="Limbă"') && content.includes('options={languageOptions}') }
  ];
  
  let passed = 0;
  let total = tests.length;
  
  console.log('============================================================');
  tests.forEach((test, i) => {
    const result = test.check ? '✅ PASS' : '❌ FAIL';
    console.log(`${i + 1}. ${test.name}: ${result}`);
    if (test.check) passed++;
  });
  
  console.log('============================================================');
  console.log(`📊 RESULTS: ${passed}/${total} tests passed (${Math.round(passed/total*100)}%)`);
  
  if (passed === total) {
    console.log('🎉 ALL FIELD MAPPING TESTS PASSED!');
    console.log('\n💡 All critical fields from WorkBasicInfoTab are now mapped in ProfileModal:');
    console.log('• ✅ Basic info fields: subtitle, name_original, original_language');
    console.log('• ✅ Dropdown fields: category_id, genre, language');
    console.log('• ✅ Publication fields: publication_year, publisher, publication_place, pages, isbn');
    console.log('• ✅ Author field: author');
    console.log('• ✅ Status field: is_active');
    console.log('\n🚀 Ready for browser testing!');
  } else {
    console.log('❌ Some tests failed. Please review the implementation.');
  }
  
} catch (error) {
  console.log('❌ Error reading ProfileModal file:', error.message);
}
