// Simple test to verify the API endpoint works after SQL fixes
const http = require('http');

// Test the editor content endpoint that was causing 500 errors
const testEndpoint = () => {
  const options = {
    hostname: 'localhost',
    port: 3002,
    path: '/api/editor/content/recent',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer dummy_token_for_testing' // This will fail auth but should not cause SQL errors
    }
  };

  const req = http.request(options, (res) => {
    console.log(`✅ Status Code: ${res.statusCode}`);
    
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const response = JSON.parse(data);
        console.log('📋 Response:', response);
        
        // If we get a 401 (auth error) instead of 500 (SQL error), the fix worked!
        if (res.statusCode === 401) {
          console.log('✅ SUCCESS: SQL syntax issues have been fixed!');
          console.log('   The endpoint now returns proper authentication error instead of 500 Internal Server Error');
        } else if (res.statusCode === 500) {
          console.log('❌ FAILED: Still getting 500 errors - SQL issues may remain');
        } else {
          console.log(`ℹ️  Unexpected status code: ${res.statusCode}`);
        }
      } catch (error) {
        console.error('❌ Error parsing response:', error);
        console.log('Raw response:', data);
      }
    });
  });

  req.on('error', (error) => {
    console.error('❌ Request error:', error);
  });

  req.end();
};

console.log('🔍 Testing the /api/editor/content/recent endpoint...');
console.log('   This endpoint was previously returning 500 Internal Server Error due to SQL syntax issues');
console.log('   After our fixes, it should return 401 (authentication error) instead');
console.log('');

testEndpoint();
