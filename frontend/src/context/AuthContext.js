import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../services/apiClient';
// import toast from 'react-hot-toast'; // Removed unused import

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
    // Check if user is already logged in on first load
  useEffect(() => {
    console.log('AuthContext: useEffect triggered, checking stored user...');
    try {
      const storedUser = localStorage.getItem('user');
      console.log('AuthContext: storedUser from localStorage:', storedUser);
      
      if (storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          console.log('AuthContext: parsed userData:', userData);
          setUser(userData);
          
          // Asigură-te că tokenul este salvat și în localStorage separat
          if (userData.token && !localStorage.getItem('token')) {
            localStorage.setItem('token', userData.token);
            console.log('AuthContext: token saved to localStorage');
          }
        } catch (error) {
          console.error('Error parsing stored user:', error);
          localStorage.removeItem('user');
          localStorage.removeItem('token');
        }
      }
      
      console.log('AuthContext: setting loading to false');
      setLoading(false);
    } catch (error) {
      console.error('AuthContext: useEffect error:', error);
      setLoading(false);
    }
  }, []);

  // We don't need axios interceptors here anymore as they're handled in apiClient.js
  
  const login = function(email, password) {
    console.log('Login attempt with:', { email, password: '******' });
    return apiClient.post('/api/auth/login', { email, password })
      .then(function(response) {
        console.log('Login successful, response:', response.data);
        const userData = response.data;
          setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
        
        // Salvează tokenul separat pentru a putea fi folosit de apiClient
        if (userData.token) {
          localStorage.setItem('token', userData.token);
          console.log('Token saved successfully');
        } else {
          console.error('No token received from server in login response');
        }
        
        return userData;
      })
      .catch(function(error) {
        console.error('Login error details:', error);
        throw new Error(error.response?.data?.message || 'Authentication failed');
      });
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };
  
  const register = function(userData) {
    console.log('Register attempt with:', { ...userData, password: '******' });
    return apiClient.post('/api/auth/register', userData)
      .then(function(response) {
        console.log('Registration successful, response:', response.data);
        return response.data;
      })
      .catch(function(error) {
        console.error('Registration error details:', error);
        throw new Error(error.response?.data?.message || 'Registration failed');
      });
  };

  // Verificare periodică a validității token-ului
  useEffect(() => {
    if (!user) return; // Nu facem verificări dacă utilizatorul nu este autentificat
    
    // Verificăm token-ul inițial și apoi la fiecare 5 minute
    const checkToken = async () => {
      try {
        // Încercăm să accesăm profilul utilizatorului pentru a verifica token-ul
        await apiClient.get('/api/auth/me');
        console.log('Token valid, sesiune activă');
      } catch (error) {
        console.error('Eroare verificare token:', error);
        // Dacă primim 401, înseamnă că token-ul nu mai este valid
        if (error.response && error.response.status === 401) {
          console.warn('Token invalid sau expirat, deconectare automată');
          logout();
        }
      }
    };
    
    // Rulăm verificarea inițială
    checkToken();
    
    // Setăm un interval pentru verificări periodice
    const tokenInterval = setInterval(checkToken, 5 * 60 * 1000); // 5 minute
    
    // Curățăm interval-ul la dezmontarea componentei
    return () => clearInterval(tokenInterval);
  }, [user]); // Se rulează doar când se schimbă user
  const value = {
    user,
    login,
    logout,
    register,
    loading
  };

  console.log('AuthContext: rendering, loading:', loading, 'user:', user);
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}