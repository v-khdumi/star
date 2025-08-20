async function testAPI() {
  try {
    console.log('🔍 Testing API endpoints...\n');
    
    // Test institution filter options
    console.log('1. Testing /api/filter-options/institutions');
    const institutionResponse = await fetch('http://localhost:3001/api/filter-options/institutions');
    const institutionData = await institutionResponse.json();
    console.log('Institution Filter Options Response:');
    console.log(JSON.stringify(institutionData, null, 2));
    
    console.log('\n' + '='.repeat(80) + '\n');
    
    // Test production filter options
    console.log('2. Testing /api/filter-options/productions');
    const productionResponse = await fetch('http://localhost:3001/api/filter-options/productions');
    const productionData = await productionResponse.json();
    console.log('Production Filter Options Response:');
    console.log(JSON.stringify(productionData, null, 2));
    
  } catch (error) {
    console.error('❌ Error testing API:', error);
  }
}

testAPI();
