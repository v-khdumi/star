// Test API quick
const http = require('http');

console.log('🧪 Quick API test...');

const req = http.request({
  hostname: 'localhost',
  port: 3001,
  path: '/api/institutions',
  method: 'GET'
}, (res) => {
  console.log(`Status: ${res.statusCode}`);
  
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      console.log(`Found ${json.data?.length || 0} institutions`);
    } catch (e) {
      console.log('Response:', data.slice(0, 200));
    }
    process.exit(0);
  });
}).on('error', (err) => {
  console.log('❌ Server not running:', err.message);
  process.exit(1);
});

req.end();
