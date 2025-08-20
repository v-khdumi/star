const fs = require('fs');
const path = require('path');

console.log('🎭 QUICK TEST - Production ProfileModal');

const filePath = path.join(__dirname, 'src', 'components', 'productions', 'ProfileModal.js');
console.log('File path:', filePath);
console.log('File exists:', fs.existsSync(filePath));

if (fs.existsSync(filePath)) {
  const content = fs.readFileSync(filePath, 'utf8');
  console.log('File size:', content.length);
  console.log('Has EditableDropdownSection:', content.includes('EditableDropdownSection'));
  console.log('Has production_type field:', content.includes('fieldName="production_type"'));
  console.log('Has director field:', content.includes('fieldName="director"'));
  console.log('Has critical_reception field:', content.includes('fieldName="critical_reception"'));
  console.log('Field count with fieldName=:', (content.match(/fieldName="/g) || []).length);
}

console.log('✅ Quick test complete!');
