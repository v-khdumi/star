const https = require('https');

// Test the admin notifications endpoint
const postData = JSON.stringify({
  email: 'test@admin.com',
  password: 'test123'
});

console.log('🔐 Testing admin login and notifications...');

// First, login
const loginOptions = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  },
  rejectUnauthorized: false
};

const req = https.request(loginOptions, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const loginResponse = JSON.parse(data);
      
      if (loginResponse.success && loginResponse.token) {
        console.log('✅ Login successful');
        
        // Test notifications endpoint
        const notificationOptions = {
          hostname: 'localhost',
          port: 3001,
          path: '/api/admin/notifications?limit=5',
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${loginResponse.token}`
          },
          rejectUnauthorized: false
        };
        
        const notificationReq = https.request(notificationOptions, (notificationRes) => {
          let notificationData = '';
          
          notificationRes.on('data', (chunk) => {
            notificationData += chunk;
          });
          
          notificationRes.on('end', () => {
            try {
              const notificationResponse = JSON.parse(notificationData);
              console.log('✅ Notifications endpoint response:', notificationResponse.success ? 'SUCCESS' : 'FAILED');
              
              if (!notificationResponse.success) {
                console.log('❌ Error:', notificationResponse.message || 'Unknown error');
              }
              
            } catch (error) {
              console.log('❌ Error parsing notifications response:', error.message);
            }
            
            process.exit(0);
          });
        });
        
        notificationReq.on('error', (error) => {
          console.log('❌ Notifications request error:', error.message);
          process.exit(1);
        });
        
        notificationReq.end();
        
      } else {
        console.log('❌ Login failed:', loginResponse.message);
        process.exit(1);
      }
      
    } catch (error) {
      console.log('❌ Error parsing login response:', error.message);
      process.exit(1);
    }
  });
});

req.on('error', (error) => {
  console.log('❌ Login request error:', error.message);
  process.exit(1);
});

req.write(postData);
req.end();
