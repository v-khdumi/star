const axios = require('axios');

async function testDeleteUser() {
  try {
    // Test with user ID that doesn't exist to see if we get the 404 response
    console.log('🧪 Testing DELETE /api/admin/users/999...');
    
    const response = await axios.delete('http://localhost:3001/api/admin/users/999', {
      headers: {
        'Authorization': 'Bearer your-token-here' // Replace with actual token
      }
    });
    
    console.log('✅ Response:', response.data);
    
  } catch (error) {
    console.log('📨 Error response:', error.response?.status, error.response?.data);
  }
}

testDeleteUser();
