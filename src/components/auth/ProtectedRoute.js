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
  requireModerator = false 
}) => {
  const { user, loading, isAdmin, isModerator, isApprovedUser } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="flex justify-content-center align-items-center" style={{ minHeight: '50vh' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    // Redirect to login with current location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (!isApprovedUser()) {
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
  }
  if (requireAdmin && !isAdmin()) {
    return (
      <div className="container mx-auto mt-8 px-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <h4 className="font-bold text-lg mb-2">Acces Restricționat</h4>
          <p>Nu aveți permisiunea de a accesa această pagină. Doar administratorii pot accesa această secțiune.</p>
        </div>
      </div>
    );
  }
  if (requireModerator && !isModerator() && !isAdmin()) {
    return (
      <div className="container mx-auto mt-8 px-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <h4 className="font-bold text-lg mb-2">Acces Restricționat</h4>
          <p>Nu aveți permisiunea de a accesa această pagină. Doar moderatorii și administratorii pot accesa această secțiune.</p>
        </div>
      </div>
    );
  }
  // Legacy role checking for backward compatibility
  if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
    return (
      <div className="container mx-auto mt-8 px-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <h4 className="font-bold text-lg mb-2">Acces Restricționat</h4>
          <p>Nu aveți permisiunea de a accesa această pagină.</p>
        </div>
      </div>
    );
  }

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
 * Component for moderator and admin routes
 */
export const ModeratorRoute = ({ children }) => {
  return (
    <ProtectedRoute requireModerator={true}>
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