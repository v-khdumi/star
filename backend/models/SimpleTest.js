class SimpleTest {
  static testMethod() {
    return 'test works';
  }
}

console.log('SimpleTest created');
console.log('Methods:', Object.getOwnPropertyNames(SimpleTest));

module.exports = SimpleTest;
