const fs = require('fs');
const path = require('path');

console.log('🔍 DEBUG TEST - Checking file paths and content...\n');

const profileModalPath = path.join(__dirname, 'src', 'components', 'works', 'ProfileModal.js');
console.log('ProfileModal path:', profileModalPath);
console.log('ProfileModal exists:', fs.existsSync(profileModalPath));

if (fs.existsSync(profileModalPath)) {
  const content = fs.readFileSync(profileModalPath, 'utf8');
  console.log('Content length:', content.length);
  console.log('Has EditableDropdownSection import:', content.includes('import EditableDropdownSection'));
  console.log('Has publication_year field:', content.includes('fieldName="publication_year"'));
  console.log('Has publisher field:', content.includes('fieldName="publisher"'));
  console.log('Has author field:', content.includes('fieldName="author"'));
  console.log('Has is_active field:', content.includes('currentData.is_active'));
}

console.log('\n✅ Debug complete!');
