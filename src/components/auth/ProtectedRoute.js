import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * Higher-order component for protecting routes that require authentication
 */
const ProtectedRoute = ({ 
  children, 
  requiredRoles = [], 
  requireAdmin = false, 
  requireEditor = false 
}) => {
  const { user, loading, isAdmin, isEditor, isApprovedUser } = useAuth();
  const location = useLocation();
  
  // Debug logging
  console.log('🔒 ProtectedRoute - Checking access:', {
    path: location.pathname,
    user: user ? user.email : 'NOT_LOGGED_IN',
    loading,
    requireAdmin,
    requireEditor
  });
  
  if (loading) {
    console.log('⏳ ProtectedRoute - Still loading auth state...');
    return (
      <div className="flex justify-content-center align-items-center" style={{ minHeight: '50vh' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  // CRITICAL: Check if user exists FIRST before any other checks
  if (!user) {
    console.log('🚫 ProtectedRoute - No user found, redirecting to login');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Only check approval status if user exists
  if (!isApprovedUser()) {
    console.log('⚠️ ProtectedRoute - User not approved:', user.email);
    return (
      <div className="container mx-auto mt-8 px-4">
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <h4 className="font-bold text-lg mb-2">Cont în așteptare</h4>
          <p>
            Contul dumneavoastră este în curs de aprobare. Veți fi notificat prin email 
            când contul va fi activat de către un administrator.
          </p>
        </div>
      </div>
    );
  }  // Check admin requirement
  if (requireAdmin && !isAdmin()) {
    console.log('🚫 ProtectedRoute - Admin required but user is not admin:', { 
      email: user.email, 
      role: user.role, 
      isAdmin: isAdmin() 
    });
    return (
      <div className="container mx-auto mt-8 px-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <h4 className="font-bold text-lg mb-2">Acces Restricționat</h4>
          <p>Nu aveți permisiunea de a accesa această pagină. Doar administratorii pot accesa această secțiune.</p>
        </div>
      </div>
    );
  }
  
  // Check editor requirement
  if (requireEditor && !isEditor() && !isAdmin()) {
    console.log('🚫 ProtectedRoute - Editor/Admin required but user has insufficient permissions:', { 
      email: user.email, 
      role: user.role, 
      isEditor: isEditor(), 
      isAdmin: isAdmin() 
    });
    return (
      <div className="container mx-auto mt-8 px-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <h4 className="font-bold text-lg mb-2">Acces Restricționat</h4>
          <p>Nu aveți permisiunea de a accesa această pagină. Doar editorii și administratorii pot accesa această secțiune.</p>
        </div>
      </div>
    );
  }  // Legacy role checking for backward compatibility
  if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
    console.log('🚫 ProtectedRoute - Required roles not met:', { 
      email: user.email, 
      role: user.role, 
      requiredRoles 
    });
    return (
      <div className="container mx-auto mt-8 px-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <h4 className="font-bold text-lg mb-2">Acces Restricționat</h4>
          <p>Nu aveți permisiunea de a accesa această pagină.</p>
        </div>
      </div>
    );
  }

  // All checks passed - grant access
  console.log('✅ ProtectedRoute - Access granted:', { 
    email: user.email, 
    role: user.role, 
    path: location.pathname 
  });
  
  return children;
};

/**
 * Component for admin-only routes
 */
export const AdminRoute = ({ children }) => {
  return (
    <ProtectedRoute requireAdmin={true}>
      {children}
    </ProtectedRoute>
  );
};

/**
 * Component for editor and admin routes
 */
export const EditorRoute = ({ children }) => {
  return (
    <ProtectedRoute requireEditor={true}>
      {children}
    </ProtectedRoute>
  );
};

/**
 * Component for any authenticated user route
 */
export const AuthRoute = ({ children }) => {
  return (
    <ProtectedRoute>
      {children}
    </ProtectedRoute>
  );
};

export default ProtectedRoute;