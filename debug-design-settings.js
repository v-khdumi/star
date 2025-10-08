// Debug script to test the useDesignSettings hook issue
// This will help us understand what's happening with the API calls

const apiUrl = 'http://194.102.35.244:8081/api/homepage/settings';

console.log('🔍 Testing API endpoint:', apiUrl);

fetch(apiUrl)
  .then(response => {
    console.log('📡 Response status:', response.status);
    console.log('📡 Response ok:', response.ok);
    return response.json();
  })
  .then(data => {
    console.log('📄 API Response:', JSON.stringify(data, null, 2));
    console.log('🔧 use_separate_pages value:', data.data?.use_separate_pages);
    console.log('🔧 use_separate_pages type:', typeof data.data?.use_separate_pages);
  })
  .catch(error => {
    console.error('❌ API Error:', error);
  });
