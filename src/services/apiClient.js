// src/services/apiClient.js
import axios from 'axios';

// Helper function to safely get token from localStorage
const getAuthToken = () => {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return null;
    }
    
    const userData = localStorage.getItem('userData');
    if (!userData || userData === 'null' || userData === 'undefined') {
      return null;
    }
    
    const tokenData = JSON.parse(userData);
    return tokenData.token && typeof tokenData.token === 'string' ? tokenData.token : null;
  } catch (error) {
    console.error('❌ Error getting auth token:', error);
    // Clear corrupted data
    try {
      localStorage.removeItem('userData');
    } catch (e) {
      console.error('❌ Error clearing localStorage:', e);
    }
    return null;
  }
};

// Create axios instance for Azure PostgreSQL API
const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - only send token, user data comes from Azure PostgreSQL
apiClient.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    
    console.log('🔍 API Request to Azure PostgreSQL:', {
      url: config.url,
      method: config.method,
      hasToken: !!token,
      tokenLength: token?.length || 0
    });
    
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
      console.log('✅ Added token to request for Azure PostgreSQL');
    } else {
      console.log('ℹ️ No token available for request to:', config.url);
    }
    
    return config;
  },
  (error) => {
    console.error('🚨 Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    console.log('✅ Azure PostgreSQL API Response success:', {
      url: response.config.url,
      status: response.status,
      hasData: !!response.data
    });
    return response;
  },
  (error) => {
    console.log('🚨 Azure PostgreSQL API Response error:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message
    });
    
    // Handle network errors
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      console.log('🚨 Network error - Azure PostgreSQL server might be down');
      
      const networkError = new Error('Eroare de conexiune la serverul de baze de date');
      networkError.serverDown = true;
      networkError.originalError = error;
      
      return Promise.reject(networkError);
    }
    
    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      const isLoginEndpoint = error.config?.url?.includes('/auth/login');
      const isRegisterEndpoint = error.config?.url?.includes('/auth/register');
      
      // Don't clear auth data for login/register endpoints
      if (!isLoginEndpoint && !isRegisterEndpoint) {
        console.log('🚨 Unauthorized - token expired, clearing localStorage');
        
        // Clear token
        try {
          localStorage.removeItem('userData');
          sessionStorage.clear();
        } catch (e) {
          console.error('Error clearing storage:', e);
        }
        
        // Redirect to login if not already there
        const currentPath = window.location.pathname;
        if (currentPath !== '/login' && currentPath !== '/') {
          console.log('🔄 Redirecting to login page...');
          setTimeout(() => {
            window.location.replace('/login');
          }, 100);
        }
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
