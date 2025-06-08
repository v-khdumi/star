import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, requiredRoles = [] }) => {
  const { user } = useAuth();
  
  if (!user) {
    // User is not authenticated, redirect to login
    return <Navigate to="/login" replace />;
  }
  
  // If specific roles are required, check if the user has one of those roles
  if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
    // User doesn't have the required role
    return <Navigate to="/" replace />;
  }
  
  // User is authenticated and has the required role (if any), render the children components
  return children;
};

export default ProtectedRoute;