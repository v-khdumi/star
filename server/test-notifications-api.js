const http = require('http');

function testNotificationsEndpoint() {
  console.log('🔍 Testing notifications endpoint...');
  
  const postData = JSON.stringify({
    email: 'test@admin.com',
    password: 'REDACTED'
  });

  // First, get auth token
  const loginOptions = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const loginReq = http.request(loginOptions, (loginRes) => {
    let loginData = '';
    
    loginRes.on('data', (chunk) => {
      loginData += chunk;
    });
    
    loginRes.on('end', () => {
      try {
        const loginResult = JSON.parse(loginData);
        
        if (loginResult.success && loginResult.data.token) {
          console.log('✅ Login successful, testing notifications...');
          
          // Now test notifications endpoint
          const notifOptions = {
            hostname: 'localhost',
            port: 3001,
            path: '/api/admin/notifications',
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${loginResult.data.token}`,
              'Content-Type': 'application/json'
            }
          };
          
          const notifReq = http.request(notifOptions, (notifRes) => {
            let notifData = '';
            
            notifRes.on('data', (chunk) => {
              notifData += chunk;
            });
            
            notifRes.on('end', () => {
              console.log(`📊 Response status: ${notifRes.statusCode}`);
              
              if (notifRes.statusCode === 200) {
                try {
                  const result = JSON.parse(notifData);
                  console.log('✅ Notifications endpoint working!');
                  console.log(`📈 Found ${result.data ? result.data.length : 0} notifications`);
                  console.log(`📊 Counts:`, result.counts);
                } catch (err) {
                  console.log('📄 Response:', notifData);
                }
              } else {
                console.log('❌ Error response:', notifData);
              }
              
              process.exit(0);
            });
          });
          
          notifReq.on('error', (err) => {
            console.error('❌ Notification request error:', err.message);
            process.exit(1);
          });
          
          notifReq.end();
          
        } else {
          console.log('❌ Login failed:', loginResult);
          process.exit(1);
        }
      } catch (err) {
        console.error('❌ Login response parse error:', err.message);
        console.log('Response:', loginData);
        process.exit(1);
      }
    });
  });

  loginReq.on('error', (err) => {
    console.error('❌ Login request error:', err.message);
    process.exit(1);
  });

  loginReq.write(postData);
  loginReq.end();
}

testNotificationsEndpoint();
