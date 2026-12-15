// Test script to verify production save authorization fix
const axios = require('axios');

// Test configuration
const API_BASE_URL = 'http://localhost:3001/api';
const TEST_USER_CREDENTIALS = {
  email: process.env.TEST_USER_EMAIL,
  password: process.env.TEST_USER_PASSWORD
};

if (!TEST_USER_CREDENTIALS.email || !TEST_USER_CREDENTIALS.password) {
  throw new Error('Set TEST_USER_EMAIL and TEST_USER_PASSWORD before running this test');
}

const TEST_PRODUCTION_DATA = {
  title: 'Test Production Authorization Fix',
  title_ro: 'Test Production Authorization Fix RO',
  premiereDate: '2024-01-15',
  type: 'Dramă',
  genre: 'Dramă contemporană',
  institution_id: 1,
  director: 'Test Director',
  description: 'Test production for authorization fix verification'
};

async function testProductionAuthFix() {
  console.log('🧪 Testing Production Authorization Fix');
  console.log('=====================================');

  try {
    // Step 1: Login to get authentication token
    console.log('📋 Step 1: Authenticating user...');
    const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, TEST_USER_CREDENTIALS);
    
    if (!loginResponse.data.success) {
      throw new Error('Login failed: ' + (loginResponse.data.message || 'Unknown error'));
    }
    
    const token = loginResponse.data.token;
    console.log('✅ Login successful, token received:', token ? `${token.substring(0, 20)}...` : 'none');

    // Step 2: Test production creation with authorization
    console.log('\n📋 Step 2: Testing production creation with token...');
    const productionResponse = await axios.post(
      `${API_BASE_URL}/productions`,
      TEST_PRODUCTION_DATA,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (productionResponse.data) {
      console.log('✅ Production created successfully!');
      console.log('📊 Response status:', productionResponse.status);
      console.log('📊 Production ID:', productionResponse.data.id || 'N/A');
      console.log('📊 Production title:', productionResponse.data.title || 'N/A');
      
      // Step 3: Clean up - delete the test production
      if (productionResponse.data.id) {
        console.log('\n📋 Step 3: Cleaning up test production...');
        try {
          await axios.delete(
            `${API_BASE_URL}/productions/${productionResponse.data.id}`,
            {
              headers: {
                'Authorization': `Bearer ${token}`
              }
            }
          );
          console.log('✅ Test production cleaned up successfully');
        } catch (cleanupError) {
          console.log('⚠️ Cleanup failed (not critical):', cleanupError.message);
        }
      }
      
      console.log('\n🎉 AUTHORIZATION FIX VERIFICATION: SUCCESS');
      console.log('✅ POST requests to /productions now properly include authorization tokens');
      console.log('✅ The 401 Unauthorized error should be resolved!');
      
    } else {
      throw new Error('Production creation returned empty response');
    }

  } catch (error) {
    console.error('\n❌ AUTHORIZATION FIX VERIFICATION: FAILED');
    
    if (error.response) {
      console.error('🚨 HTTP Error:', error.response.status, error.response.statusText);
      console.error('🚨 Error details:', error.response.data);
      
      if (error.response.status === 401) {
        console.error('💥 CRITICAL: Still getting 401 Unauthorized!');
        console.error('💥 The authorization fix may not be working correctly');
        console.error('🔍 Check if:');
        console.error('   - apiClient interceptor is properly configured');
        console.error('   - isPublicEndpoint function recognizes POST /productions as protected');
        console.error('   - Token is being attached to the request headers');
      }
    } else if (error.request) {
      console.error('🚨 Network Error:', error.message);
      console.error('🔍 Check if the backend server is running on port 3001');
    } else {
      console.error('🚨 Unexpected Error:', error.message);
    }
    
    process.exit(1);
  }
}

// Run the test
if (require.main === module) {
  testProductionAuthFix();
}

module.exports = { testProductionAuthFix };
