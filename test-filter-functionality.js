// Test filtering functionality
const fetch = require('node-fetch');

console.log('🧪 Testing Production Filters Functionality...');

// Test the productions endpoint with various filters
const testFiltering = async () => {
  const baseUrl = 'http://localhost:3001/api/productions';
  
  try {
    // Test 1: No filters
    console.log('📝 Test 1: Fetching all productions');
    let response = await fetch(baseUrl + '?page=1&limit=5');
    let data = await response.json();
    console.log(`✅ All productions: ${data.data?.length || 0} items, total: ${data.pagination?.total || data.total}`);
    
    // Test 2: Genre filter
    console.log('📝 Test 2: Filtering by genre "Dramă"');
    response = await fetch(baseUrl + '?page=1&limit=5&genre=Dramă');
    data = await response.json();
    console.log(`✅ Drama productions: ${data.data?.length || 0} items`);
    
    // Test 3: Type filter  
    console.log('📝 Test 3: Filtering by type "Spectacol teatral"');
    response = await fetch(baseUrl + '?page=1&limit=5&type=Spectacol teatral');
    data = await response.json();
    console.log(`✅ Theater productions: ${data.data?.length || 0} items`);
    
    // Test 4: Combined filters
    console.log('📝 Test 4: Combined filters (genre + type)');
    response = await fetch(baseUrl + '?page=1&limit=5&genre=Dramă&type=Spectacol teatral');
    data = await response.json();
    console.log(`✅ Drama + Theater productions: ${data.data?.length || 0} items`);
    
    console.log('🎉 Filter functionality tests completed!');
  } catch (error) {
    console.error('❌ Error testing filters:', error);
  }
};

testFiltering();
