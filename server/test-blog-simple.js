// Test script using Node.js built-in modules
const http = require('http');

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch (err) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
}

async function testBlogEndpoints() {
  console.log('🔍 Testing Blog Endpoints...\n');

  // Test 1: Public blog posts
  console.log('1. Testing GET /api/blog/posts');
  try {
    const result = await makeRequest('/api/blog/posts');
    console.log(`   Status: ${result.status}`);
    if (result.status === 200 && result.data.success) {
      console.log(`   ✅ Posts found: ${result.data.data?.length || 0}`);
    } else {
      console.log(`   ❌ Failed: ${JSON.stringify(result.data)}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  // Test 2: Blog categories
  console.log('\n2. Testing GET /api/blog/categories');
  try {
    const result = await makeRequest('/api/blog/categories');
    console.log(`   Status: ${result.status}`);
    if (result.status === 200 && result.data.success) {
      console.log(`   ✅ Categories found: ${result.data.data?.length || 0}`);
    } else {
      console.log(`   ❌ Failed: ${JSON.stringify(result.data)}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  // Test 3: Admin endpoint (should require auth)
  console.log('\n3. Testing GET /api/admin/blog/posts (should require auth)');
  try {
    const result = await makeRequest('/api/admin/blog/posts');
    console.log(`   Status: ${result.status}`);
    if (result.status === 401 || result.status === 403) {
      console.log('   ✅ Admin endpoint exists (requires authentication)');
    } else {
      console.log(`   Response: ${JSON.stringify(result.data)}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  console.log('\n🎉 Testing completed!');
}

testBlogEndpoints();
