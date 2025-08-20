// Test admin blog endpoint directly
const https = require('https');
const http = require('http');

// Test the admin blog posts endpoint
function testAdminBlogEndpoint() {
  console.log('🔍 Testing /api/admin/blog/posts endpoint...');
  
  // First test without auth to see if we get 401/403
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/blog/posts',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    
    console.log(`Status Code: ${res.statusCode}`);
    console.log('Headers:', res.headers);
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log('Response Body:', data);
      
      if (res.statusCode === 401 || res.statusCode === 403) {
        console.log('✅ Endpoint exists and requires authentication (as expected)');
      } else if (res.statusCode === 404) {
        console.log('❌ Endpoint not found - routing issue');
      } else if (res.statusCode === 200) {
        console.log('✅ Endpoint works but no auth required (unexpected)');
      } else {
        console.log('⚠️ Unexpected status code');
      }
    });
  });

  req.on('error', (err) => {
    console.error('Request Error:', err);
  });

  req.end();
}

testAdminBlogEndpoint();
