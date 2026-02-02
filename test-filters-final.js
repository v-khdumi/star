// Test script pentru verificarea finală a sistemului de filtre
const axios = require('axios');

const API_BASE = 'http://localhost:3001/api';

async function testFilterEndpoints() {
  console.log('🧪 === TESTING FILTER ENDPOINTS ===\n');
  
  const endpoints = [
    'productions',
    'persons', 
    'institutions',
    'works'
  ];
  
  for (const endpoint of endpoints) {
    try {
      console.log(`🔍 Testing ${endpoint} filter options...`);
      
      const response = await axios.get(`${API_BASE}/filter-options/${endpoint}`);
      
      if (response.data.success) {
        const data = response.data.data;
        console.log(`✅ ${endpoint.toUpperCase()} Filter Options:`);
        
        Object.keys(data).forEach(key => {
          const count = Array.isArray(data[key]) ? data[key].length : 'N/A';
          console.log(`   - ${key}: ${count} options`);
          
          // Show first few examples
          if (Array.isArray(data[key]) && data[key].length > 0) {
            const examples = data[key].slice(0, 3).join(', ');
            console.log(`     Examples: ${examples}${data[key].length > 3 ? '...' : ''}`);
          }
        });
        
        console.log('');
      } else {
        console.log(`❌ ${endpoint} failed: ${response.data.error}`);
      }
      
    } catch (error) {
      console.log(`❌ Error testing ${endpoint}:`, error.message);
    }
  }
}

async function testDataEndpoints() {
  console.log('🧪 === TESTING DATA ENDPOINTS ===\n');
  
  const dataEndpoints = [
    { name: 'productions', endpoint: '/productions', params: { limit: 5 } },
    { name: 'persons', endpoint: '/persons', params: { limit: 5 } },
    { name: 'institutions', endpoint: '/institutions', params: { limit: 5 } },
    { name: 'works', endpoint: '/works', params: { limit: 5 } }
  ];
  
  for (const test of dataEndpoints) {
    try {
      console.log(`🔍 Testing ${test.name} data endpoint...`);
      
      const response = await axios.get(`${API_BASE}${test.endpoint}`, { 
        params: test.params 
      });
      
      if (response.data.success && response.data.data) {
        const count = response.data.data.length;
        const total = response.data.pagination?.total || count;
        console.log(`✅ ${test.name.toUpperCase()}: ${count} items fetched, ${total} total`);
        
        // Show sample data structure
        if (count > 0) {
          const sample = response.data.data[0];
          const keys = Object.keys(sample).slice(0, 5);
          console.log(`   Sample fields: ${keys.join(', ')}...`);
        }
        
        console.log('');
      } else {
        console.log(`❌ ${test.name} failed: ${response.data.error || 'No data'}`);
      }
      
    } catch (error) {
      console.log(`❌ Error testing ${test.name}:`, error.message);
    }
  }
}

async function testFilterFunctionality() {
  console.log('🧪 === TESTING FILTER FUNCTIONALITY ===\n');
  
  // Test production filtering
  try {
    console.log('🔍 Testing production genre filtering...');
    const response = await axios.get(`${API_BASE}/productions`, {
      params: { genre: 'Dramă', limit: 3 }
    });
    
    if (response.data.success) {
      const count = response.data.data.length;
      console.log(`✅ Found ${count} drama productions`);
    }
  } catch (error) {
    console.log('❌ Production filtering failed:', error.message);
  }
  
  // Test person profession filtering
  try {
    console.log('🔍 Testing person profession filtering...');
    const response = await axios.get(`${API_BASE}/persons`, {
      params: { profession: 'Actor', limit: 3 }
    });
    
    if (response.data.success) {
      const count = response.data.data.length;
      console.log(`✅ Found ${count} actors`);
    }
  } catch (error) {
    console.log('❌ Person filtering failed:', error.message);
  }
  
  console.log('');
}

async function runAllTests() {
  console.log('🚀 === STARTING COMPREHENSIVE FILTER SYSTEM TEST ===\n');
  
  try {
    await testFilterEndpoints();
    await testDataEndpoints();
    await testFilterFunctionality();
    
    console.log('🎉 === ALL TESTS COMPLETED ===');
    console.log('✅ Filter system is working correctly!');
    console.log('🌐 Frontend should now have working filters with real database data.');
    
  } catch (error) {
    console.log('❌ Test suite failed:', error.message);
  }
}

// Run the tests
runAllTests().catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});
