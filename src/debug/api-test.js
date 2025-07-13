// Debug script to test API calls
import apiClient from '../services/apiClient';

const testApiCall = async () => {
  try {
    console.log('Testing API connection...');
    console.log('Base URL:', apiClient.defaults.baseURL);
    
    const response = await apiClient.get('/directus-extension-core-crud/productions?page=1&limit=5');
    console.log('API Response:', response);
    console.log('Response data:', response.data);
    console.log('Productions data:', response.data.data);
    
    return response.data;
  } catch (error) {
    console.error('API Error:', error);
    console.error('Error response:', error.response);
    console.error('Error message:', error.message);
    
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Status text:', error.response.statusText);
      console.error('Response data:', error.response.data);
    }
    
    throw error;
  }
};

export default testApiCall;
