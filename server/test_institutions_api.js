const fetch = require('node-fetch');

async function testInstitutionsAPI() {
  try {
    console.log('Testing institutions API endpoint...');
    
    // Test without search
    const response = await fetch('http://localhost:3001/api/institutions?limit=100');
    const data = await response.json();
    
    console.log('API Response success:', data.success);
    console.log('Total institutions returned:', data.data?.length || 0);
    
    // Look for our newly created institution
    const nottara = data.data?.find(inst => inst.id === 98);
    if (nottara) {
      console.log('✅ Found Teatrul Nottara in API response:', nottara);
    } else {
      console.log('❌ Teatrul Nottara NOT found in API response');
      console.log('Last 5 institutions from API:', data.data?.slice(-5) || []);
    }
    
    // Test with search for "Nottara"
    console.log('\nTesting search for "Nottara"...');
    const searchResponse = await fetch('http://localhost:3001/api/institutions?search=Nottara');
    const searchData = await searchResponse.json();
    
    console.log('Search results:', searchData.data?.length || 0, 'institutions');
    if (searchData.data?.length > 0) {
      console.log('Search results:', searchData.data);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testInstitutionsAPI();
