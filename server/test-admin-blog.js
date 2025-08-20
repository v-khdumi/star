// Quick test for admin blog endpoint
const http = require('http');

// You'll need to get a valid token from the browser's localStorage
// Open developer tools -> Application/Storage -> Local Storage -> look for "token"
const TEST_TOKEN = 'YOUR_TOKEN_HERE'; // Replace with actual token from browser

function testAdminBlogPosts() {
  const postData = JSON.stringify({});
  
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/blog/posts',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${TEST_TOKEN}`
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    console.log(`Status: ${res.statusCode}`);
    console.log(`Headers:`, res.headers);
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log('Response:', data);
      try {
        const parsed = JSON.parse(data);
        console.log('Parsed:', JSON.stringify(parsed, null, 2));
      } catch (err) {
        console.log('Could not parse as JSON');
      }
    });
  });

  req.on('error', (err) => {
    console.error('Error:', err);
  });

  req.end();
}

console.log('🔍 Testing admin blog posts endpoint...');
console.log('Note: You need to replace TEST_TOKEN with a real token from your browser\'s localStorage');

if (TEST_TOKEN === 'YOUR_TOKEN_HERE') {
  console.log('❌ Please get a valid token from your browser and update TEST_TOKEN');
} else {
  testAdminBlogPosts();
}
