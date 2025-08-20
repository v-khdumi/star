const axios = require('axios');

async function testAPI() {
  try {
    console.log('🔍 Testing API endpoints...');
    
    // Test health endpoint
    const healthResponse = await axios.get('http://localhost:3001/');
    console.log('✅ Health endpoint:', healthResponse.status);
    
    // Test auth endpoint (should return error for unauthenticated request)
    try {
      const usersResponse = await axios.get('http://localhost:3001/admin/users');
      console.log('❓ Users endpoint (should fail):', usersResponse.status);
    } catch (error) {
      console.log('✅ Users endpoint correctly protected:', error.response?.status || 'No response');
    }
    
  } catch (error) {
    console.error('❌ API test error:', error.message);
  }
}

testAPI();
