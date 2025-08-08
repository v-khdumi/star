// src/services/apiClient.js
import axios from 'axios';

// Helper function to safely get token from localStorage
const getAuthToken = () => {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return null;
    }
    
    // Try to get token from userData first (new format)
    const userData = localStorage.getItem('userData');
    if (userData && userData !== 'null' && userData !== 'undefined') {
      try {
        const tokenData = JSON.parse(userData);
        if (tokenData.token && typeof tokenData.token === 'string') {
          return tokenData.token;
        }
      } catch (e) {
        console.warn('❌ Error parsing userData, trying fallback:', e);
      }
    }
    
    // Fallback to old format (for backward compatibility)
    const directToken = localStorage.getItem('token');
    if (directToken && directToken !== 'null' && directToken !== 'undefined') {
      return directToken;
    }
    
    return null;
  } catch (error) {
    console.error('❌ Error getting auth token:', error);
    // Clear corrupted data
    try {
      localStorage.removeItem('userData');
      localStorage.removeItem('token');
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
    // Use explicit API URL if set, otherwise default to localhost:3001
    return process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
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

// List of auth endpoints that should not trigger redirects
const AUTH_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/me'
];

// Helper function to check if endpoint is public based on URL and HTTP method
const isPublicEndpoint = (url, method = 'GET') => {
  // Always public endpoints (regardless of method)
  const alwaysPublicEndpoints = [
    '/statistics',
    '/images/gallery',
    '/files',
    '/fix-db-columns',
    '/ai/status',
    '/about'
  ];
  
  // Read-only public endpoints (only GET method is public, POST/PUT/DELETE require auth)
  const readOnlyPublicEndpoints = [
    '/institutions',
    '/productions', 
    '/persons',
    '/works'
  ];
  
  // Check always public endpoints
  const isAlwaysPublic = alwaysPublicEndpoints.some(endpoint => {
    // Exact match
    if (url === endpoint) return true;
    
    // Check if URL starts with the endpoint followed by query parameters or trailing slash
    if (url.startsWith(endpoint + '?') || url.startsWith(endpoint + '/')) return true;
    
    // For root endpoint, allow exact match or with query params only
    if (endpoint === '/about' && (url === '/about' || url.startsWith('/about?'))) return true;
    
    return false;
  });
  
  if (isAlwaysPublic) return true;
  
  // Check read-only public endpoints (only allow GET method)
  if (method.toUpperCase() === 'GET') {
    return readOnlyPublicEndpoints.some(endpoint => {
      // Exact match
      if (url === endpoint) return true;
      
      // Check if URL starts with the endpoint followed by query parameters or trailing slash
      if (url.startsWith(endpoint + '?') || url.startsWith(endpoint + '/')) return true;
      
      return false;
    });
  }
  
  return false;
};

// Helper function to check if endpoint is auth-related
const isAuthEndpoint = (url) => {
  return AUTH_ENDPOINTS.some(endpoint => url.includes(endpoint));
};

// Request interceptor - send token based on endpoint and HTTP method
apiClient.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    const isPublic = isPublicEndpoint(config.url, config.method);
    
    console.log('🔍 API Request:', {
      url: config.url,
      method: config.method,
      isPublic,
      hasToken: !!token,
      willSendToken: !isPublic && !!token,
      fullUrl: `${config.baseURL}${config.url}`,
      tokenPreview: token ? `${token.substring(0, 20)}...` : 'none'
    });
    
    // Only add token for non-public endpoints
    if (!isPublic && token) {
      config.headers['Authorization'] = `Bearer ${token}`;
      console.log('✅ Added token to protected request');
    } else if (isPublic) {
      console.log('ℹ️ Public endpoint - no token needed for:', config.method, config.url);
      // Explicitly remove authorization header if it exists
      delete config.headers['Authorization'];
    } else {
      console.log('⚠️ No token available for protected request to:', config.method, config.url);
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
  async (error) => {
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
    }    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      const isLoginEndpoint = error.config?.url?.includes('/auth/login');
      const isRegisterEndpoint = error.config?.url?.includes('/auth/register');
      const isPublic = isPublicEndpoint(error.config?.url, error.config?.method);
      const isAuth = isAuthEndpoint(error.config?.url);
      
      console.log('🚨 401 Unauthorized - Endpoint analysis:', {
        url: error.config?.url,
        isLoginEndpoint,
        isRegisterEndpoint,
        isPublic,
        isAuth,
        willRedirect: !isLoginEndpoint && !isRegisterEndpoint && !isPublic && !isAuth
      });
      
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
        console.log('🔍 Current path for redirect check:', currentPath);
        
        // Don't redirect if we're on public pages
        const publicPages = ['/persoane', '/lucrari', '/spectacole', '/institutii', '/contact', '/'];
        const isOnPublicPage = publicPages.includes(currentPath);
        
        if (currentPath !== '/login' && currentPath !== '/' && !isOnPublicPage) {
          console.log('🔄 Redirecting to login page...');
          setTimeout(() => {
            window.location.replace('/login');
          }, 100);
        } else {
          console.log('ℹ️ Not redirecting - user is on public page:', currentPath);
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
      }    } else if (error.response?.status === 403) {
      console.log('🚫 403 Forbidden - Access denied to the requested resource');
      
      const currentPath = window.location.pathname;
      const isPublicPage = ['/persoane', '/lucrari', '/spectacole', '/institutii', '/contact', '/'].includes(currentPath);
      const isPublicRequest = isPublicEndpoint(error.config?.url, error.config?.method);
      
      console.log('🔍 403 Analysis:', {
        url: error.config?.url,
        currentPath,
        isPublicPage,
        isPublicRequest
      });
      
      // Only redirect if this is not a public page or public request
      if (!isPublicPage && !isPublicRequest) {
        console.log('🚨 403 on protected resource - clearing auth and redirecting');
        try {
          localStorage.removeItem('userData');
          sessionStorage.clear();
        } catch (e) {
          console.error('Error clearing storage on 403:', e);
        }
        
        // Redirect to a "forbidden" page
        window.location.replace('/forbidden');
      } else {
        console.log('ℹ️ 403 on public page/request - not redirecting');
        // For public pages/requests, don't redirect - just log and continue
      }    } else if (error.response?.status === 404) {
      console.log('🔍 404 Not Found - The requested resource was not found');
      
      // Don't redirect to 404 page for DELETE requests or admin API calls
      const isDeleteRequest = error.config?.method === 'delete';
      const isAdminAPI = error.config?.url?.includes('/admin/');
      
      if (!isDeleteRequest && !isAdminAPI) {
        // Handle 404 Not Found - maybe show a custom 404 page
        window.location.replace('/404');
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
