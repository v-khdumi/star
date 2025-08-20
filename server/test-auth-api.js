const axios = require('axios');

async function testAuthentication() {
  try {
    console.log('🧪 Testing authentication system...');
    
    // Test 1: Login with admin user
    console.log('\n1. Testing login with admin credentials...');
    const loginResponse = await axios.post('http://localhost:3001/api/auth/login', {
      email: 'test@admin.com',
      password: 'admin123'
    });
    
    console.log('✅ Login successful:', {
      status: loginResponse.status,
      hasToken: !!loginResponse.data.token,
      user: loginResponse.data.user
    });
    
    const token = loginResponse.data.token;
    
    // Test 2: Access protected route with token
    console.log('\n2. Testing protected route with token...');
    const protectedResponse = await axios.get('http://localhost:3001/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Protected route successful:', {
      status: protectedResponse.status,
      userData: protectedResponse.data
    });
    
    // Test 3: Test admin route
    console.log('\n3. Testing admin route...');
    const adminResponse = await axios.get('http://localhost:3001/api/admin/users', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Admin route successful:', {
      status: adminResponse.status,
      userCount: adminResponse.data.users?.length || 0
    });
    
    console.log('\n🎉 All authentication tests passed!');
    
  } catch (error) {
    console.error('❌ Authentication test failed:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data
    });
  }
}

testAuthentication();
