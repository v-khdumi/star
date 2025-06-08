// Test file to debug Institution import
console.log('Testing Institution import...');

try {
  const Institution = require('./models/Institution');
  console.log('Institution import successful:', Institution);
  console.log('Institution.create method:', Institution.create);
  console.log('Institution methods:', Object.getOwnPropertyNames(Institution));
  console.log('Institution static methods:', Object.getOwnPropertyNames(Institution).filter(prop => typeof Institution[prop] === 'function'));
} catch (error) {
  console.error('Institution import failed:', error);
}
