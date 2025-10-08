import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import apiClient from '../services/apiClient';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);  // Function to get current user data from Azure PostgreSQL database
  const getCurrentUser = async () => {
    try {
      console.log('🔄 Fetching current user from Azure PostgreSQL...');
      const response = await apiClient.get('/auth/me');
      
      if (response.data && response.data.success && response.data.user) {
        const userData = response.data.user;
        console.log('✅ User data loaded from database:', {
          id: userData.id,
          email: userData.email,
          role: userData.role,
          status: userData.status,
          institution_id: userData.institution_id,
          institution_name: userData.institution_name
        });
        
        setUser(userData);
        return userData;
      } else {
        console.log('❌ No user data received from server');
        return null;
      }    } catch (error) {
      console.error('❌ Error fetching user from database:', error);
      
      // If token is invalid, clear it
      if (error.response?.status === 401) {
        console.log('🚨 Invalid token from /auth/me, clearing localStorage');
        localStorage.removeItem('userData');
        setUser(null);
        // Don't re-throw the error for 401 - this is expected for non-logged in users
        return null;
      }
      
      // For other errors, still throw
      throw error;
    }
  };

  // Check if user is authenticated on app load
  useEffect(() => {
    const initializeAuth = async () => {
      console.log('🔄 AuthContext: Initializing authentication...');
      
      try {
        // Check if we have a stored token (only the token, not user data)
        const storedUserData = localStorage.getItem('userData');
        
        if (storedUserData) {
          try {
            const tokenData = JSON.parse(storedUserData);
              if (tokenData.token && typeof tokenData.token === 'string' && tokenData.token.trim() !== '') {
              console.log('✅ Valid token found in localStorage, fetching user from database...');
              
              // Fetch current user data from Azure PostgreSQL
              try {
                await getCurrentUser();
              } catch (authError) {
                // Handle auth errors gracefully - don't crash the app
                console.log('ℹ️ Auth check failed (expected for non-logged users):', authError.message);
                setUser(null);
              }
            } else {
              console.log('❌ No valid token in localStorage');
              localStorage.removeItem('userData');
            }
          } catch (parseError) {
            console.error('❌ Error parsing token data:', parseError);
            localStorage.removeItem('userData');
          }
        } else {
          console.log('ℹ️ No stored token found');
        }
      } catch (error) {
        console.error('❌ Error initializing auth:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    
    initializeAuth();
  }, []);
  // Login function - authenticate with Azure PostgreSQL
  const login = useCallback(async (email, password) => {
    try {
      console.log('🔐 Attempting login for:', email);
      
      const response = await apiClient.post('/auth/login', {
        email,
        password
      });
        if (response.data.success) {
        const { user: userData, token, passwordChangeRequired } = response.data;
          console.log('✅ Login successful, user authenticated from Azure PostgreSQL:', {
          id: userData.id,
          email: userData.email,
          role: userData.role,
          status: userData.status,
          institution_id: userData.institution_id,
          passwordChangeRequired
        });
          // Store only the token in localStorage
        const tokenToStore = { token };
        console.log('💾 Storing token data in localStorage:', { 
          tokenExists: !!token, 
          tokenType: typeof token, 
          tokenPreview: token ? `${token.substring(0, 20)}...` : 'null',
          dataToStore: tokenToStore 
        });
        localStorage.setItem('userData', JSON.stringify(tokenToStore));
        
        // Verify what was actually stored
        const storedData = localStorage.getItem('userData');
        console.log('✅ Verification - Data stored in localStorage:', storedData);
        try {
          const parsedStored = JSON.parse(storedData);
          console.log('✅ Verification - Parsed stored data:', { 
            hasToken: !!parsedStored.token, 
            tokenType: typeof parsedStored.token,
            tokenPreview: parsedStored.token ? `${parsedStored.token.substring(0, 20)}...` : 'null'
          });
        } catch (e) {
          console.error('❌ Verification - Error parsing stored data:', e);
        }
        
        // Set user data in state (this comes from the database)
        setUser(userData);
        
        console.log('🔄 User set in state after login:', userData);
        
        return { 
          success: true,
          message: 'Autentificare reușită!',
          user: userData,
          passwordChangeRequired
        };
      }
      
      return { 
        success: false, 
        message: response.data.message || 'Autentificare eșuată' 
      };
      
    } catch (error) {
      console.error('❌ Login error:', error);
      
      if (error.response?.status === 401) {
        return { 
          success: false, 
          message: 'Email sau parolă incorectă' 
        };
      }
      
      return { 
        success: false, 
        message: error.response?.data?.message || 'Eroare la autentificare' 
      };
    }
  }, []);
  // Register function - create user in Azure PostgreSQL
  const register = useCallback(async (userData) => {
    try {
      console.log('📝 Attempting registration for:', userData.email);
      
      const response = await apiClient.post('/auth/register-editor', userData);
      
      if (response.data.success) {
        console.log('✅ Registration successful in Azure PostgreSQL');
        return response.data;
      }
      
      throw new Error(response.data.message || 'Registration failed');
    } catch (error) {
      console.error('❌ Registration error:', error);
      
      let errorMessage = 'Registration failed';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      throw new Error(errorMessage);
    }
  }, []);
  // Logout function
  const logout = useCallback(() => {
    console.log('👋 Logging out user...');
    
    // Clear user state
    setUser(null);
    
    // Clear token from localStorage
    localStorage.removeItem('userData');
    sessionStorage.clear();
    
    // Clear any cached API data
    if (window.apiCache) {
      window.apiCache.clear();
    }
    
    console.log('✅ User logged out successfully');
  }, []);

  // Refresh user data from database
  const refreshUser = useCallback(async () => {
    try {
      console.log('🔄 Refreshing user data from Azure PostgreSQL...');
      return await getCurrentUser();
    } catch (error) {
      console.error('❌ Error refreshing user data:', error);
      throw error;
    }
  }, []);  // Enhanced role checking functions
  const userRole = useMemo(() => {
    if (!user) return { 
      userRole: undefined,
      userStatus: undefined,
      isAdmin: false, 
      isEditor: false, 
      isPending: false, 
      isApproved: false 
    };
    
    console.log('🔍 AuthContext - Checking user role:', { 
      userRole: user.role, 
      userStatus: user.status,
      userObject: user 
    });
    
    const isAdmin = user.role === 'admin' || 
                   user.role === 'administrator' ||
                   user.role === 'Administrator' ||
                   user.role === 'Admin';
                   
    const isEditor = user.role === 'editor' || 
                    user.role === 'Editor' ||
                    user.role === 'EDITOR' ||
                    user.role === 'moderator' ||
                    user.role === 'Moderator' ||
                    user.role === 'MODERATOR';
                       
    const isPending = user.status === 'pending';
    const isApproved = user.status === 'approved' || user.status === 'active';    
    console.log('🔍 User role calculated from database:', { 
      userRole: user.role, 
      userStatus: user.status,
      isAdmin, 
      isEditor, 
      isPending, 
      isApproved 
    });
    
    return { 
      userRole: user.role,
      userStatus: user.status,
      isAdmin, 
      isEditor, 
      isPending, 
      isApproved 
    };
  }, [user]);  const isAdmin = useCallback(() => {
    const result = userRole.isAdmin;
    console.log('🔍 isAdmin() called:', { user: user?.email, role: user?.role, result });
    return result;
  }, [userRole.isAdmin, user]);
  
  const isEditor = useCallback(() => {
    const result = userRole.isEditor;
    console.log('🔍 isEditor() called:', { user: user?.email, role: user?.role, result });
    return result;
  }, [userRole.isEditor, user]);
  const isPendingUser = useCallback(() => userRole.isPending, [userRole.isPending]);
  const isApprovedUser = useCallback(() => userRole.isApproved, [userRole.isApproved]);
  
  const canAccessAdminArea = useCallback(() => userRole.isAdmin && userRole.isApproved, [userRole.isAdmin, userRole.isApproved]);
  const canManageContent = useCallback(() => (userRole.isAdmin || userRole.isEditor) && userRole.isApproved, [userRole.isAdmin, userRole.isEditor, userRole.isApproved]);
  const canManageUsers = useCallback(() => userRole.isAdmin && userRole.isApproved, [userRole.isAdmin, userRole.isApproved]);

  const getUserInstitution = useCallback(() => user?.institution_id || null, [user?.institution_id]);
  const getUserInstitutionName = useCallback(() => user?.institution_name || null, [user?.institution_name]);  // Check if user can edit specific content based on institution (from database)
  const canEditContent = useCallback((contentInstitutionId, contentCreatorId = null) => {
    if (!user || !userRole.isApproved) return false;
    if (userRole.isAdmin) return true;
    if (userRole.isEditor) {
      const userInstitution = user?.institution_id;
      return (userInstitution && userInstitution === contentInstitutionId) || 
             (contentCreatorId && contentCreatorId === user?.id);
    }
    return false;
  }, [user, userRole.isApproved, userRole.isAdmin, userRole.isEditor]);
  
  const canViewContent = useCallback((contentInstitutionId, contentCreatorId = null) => {
    if (!user || !userRole.isApproved) return false;
    if (userRole.isAdmin) return true;
    if (userRole.isEditor) {
      const userInstitution = user?.institution_id;
      return (userInstitution && userInstitution === contentInstitutionId) || 
             (contentCreatorId && contentCreatorId === user?.id);
    }
    return false;
  }, [user, userRole.isApproved, userRole.isAdmin, userRole.isEditor]);

  // Get data filter for API requests based on user permissions from database
  const getDataFilter = useCallback(() => {
    if (!user) return { id: null };
    if (userRole.isAdmin) return {};
    if (userRole.isEditor) {
      const userInstitution = user?.institution_id;
      const userId = user?.id;
      return {
        $or: [
          { institution_id: userInstitution },
          { created_by: userId }
        ]
      };
    }    return { id: null };
  }, [user, userRole.isAdmin, userRole.isEditor]);

  const value = useMemo(() => ({
    user,
    login,
    logout,
    register,
    refreshUser,
    loading,
    isAdmin,
    isEditor,
    isPendingUser,
    isApprovedUser,
    canAccessAdminArea,
    canManageContent,
    canManageUsers,
    getUserInstitution,
    getUserInstitutionName,
    canEditContent,
    canViewContent,
    getDataFilter  }), [
    user, 
    login,
    logout,
    register,
    refreshUser,
    loading, 
    isAdmin, 
    isEditor, 
    isPendingUser, 
    isApprovedUser, 
    canAccessAdminArea, 
    canManageContent, 
    canManageUsers, 
    getUserInstitution, 
    getUserInstitutionName, 
    canEditContent, 
    canViewContent, 
    getDataFilter
  ]);

  console.log('🚀 AuthContext: rendering, loading:', loading, 'user from Azure PostgreSQL:', !!user);
  console.log('🚀 User role from database:', user?.role);
  console.log('🚀 Can manage content:', canManageContent());

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
