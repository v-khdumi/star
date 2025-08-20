// Test script to verify admin blog endpoints
const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';

async function testBlogEndpoints() {
  try {
    console.log('🔍 Testing Blog Endpoints...\n');

    // Test 1: Get public blog posts
    console.log('1. Testing GET /blog/posts');
    try {
      const response = await axios.get(`${BASE_URL}/blog/posts`);
      console.log('✅ Public blog posts:', response.data.success ? 'SUCCESS' : 'FAILED');
      console.log('   Posts found:', response.data.data?.length || 0);
    } catch (error) {
      console.log('❌ Public blog posts failed:', error.response?.status, error.response?.data?.error || error.message);
    }

    // Test 2: Get blog categories
    console.log('\n2. Testing GET /blog/categories');
    try {
      const response = await axios.get(`${BASE_URL}/blog/categories`);
      console.log('✅ Blog categories:', response.data.success ? 'SUCCESS' : 'FAILED');
      console.log('   Categories found:', response.data.data?.length || 0);
    } catch (error) {
      console.log('❌ Blog categories failed:', error.response?.status, error.response?.data?.error || error.message);
    }

    // Note: Admin endpoints require authentication, so we just check if routes exist
    console.log('\n3. Testing admin endpoints (without auth - should get 401/403)');
    
    // Test admin blog posts endpoint
    try {
      const response = await axios.get(`${BASE_URL}/admin/blog/posts`);
      console.log('✅ Admin blog posts endpoint exists');
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('✅ Admin blog posts endpoint exists (auth required)');
      } else {
        console.log('❌ Admin blog posts endpoint issue:', error.response?.status, error.message);
      }
    }

    console.log('\n🎉 Blog endpoint testing completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testBlogEndpoints();
