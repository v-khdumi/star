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

// Determine the correct API URL based on environment
const getApiBaseUrl = () => {
  // If running in development mode
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:3001/api';
  }
  
  // If REACT_APP_API_URL is explicitly set, use it
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  
  // In production, assume the API is served from the same origin
  // This works for Azure Web Apps where both frontend and backend are served from the same app
  return `${window.location.origin}/api`;
};

// Create axios instance for Azure PostgreSQL API
const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Log the API base URL for debugging
console.log('🌐 API Client initialized with base URL:', getApiBaseUrl(), {
  environment: process.env.NODE_ENV,
  explicitApiUrl: process.env.REACT_APP_API_URL,
  currentOrigin: typeof window !== 'undefined' ? window.location.origin : 'unknown'
});

// List of public endpoints that don't require authentication
const PUBLIC_ENDPOINTS = [
  '/institutions',
  '/statistics',
  '/productions',
  '/persons',
  '/works',
  '/images/gallery',
  '/files',
  '/fix-db-columns',
  '/ai/status'
];

// List of auth endpoints that should not trigger redirects
const AUTH_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/me'
];

// Helper function to check if endpoint is public
const isPublicEndpoint = (url) => {
  return PUBLIC_ENDPOINTS.some(endpoint => url.includes(endpoint));
};

// Helper function to check if endpoint is auth-related
const isAuthEndpoint = (url) => {
  return AUTH_ENDPOINTS.some(endpoint => url.includes(endpoint));
};

// Request interceptor - only send token for protected endpoints
apiClient.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    const isPublic = isPublicEndpoint(config.url);
    
    console.log('🔍 API Request:', {
      url: config.url,
      method: config.method,
      isPublic,
      hasToken: !!token,
      willSendToken: !isPublic && !!token,
      fullUrl: `${config.baseURL}${config.url}`
    });
    
    // Only add token for non-public endpoints
    if (!isPublic && token) {
      config.headers['Authorization'] = `Bearer ${token}`;
      console.log('✅ Added token to protected request');
    } else if (isPublic) {
      console.log('ℹ️ Public endpoint - no token needed for:', config.url);
      // Explicitly remove authorization header if it exists
      delete config.headers['Authorization'];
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
    console.log('✅ API Response success:', {
      url: response.config.url,
      status: response.status,
      hasData: !!response.data
    });
    return response;
  },
  (error) => {
    console.log('🚨 API Response error:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message
    });
    
    // Handle network errors
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      console.log('🚨 Network error - server might be down');
      
      const networkError = new Error('Eroare de conexiune la serverul de baze de date');
      networkError.serverDown = true;
      networkError.originalError = error;
      
      return Promise.reject(networkError);
    }
      // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      const isLoginEndpoint = error.config?.url?.includes('/auth/login');
      const isRegisterEndpoint = error.config?.url?.includes('/auth/register');
      const isPublic = isPublicEndpoint(error.config?.url);
      const isAuth = isAuthEndpoint(error.config?.url);
      
      // Only clear auth data and redirect for protected endpoints (not public, not auth endpoints)
      if (!isLoginEndpoint && !isRegisterEndpoint && !isPublic && !isAuth) {
        console.log('🚨 Unauthorized on protected endpoint - token expired, clearing localStorage');
        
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
      } else if (isPublic) {
        console.log('ℹ️ 401 on public endpoint - this should not happen for:', error.config?.url);
        // For public endpoints, don't redirect - just log and continue
      } else if (isAuth) {
        console.log('ℹ️ 401 on auth endpoint - token invalid/expired for:', error.config?.url);
        // For auth endpoints, don't redirect - just clear token silently
        try {
          localStorage.removeItem('userData');
          sessionStorage.clear();
        } catch (e) {
          console.error('Error clearing storage:', e);
        }
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
