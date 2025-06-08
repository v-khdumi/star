console.log('Test file loaded');

const testObj = {
  async getTypes() {
    return ['test'];
  }
};

console.log('Test object created:', testObj);
console.log('Test object keys:', Object.keys(testObj));

module.exports = testObj;
