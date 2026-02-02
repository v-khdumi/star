/**
 * Run migration through backend API
 * This avoids SSH tunnel issues by using the existing backend connection
 */

const http = require('http');

const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';

async function runMigrationViaAPI() {
  console.log('🔄 Running migration through backend API...\n');
  console.log('⚠️  IMPORTANT: Backend must be running!');
  console.log('   cd "c:\\Users\\aadmin\\Downloads\\APLICATIA-VECHE\\STAR\\frontend\\server" ; node index.js\n');
  
  // Parse URL
  const url = new URL(BACKEND_URL.replace('/api', '') + '/migrate/add-tableaux');
  
  const options = {
    hostname: url.hostname,
    port: url.port || 80,
    path: '/migrate/add-tableaux',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  console.log(`📡 Sending request to: ${url.protocol}//${url.hostname}:${url.port}${options.path}\n`);
  
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          
          if (res.statusCode === 200 && result.success) {
            console.log('✅ Migration completed successfully!\n');
            console.log('📊 Result:');
            console.log(JSON.stringify(result, null, 2));
            resolve(result);
          } else {
            console.error('❌ Migration failed:');
            console.error(JSON.stringify(result, null, 2));
            reject(new Error(result.error || 'Unknown error'));
          }
        } catch (error) {
          console.error('❌ Failed to parse response:', data);
          reject(error);
        }
      });
    });
    
    req.on('error', (error) => {
      if (error.code === 'ECONNREFUSED') {
        console.error('\n❌ Connection refused!');
        console.error('\n💡 Backend is not running. Start it with:');
        console.error('   cd "c:\\Users\\aadmin\\Downloads\\APLICATIA-VECHE\\STAR\\frontend\\server" ; node index.js\n');
      } else {
        console.error('\n❌ Request failed:', error.message);
      }
      reject(error);
    });
    
    req.end();
  });
}

// Run the migration
runMigrationViaAPI()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration failed:', error.message);
    process.exit(1);
  });
