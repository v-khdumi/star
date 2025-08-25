const express = require('express');
const app = express();

// Testez doar rutele de editor pentru a vedea erorile
try {
  console.log('🔍 Testing editor routes...');
  
  // Mock req.user pentru test
  const mockReq = {
    user: {
      id: 'test-id',
      email: 'editor2@admin.com',
      role: 'editor', 
      institution_id: 90
    }
  };
  
  const mockRes = {
    json: (data) => {
      console.log('✅ Response received:', data.success ? 'SUCCESS' : 'ERROR');
      if (!data.success) {
        console.error('❌ Error details:', data.error);
      }
      return data;
    },
    status: (code) => ({
      json: (data) => {
        console.log(`📊 Status ${code}:`, data.success ? 'SUCCESS' : 'ERROR');
        if (!data.success) {
          console.error('❌ Error details:', data.error);
        }
        return data;
      }
    })
  };

  // Test doar importul rutelor
  console.log('📋 Importing editor routes...');
  const editorRoutes = require('./server/routes/editor');
  console.log('✅ Editor routes imported successfully');
  
  console.log('🎯 Editor routes test completed');
  process.exit(0);
  
} catch (error) {
  console.error('❌ Error testing editor routes:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
}
