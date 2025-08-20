// Test API calls from frontend perspective
const http = require('http');

async function testFrontendAPI() {
  console.log('🔍 Testing frontend API calls...\n');

  const makeRequest = (path) => {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 3001,
        path: path,
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const jsonData = JSON.parse(data);
            resolve({ status: res.statusCode, data: jsonData });
          } catch (e) {
            resolve({ status: res.statusCode, data: data });
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.end();
    });
  };

  // Test the exact API calls that frontend makes
  const tests = [
    {
      name: 'Institutions Filter Options',
      path: '/api/filter-options/institutions'
    },
    {
      name: 'Productions Filter Options',
      path: '/api/filter-options/productions'
    },
    {
      name: 'Works Filter Options',
      path: '/api/filter-options/works'
    },
    {
      name: 'Persons Filter Options',
      path: '/api/filter-options/persons'
    }
  ];

  for (const test of tests) {
    console.log(`\n🧪 Testing: ${test.name}`);
    console.log(`📡 Path: ${test.path}`);
    
    try {
      const response = await makeRequest(test.path);
      
      console.log(`✅ Status: ${response.status}`);
      console.log(`🔢 Success: ${response.data.success}`);
      
      if (response.data.success && response.data.data) {
        const filterData = response.data.data;
        console.log(`📊 Filter data keys: ${Object.keys(filterData).join(', ')}`);
        
        // Show count for each filter type
        Object.entries(filterData).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            console.log(`   - ${key}: ${value.length} items`);
            if (value.length > 0) {
              console.log(`     Sample: ${value.slice(0, 2).join(', ')}${value.length > 2 ? '...' : ''}`);
            }
          }
        });
      } else {
        console.log('❌ No data in response');
      }
    } catch (error) {
      console.error(`❌ Error: ${error.message}`);
    }
    
    console.log('-'.repeat(80));
  }
}

testFrontendAPI();
