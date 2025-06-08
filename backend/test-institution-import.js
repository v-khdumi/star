// Test file to check Institution import
console.log('Testing Institution import...');

try {
  const Institution = require('./models/Institution');
  console.log('Institution imported successfully:', Institution);
  console.log('Institution type:', typeof Institution);
  console.log('Institution.name:', Institution.name);
  console.log('Institution.create:', typeof Institution.create);
  console.log('Institution methods:', Object.getOwnPropertyNames(Institution));
} catch (error) {
  console.error('Error importing Institution:', error);
}
