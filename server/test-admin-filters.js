const axios = require('axios');

// Test admin filters endpoint
async function testAdminFilters() {
  console.log('🧪 Testing admin users filters...');
  
  const baseURL = 'http://localhost:3001/api';
  
  // First, get a token (using the default admin credentials)
  const loginData = {
    email: 'test@admin.com',
    password: 'REDACTED'
  };
  
  try {
    // Login to get token
    console.log('🔑 Logging in to get admin token...');
    const loginResponse = await axios.post(`${baseURL}/auth/login`, loginData);
    
    if (!loginResponse.data.success) {
      console.log('❌ Login failed:', loginResponse.data);
      return;
    }
    
    const token = loginResponse.data.token;
    console.log('✅ Login successful, got token');
    
    // Test 1: Get all users (no filters)
    console.log('\n📋 Test 1: Get all users');
    const allUsersResponse = await axios.get(`${baseURL}/admin/users`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('All users result:', {
      success: allUsersResponse.data.success,
      count: allUsersResponse.data.data?.length || 0,
      roles: [...new Set(allUsersResponse.data.data?.map(u => u.role_name) || [])]
    });
    
    // Test 2: Filter by status
    console.log('\n📋 Test 2: Filter by status=active');
    const activeUsersResponse = await axios.get(`${baseURL}/admin/users?status=active`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Active users result:', {
      success: activeUsersResponse.data.success,
      count: activeUsersResponse.data.data?.length || 0,
      statuses: [...new Set(activeUsersResponse.data.data?.map(u => u.status) || [])]
    });
    
    // Test 3: Filter by role=admin
    console.log('\n📋 Test 3: Filter by role=admin');
    const adminUsersResponse = await axios.get(`${baseURL}/admin/users?role=admin`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Admin users result:', {
      success: adminUsersResponse.data.success,
      count: adminUsersResponse.data.data?.length || 0,
      roles: [...new Set(adminUsersResponse.data.data?.map(u => u.role_name) || [])]
    });
    
    // Test 4: Filter by role=editor
    console.log('\n📋 Test 4: Filter by role=editor');
    const editorUsersResponse = await axios.get(`${baseURL}/admin/users?role=editor`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Editor users result:', {
      success: editorUsersResponse.data.success,
      count: editorUsersResponse.data.data?.length || 0,
      roles: [...new Set(editorUsersResponse.data.data?.map(u => u.role_name) || [])]
    });
    
    console.log('\n✅ All tests completed');
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testAdminFilters();
