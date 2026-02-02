// Test frontend API connection to filter endpoints
const testFrontendApi = async () => {
  try {
    console.log('🧪 Testing Frontend API Connection...');
    
    // Test production filters
    const response = await fetch('http://localhost:3001/api/filter-options/productions');
    const data = await response.json();
    
    console.log('✅ Frontend API Response:', data);
    console.log('📊 Data Summary:', {
      success: data.success,
      genres: data.data?.genres?.length || 0,
      types: data.data?.types?.length || 0,
      cities: data.data?.cities?.length || 0,
      institutions: data.data?.institutions?.length || 0
    });
    
    return data;
  } catch (error) {
    console.error('❌ Frontend API Error:', error);
    throw error;
  }
};

// Test the API adapter
import('./src/services/apiAdapter.js').then(module => {
  const apiAdapter = module.default;
  
  console.log('🧪 Testing API Adapter...');
  
  apiAdapter.getProductionFilterOptions().then(result => {
    console.log('✅ API Adapter Response:', result);
    console.log('📊 Adapter Data Summary:', {
      success: result.success,
      genres: result.data?.genres?.length || 0,
      types: result.data?.types?.length || 0,
      cities: result.data?.cities?.length || 0,
      institutions: result.data?.institutions?.length || 0
    });
  }).catch(error => {
    console.error('❌ API Adapter Error:', error);
  });
});

// Run direct test
testFrontendApi();
