// Test script to verify diacritics normalization
const { normalizeText } = require('./utils/textUtils');

// Test cases with Romanian diacritics
const testCases = [
  {
    input: "Ștefan Bănulescu",
    expected: "stefan banulescu",
    description: "Standard Romanian name with diacritics"
  },
  {
    input: "Teatrul Național din București",
    expected: "teatrul national din bucuresti",
    description: "Institution name with diacritics"
  },
  {
    input: "Pădurea Spânzuraților",
    expected: "padurea spanzuratilor",
    description: "Work title with diacritics"
  },
  {
    input: "Cântecul lui Eminescu",
    expected: "cantecul lui eminescu",
    description: "Title with â and î diacritics"
  },
  {
    input: "Întâlnirea extraordinară",
    expected: "intalnirea extraordinara",
    description: "Multiple diacritics in title"
  },
  {
    input: "Să nu uităm",
    expected: "sa nu uitam",
    description: "Text with ă diacritics"
  }
];

console.log('🧪 Testing diacritics normalization...\n');

let allPassed = true;

testCases.forEach((testCase, index) => {
  const result = normalizeText(testCase.input);
  const passed = result === testCase.expected;
  
  console.log(`Test ${index + 1}: ${testCase.description}`);
  console.log(`  Input:    "${testCase.input}"`);
  console.log(`  Expected: "${testCase.expected}"`);
  console.log(`  Got:      "${result}"`);
  console.log(`  Status:   ${passed ? '✅ PASSED' : '❌ FAILED'}`);
  console.log('');
  
  if (!passed) {
    allPassed = false;
  }
});

console.log(`\n📊 Overall result: ${allPassed ? '✅ All tests passed!' : '❌ Some tests failed!'}`);

if (allPassed) {
  console.log('🎉 Diacritics normalization is working correctly!');
} else {
  console.log('⚠️  Please check the normalization logic.');
}

// Test search relevance scenarios
console.log('\n🔍 Testing search relevance scenarios...\n');

const searchScenarios = [
  {
    query: "stefan",
    shouldMatch: ["Ștefan Bănulescu", "Stefan Popescu", "Ștefan Hrusca"],
    description: "Query without diacritics should match names with diacritics"
  },
  {
    query: "teatrul",
    shouldMatch: ["Teatrul Național", "Teatrul de Stat", "Teatrul Municipal"],
    description: "Institution search should work with or without diacritics"
  },
  {
    query: "padurea",
    shouldMatch: ["Pădurea Spânzuraților", "Pădurea de fagi"],
    description: "Work title search should handle diacritics"
  }
];

searchScenarios.forEach((scenario, index) => {
  console.log(`Scenario ${index + 1}: ${scenario.description}`);
  console.log(`  Query: "${scenario.query}"`);
  console.log(`  Should match:`);
  
  const normalizedQuery = normalizeText(scenario.query);
  
  scenario.shouldMatch.forEach(item => {
    const normalizedItem = normalizeText(item);
    const matches = normalizedItem.includes(normalizedQuery);
    console.log(`    - "${item}" → "${normalizedItem}" → ${matches ? '✅ MATCH' : '❌ NO MATCH'}`);
  });
  
  console.log('');
});

module.exports = {
  runTests: () => allPassed
};