// Simple test for production filtering
console.log('🧪 Testing production filters...');

async function testFilters() {
  const baseURL = 'http://localhost:3001/api';
  
  try {
    // Test filter options endpoint
    console.log('1. Testing filter options...');
    const filterResponse = await fetch(`${baseURL}/filter-options/productions`);
    const filterData = await filterResponse.json();
    console.log('✅ Filter options:', {
      success: filterData.success,
      genres: filterData.data.genres?.length || 0,
      types: filterData.data.types?.length || 0,
      cities: filterData.data.cities?.length || 0,
      institutions: filterData.data.institutions?.length || 0,
    });
    
    // Test productions endpoint without filters
    console.log('2. Testing productions without filters...');
    const allProds = await fetch(`${baseURL}/productions?page=1&limit=5`);
    const allData = await allProds.json();
    console.log(`✅ All productions: ${allData.data?.length || 0} items`);
    
    // Test productions with genre filter
    console.log('3. Testing productions with genre filter...');
    const dramaProds = await fetch(`${baseURL}/productions?page=1&limit=5&genre=Dramă`);
    const dramaData = await dramaProds.json();
    console.log(`✅ Drama productions: ${dramaData.data?.length || 0} items`);
    
    console.log('🎉 All filter tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Filter test failed:', error.message);
  }
}

// Run in browser console
if (typeof window !== 'undefined') {
  testFilters();
} else {
  console.log('Run this in browser console for fetch API support');
}