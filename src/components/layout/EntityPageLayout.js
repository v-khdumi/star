import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const EntityPageLayout = ({ title, subtitle, children, headerActions }) => {
  const location = useLocation();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  return (
    <div className="admin-layout min-h-screen bg-gray-50">      {/* Top Header - Same as AdminLayout */}
      <div className="bg-white border-b border-gray-200 relative z-10">
        <div className="max-w-none mx-auto">
          <div className="flex items-center justify-between h-16 px-4 xl:px-12 2xl:px-16">
            {/* Logo and Brand */}
            <div className="flex items-center">
              <Link to="/admin" className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-sm">
                  <i className="fas fa-star text-white text-sm"></i>
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-lg font-bold text-gray-900">STAR Admin</h1>
                </div>
              </Link>

              {/* Mobile menu button */}
              <button
                type="button"
                className="ml-4 md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <span className="sr-only">Open main menu</span>
                <i className={`fas ${mobileMenuOpen ? 'fa-times' : 'fa-bars'} text-lg`}></i>
              </button>

              <div className="flex items-center space-x-3">
                <div className="sm:hidden">
                  <h1 className="text-base font-bold text-gray-900">Admin</h1>
                </div>
              </div>
            </div>
            
            {/* User Info */}
            <div className="flex items-center space-x-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user?.name || user?.email}</p>
                <p className="text-xs text-gray-500">Administrator</p>
              </div>
              <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-white">
                  {(user?.name || user?.email || 'A').charAt(0).toUpperCase()}
                </span>
              </div>
              <Link
                to="/"
                className="text-sm text-gray-500 hover:text-primary-600 flex items-center p-2 rounded-md hover:bg-gray-50 transition-colors"
              >
                <i className="fas fa-external-link-alt text-xs mr-1"></i>
                <span className="hidden sm:inline">Site</span>
              </Link>
            </div>
          </div>
        </div>
      </div>      {/* Main Content Area - No sidebar, full width */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Page Header - Full width to match listing pages */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16 py-6">
            <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{title}</h1>
                {subtitle && (
                  <p className="mt-1 text-sm text-gray-600">{subtitle}</p>
                )}
              </div>
              {headerActions && (
                <div className="flex items-center space-x-3 flex-shrink-0">
                  {headerActions}
                </div>
              )}
            </div>
          </div>
        </div>        {/* Form Content - Full width container matching listing pages */}
        <div className="flex-1 bg-gray-50 pb-12 sm:pb-16">
          <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16 py-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 min-h-[calc(100vh-200px)]">
              <div className="p-6 lg:p-8 xl:p-10">
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EntityPageLayout;
