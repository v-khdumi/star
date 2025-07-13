const http = require('http');

const options = { 
  hostname: 'localhost', 
  port: 3001, 
  path: '/api/institutions?limit=5', 
  method: 'GET' 
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      console.log('Total institutions:', json.data?.length || 0);
      console.log('First 5 institutions:');
      json.data?.forEach((inst, i) => {
        console.log(`${i+1}. ID: ${inst.id} - ${inst.name}`);
      });
    } catch (e) {
      console.log('Response:', data);
    }
    process.exit(0);
  });
});

req.on('error', (e) => {
  console.error('Error:', e.message);
  process.exit(1);
});

req.end();
