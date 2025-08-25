const http = require('http');

// Test pentru a verifica dacă serverul pornește
async function testServer() {
  console.log('🧪 Testing if server is running...');
  
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/institutions',
    method: 'GET',
    timeout: 5000
  };

  const req = http.request(options, (res) => {
    console.log(`✅ Server is running! Status: ${res.statusCode}`);
    
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const response = JSON.parse(data);
        console.log(`📊 Found ${response.data?.length || 0} institutions`);
        
        if (response.data?.length > 0) {
          console.log('📋 Sample institutions:');
          response.data.slice(0, 3).forEach((inst, idx) => {
            console.log(`  ${idx + 1}. ${inst.name} (ID: ${inst.id})`);
          });
        }
      } catch (error) {
        console.error('❌ Error parsing response:', error.message);
      }
      process.exit(0);
    });
  });

  req.on('error', (error) => {
    console.error('❌ Server not running or connection failed:', error.message);
    console.log('ℹ️  Please start the server first with: node index.js');
    process.exit(1);
  });

  req.on('timeout', () => {
    console.error('❌ Request timeout - server might be starting up');
    req.destroy();
    process.exit(1);
  });

  req.end();
}

testServer();
    'Content-Type': 'application/json'
  }
};

const req = http.request(options, (res) => {
  console.log(`🌐 Status: ${res.statusCode}`);
  console.log('📋 Headers:', res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      console.log('✅ Response:', JSON.stringify(response, null, 2));
      
      if (response.success && response.data) {
        console.log(`📊 Found ${response.data.length} institutions`);
        response.data.forEach((inst, idx) => {
          console.log(`  ${idx + 1}. ${inst.name} (ID: ${inst.id})`);
        });
      }
    } catch (error) {
      console.error('❌ Error parsing response:', error.message);
      console.log('📄 Raw response:', data);
    }
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error('❌ Request error:', error.message);
  console.log('⚠️  Make sure the server is running on port 3001');
  process.exit(1);
});

console.log('🚀 Testing institutions endpoint with editor token...');
req.end();
