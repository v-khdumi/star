// src/services/apiClient.js
import axios from 'axios';
import toast from 'react-hot-toast';

// Create axios instance with some default config
const apiClient = axios.create({
  baseURL: '',  // Removed '/api' prefix since it's already included in the endpoint paths
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
apiClient.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('token');
    
    // If token exists, add to Authorization header
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle database connection errors
    if (!error.response) {
      // Network error or server not responding
      if (error.code === 'ECONNABORTED') {
        toast.error('Conexiunea la server a expirat. Vă rugăm să verificați conexiunea la internet și încercați din nou.');
      } else {
        toast.error('Imposibil de conectat la server. Serverul ar putea fi offline sau întâmpină probleme de conectare la baza de date.');
      }
      
      // Show detailed error message in development
      if (process.env.NODE_ENV !== 'production') {
        console.error('Network error details:', error);
      }
      
      return Promise.reject({
        message: 'Eroare de conexiune la server',
        serverDown: true,
        originalError: error
      });
    }    // Handle specific HTTP error codes
    switch(error.response.status) {
      case 401:
        // Unauthorized - display error but don't clear token unless it's a login
        if (error.config.url === '/api/auth/login') {
          localStorage.removeItem('token');
          toast.error('Credențiale invalide. Vă rugăm încercați din nou.');
        } else {
          console.error('Autorizare eșuată:', error.response.data?.message || 'Nu sunteți autorizat');
          toast.error('Sesiunea a expirat sau nu aveți autorizare. Reîmprospătați pagina sau autentificați-vă din nou.');
          
          // Stocăm un semnal că avem probleme cu token-ul
          localStorage.setItem('auth_issue', 'token_problem');
        }
        break;
        case 500:
        // Server error - likely database related
        if (error.response.data) {
          const errorData = error.response.data;
          const errorMsg = errorData.message || errorData.error || JSON.stringify(errorData);
          
          // Check specifically for PostgreSQL transaction errors
          if (errorMsg.includes('transaction') && errorMsg.includes('aborted')) {
            console.error('Transaction abortion error detected:', errorMsg);
            toast.error('Eroare de tranzacție în baza de date. Vă rugăm să încercați din nou.');
            
            // Mark transaction error for potential retry logic
            return Promise.reject({
              ...error,
              isTransactionError: true,
              message: 'Transaction aborted error',
              shouldRetry: true
            });
          }
          // Database connection errors
          else if (errorMsg.includes('database') || errorMsg.includes('connection')) {
            toast.error('Eroare de conexiune la baza de date. Vă rugăm să încercați mai târziu.');
          } 
          // General server error
          else {
            toast.error(`Eroare de server: ${errorMsg}`);
          }
        } else {
          toast.error('Eroare de server. Vă rugăm să încercați mai târziu.');
        }
        break;
      
      case 404:
        // Not found
        toast.error('Resursa solicitată nu a fost găsită.');
        break;
      
      default:
        // Other errors
        const errorMsg = error.response.data && error.response.data.message 
          ? error.response.data.message 
          : 'A apărut o eroare. Vă rugăm să încercați din nou.';
        
        toast.error(errorMsg);
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
