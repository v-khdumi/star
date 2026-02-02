// src/services/apiClient.js
import axios from 'axios';

// Helper function to safely get token from localStorage
const getAuthToken = () => {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      console.log('🚫 getAuthToken: No window or localStorage available');
      return null;
    }
    
    // Try to get token from userData first (new format)
    const userData = localStorage.getItem('userData');
    console.log('🔍 getAuthToken: Raw userData from localStorage:', userData);
    
    if (userData && userData !== 'null' && userData !== 'undefined') {
      try {
        const tokenData = JSON.parse(userData);
        console.log('🔍 getAuthToken: Parsed tokenData:', { hasToken: !!tokenData.token, tokenType: typeof tokenData.token });
        
        if (tokenData.token && typeof tokenData.token === 'string') {
          console.log('✅ getAuthToken: Valid token found:', `${tokenData.token.substring(0, 20)}...`);
          return tokenData.token;
        } else {
          console.log('❌ getAuthToken: Token is invalid or not a string');
        }
      } catch (e) {
        console.warn('❌ Error parsing userData, trying fallback:', e);
      }
    } else {
      console.log('❌ getAuthToken: No userData in localStorage or it\'s null/undefined');
    }
    
    // Fallback to old format (for backward compatibility)
    const directToken = localStorage.getItem('token');
    console.log('🔍 getAuthToken: Direct token fallback:', directToken ? `${directToken.substring(0, 20)}...` : 'null');
    
    if (directToken && directToken !== 'null' && directToken !== 'undefined') {
      console.log('✅ getAuthToken: Using direct token fallback');
      return directToken;
    }
    
    console.log('❌ getAuthToken: No valid token found anywhere');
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
  // If REACT_APP_API_URL is explicitly set, use it
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  
  // In development mode, use the proxy setup (/api routes through setupProxy.js)
  if (process.env.NODE_ENV === 'development') {
    return '/api';
  }
  
  // In production, assume the API is served from the same origin
  // This works for Azure Web Apps where both frontend and backend are served from the same app
  return `${window.location.origin}/api`;
};

// Create axios instance for Azure PostgreSQL API
const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 120000, // 2 minutes - needed for large datasets (36,732 persons, 22,727 productions)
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
    '/files',
    '/fix-db-columns',
    '/ai/status',
    '/ai/chat',
    '/about',
    '/auth/login',
    '/auth/register',
    '/auth/register-editor',
    '/auth/validate-token',
    '/public/colors'  // Color settings are public - accessible to non-authenticated users
  ];
  // Read-only public endpoints (only GET method is public, POST/PUT/DELETE require auth)
  const readOnlyPublicEndpoints = [
    '/institutions',
    '/productions', 
    '/persons',
    '/works',
    '/images/gallery'  // Gallery images: GET is public, DELETE/POST/PUT require auth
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
      // Only log API requests for debugging purposes in development (excluding AI settings to reduce spam)
    const isAISettings = config.url?.includes('/admin/ai/settings');
    if (!isAISettings && process.env.NODE_ENV === 'development') {
      console.log('🔍 API Request:', {
        url: config.url,
        method: config.method,
        isPublic,
        hasToken: !!token,
        willSendToken: !isPublic && !!token,
        fullUrl: `${config.baseURL}${config.url}`,
        tokenPreview: token ? `${token.substring(0, 20)}...` : 'none'
      });
    }
      // Only add token for non-public endpoints
    if (!isPublic && token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    } else if (isPublic) {
      // Public endpoint - no logging needed
      delete config.headers['Authorization'];    } else {
      // Only warn for non-AI settings endpoints to avoid spam
      const isAISettings = config.url?.includes('/admin/ai/settings');
      if (!isAISettings) {
        console.log('⚠️ No token available for protected request to:', config.method, config.url);
        console.log('🔍 Debug info:', {
          hasLocalStorage: typeof localStorage !== 'undefined',
          userDataInStorage: localStorage.getItem('userData'),
          tokenInStorage: localStorage.getItem('token')
        });
      }
    }
    
    return config;
  },
  (error) => {
    console.error('🚨 Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(  (response) => {
    // Only log successful responses for debugging purposes (excluding routine API calls)
    const isHomepage = response.config.url?.includes('/homepage/settings');
    const isAISettings = response.config.url?.includes('/admin/ai/settings');
    
    if (!isHomepage && !isAISettings && process.env.NODE_ENV === 'development') {
      console.log('✅ API Response success:', {
        url: response.config.url,
        status: response.status,
        hasData: !!response.data
      });
    }
    return response;
  },async (error) => {    // Only log non-401 errors to reduce console spam for expected auth failures
    if (error.response?.status !== 401) {
      console.log('🚨 API Response error:', {
        url: error.config?.url,
        status: error.response?.status,
        message: error.message
      });
    }
    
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
      
      // Only log detailed analysis for non-AI settings endpoints to reduce spam
      const isAISettings = error.config?.url?.includes('/admin/ai/settings');
      if (!isAISettings) {
        console.log('🚨 401 Unauthorized - Endpoint analysis:', {
          url: error.config?.url,
          isLoginEndpoint,
          isRegisterEndpoint,
          isPublic,
          isAuth,
          willRedirect: !isLoginEndpoint && !isRegisterEndpoint && !isPublic && !isAuth
        });
      }
        // Only clear auth data and redirect for protected endpoints (not public, not auth endpoints)
      if (!isLoginEndpoint && !isRegisterEndpoint && !isPublic && !isAuth && !isAISettings) {
        console.log('🚨 Unauthorized on protected endpoint - token expired, clearing localStorage');
        
        // Clear token
        try {
          localStorage.removeItem('userData');
          sessionStorage.clear();
        } catch (e) {
          console.error('Error clearing storage:', e);
        }        // Redirect to login if not already there
        const currentPath = window.location.pathname;
        console.log('🔍 Current path for redirect check:', currentPath);
        
        // Don't redirect if we're on public pages (including detail pages)
        const publicPagePatterns = [
          '/',
          '/contact',
          '/persoane',
          '/lucrari', 
          '/spectacole',
          '/institutii',
          '/blog',
          '/search',
          '/ai-chat'
        ];
        
        // Check if current path matches any public page pattern
        const isOnPublicPage = publicPagePatterns.some(pattern => {
          if (pattern === '/') {
            return currentPath === '/';
          }
          // For other patterns, check if path starts with the pattern
          return currentPath.startsWith(pattern);
        });
        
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
      
      // Check if current path is a public page using the same logic as above
      const publicPagePatterns = [
        '/',
        '/contact',
        '/persoane',
        '/lucrari', 
        '/spectacole',
        '/institutii',
        '/blog',
        '/search',
        '/ai-chat'
      ];
      
      const isPublicPage = publicPagePatterns.some(pattern => {
        if (pattern === '/') {
          return currentPath === '/';
        }
        return currentPath.startsWith(pattern);
      });
      
      const isPublicRequest = isPublicEndpoint(error.config?.url, error.config?.method);
        console.log('🔍 403 Analysis:', {
        url: error.config?.url,
        currentPath,
        isPublicPage,
        isPublicRequest
      });
        // Check if this is an admin operation error (like deleting users)
      const isAdminOperation = error.config?.url?.includes('/admin/users/') || 
                              (error.config?.url?.includes('/admin/') && 
                              (error.config?.method === 'delete' || error.config?.method === 'DELETE'));
      
      // Only redirect if this is not a public page/request and not an admin operation with permissions error
      if (!isPublicPage && !isPublicRequest && !isAdminOperation) {
        console.log('🚨 403 on protected resource - clearing auth and redirecting');
        try {
          localStorage.removeItem('userData');
          sessionStorage.clear();
        } catch (e) {
          console.error('Error clearing storage on 403:', e);
        }
        
        // Redirect to a "forbidden" page
        window.location.replace('/forbidden');
      } else if (isAdminOperation) {
        console.log('🚫 403 on admin operation - permission denied, but not logging out user');
        // Don't clear auth data for admin operation permission errors
      } else {
        console.log('ℹ️ 403 on public page/request - not redirecting');
        // For public pages/requests, don't redirect - just log and continue
      }    } else if (error.response?.status === 404) {
      console.log('🔍 404 Not Found - The requested resource was not found');
      console.log('🔍 Failed API call details:', {
        url: error.config?.url,
        method: error.config?.method,
        currentPath: window.location.pathname,
        timestamp: new Date().toISOString()
      });
      
      // Don't redirect to 404 page for specific types of API calls
      const isDeleteRequest = error.config?.method === 'delete';
      const isAdminAPI = error.config?.url?.includes('/admin/');      const isFormRelatedAPI = error.config?.url && (
        error.config.url.includes('/api/countries') ||
        error.config.url.includes('/api/professions') ||
        error.config.url.includes('/api/qualifications') ||
        error.config.url.includes('/api/images/') ||
        error.config.url.includes('/person/') ||
        error.config.url.includes('/images/gallery') ||
        error.config.url.includes('/filter-options') ||
        error.config.url.includes('/ai/') ||
        error.config.url.includes('/homepage/settings') ||
        error.config.url.includes('/settings/') ||
        error.config.url.includes('/status')
      );// Check if this is a detail page API call (persons, works, productions, institutions)
      const isDetailPageAPI = error.config?.url && (
        error.config.url.match(/\/persons\/\d+/) ||
        error.config.url.match(/\/works\/\d+/) ||
        error.config.url.match(/\/productions\/\d+/) ||
        error.config.url.match(/\/institutions\/\d+/) ||
        error.config.url.includes('/persons/') ||
        error.config.url.includes('/works/') ||
        error.config.url.includes('/productions/') ||
        error.config.url.includes('/institutions/')
      );

      // Special check for production detail page navigation
      const isProductionDetailNavigation = window.location.pathname.match(/\/spectacole\/\d+/);
      const isNavigatingToProductionDetail = isProductionDetailNavigation && error.config?.url?.includes('/productions/');

      // Check if this is a main page API call (list endpoints) that should not redirect
      const isMainPageAPI = error.config?.url && (
        error.config.url.includes('/api/productions') ||
        error.config.url.includes('/api/works') ||
        error.config.url.includes('/api/persons') ||
        error.config.url.includes('/api/institutions') ||
        error.config.url.includes('/api/filter-options/') ||
        error.config.url.includes('/api/homepage/settings') ||
        error.config.url === '/api/productions' ||
        error.config.url === '/api/works' ||
        error.config.url === '/api/persons' ||
        error.config.url === '/api/institutions'
      );      // Check if we're currently on an edit page (should not redirect from edit pages)
      const isOnEditPage = window.location.pathname.includes('/edit/') || 
                          window.location.pathname.includes('/add') ||
                          window.location.pathname.includes('/entities/');

      // Don't redirect if we're already on 404 page to prevent loops
      const isAlreadyOn404 = window.location.pathname === '/404';      console.log('🔍 404 Analysis:', {
        url: error.config?.url,
        currentPath: window.location.pathname,
        isDeleteRequest,
        isAdminAPI,
        isFormRelatedAPI,
        isDetailPageAPI,
        isMainPageAPI,
        isOnEditPage,
        isProductionDetailNavigation,
        isNavigatingToProductionDetail,
        isAlreadyOn404,
        willRedirect: !isDeleteRequest && !isAdminAPI && !isFormRelatedAPI && !isDetailPageAPI && !isMainPageAPI && !isOnEditPage && !isNavigatingToProductionDetail && !isAlreadyOn404
      });
        if (!isDeleteRequest && !isAdminAPI && !isFormRelatedAPI && !isDetailPageAPI && !isMainPageAPI && !isOnEditPage && !isNavigatingToProductionDetail && !isAlreadyOn404) {
        // Handle 404 Not Found - maybe show a custom 404 page
        console.log('🚨 apiClient - WOULD redirect to 404 page due to 404 response, but DISABLED FOR DEBUG');
        console.log('🚨 DEBUG - Failed API call details:', {
          url: error.config?.url,
          method: error.config?.method,
          currentPath: window.location.pathname,
          userAgent: navigator.userAgent,
          timestamp: new Date().toISOString()
        });
        // TEMPORARILY DISABLED: window.location.replace('/404');
      } else {
        console.log('🚫 apiClient - Not redirecting to 404, let component handle it');
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
