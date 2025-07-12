const http = require('http');

// Test new default sorting (should show institutions by ID DESC)
const options = { 
  hostname: 'localhost', 
  port: 3001, 
  path: '/api/institutions?limit=3', 
  method: 'GET' 
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      console.log('🔍 Top 3 institutions (should be sorted by ID DESC):');
      json.data?.forEach((inst, i) => {
        console.log(`${i+1}. ID: ${inst.id} - ${inst.name}`);
      });
      
      // Check if Nottara is in the top 3
      const nottara = json.data?.find(inst => inst.name.includes('Nottara'));
      if (nottara) {
        console.log('✅ Teatrul Nottara found in top 3!');
      } else {
        console.log('❌ Teatrul Nottara NOT in top 3');
      }
    } catch (e) {
      console.error('Parse error:', e.message);
      console.log('Raw response:', data);
    }
    process.exit(0);
  });
});

req.on('error', (e) => {
  console.error('Request error:', e.message);
  process.exit(1);
});

req.end();
