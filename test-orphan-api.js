const http = require('http');

// Test orphan summary API
const options = {
  hostname: 'localhost',
  port: 3002,
  path: '/admin/duplicates/orphans/summary',
  method: 'GET',
  timeout: 10000
};

console.log('🔍 Testing orphan summary API...');

const req = http.request(options, (res) => {
  console.log(`✅ Status: ${res.statusCode}`);
  console.log(`📋 Headers:`, res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('📄 Raw Response:', data);
    
    try {
      const json = JSON.parse(data);
      console.log('✅ Parsed JSON:');
      console.log(JSON.stringify(json, null, 2));
      
      if (json.data) {
        console.log('\n🔍 Orphan Summary Keys:', Object.keys(json.data));
        Object.entries(json.data).forEach(([key, value]) => {
          console.log(`  - ${key}: ${value}`);
        });
      }
    } catch (error) {
      console.log('❌ Error parsing JSON:', error.message);
    }
    
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error('❌ Request error:', error.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.error('❌ Request timeout');
  req.destroy();
  process.exit(1);
});

req.end();
