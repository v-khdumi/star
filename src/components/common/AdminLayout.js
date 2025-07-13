import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AdminLayout = ({ title, subtitle, children, headerActions }) => {
  const location = useLocation();
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigationItems = [
    {
      path: '/admin',
      label: 'Dashboard',
      icon: 'fas fa-tachometer-alt',
      description: 'Prezentare generală'
    },
    {
      path: '/admin/users',
      label: 'Utilizatori',
      icon: 'fas fa-users-cog',
      description: 'Gestionare utilizatori și moderatori'
    },
    {
      path: '/admin/registration-links',
      label: 'Link-uri înregistrare',
      icon: 'fas fa-link',
      description: 'Link-uri unice pentru moderatori'
    },
    {
      path: '/admin/reports',
      label: 'Rapoarte',
      icon: 'fas fa-chart-bar',
      description: 'Analize și statistici'
    },    {
      path: '/admin/ai',
      label: 'AI',
      icon: 'fas fa-robot',
      description: 'Gestionare Azure OpenAI'
    },
    {
      path: '/admin/blog',
      label: 'Blog',
      icon: 'fas fa-blog',
      description: 'Gestionare articole blog'
    },
    {
      path: '/admin/form-fields',
      label: 'Câmpuri formulare',
      icon: 'fas fa-edit',
      description: 'Configurare câmpuri dinamice'
    }
  ];

  const isActivePath = (path) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between px-4 sm:px-6 py-4">
            <div className="flex items-center space-x-4">
              {/* Mobile menu button */}
              <button
                type="button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <span className="sr-only">Deschide meniul</span>
                <i className={`fas ${sidebarOpen ? 'fa-times' : 'fa-bars'} text-lg`}></i>
              </button>
              
              {/* Admin Badge */}
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <i className="fas fa-crown text-purple-600 text-lg"></i>
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-xl font-bold text-gray-900">Panou Administrare</h1>
                  <p className="text-sm text-gray-500">STAR-CEMEC Management</p>
                </div>
                <div className="sm:hidden">
                  <h1 className="text-lg font-bold text-gray-900">Admin</h1>
                </div>
              </div>
            </div>
            
            {/* User Info */}
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user?.name || user?.email}</p>
                <p className="text-xs text-gray-500">Administrator</p>
              </div>
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-white">
                  {(user?.name || user?.email || 'A').charAt(0).toUpperCase()}
                </span>
              </div>
              <Link
                to="/"
                className="text-sm text-gray-500 hover:text-gray-700 flex items-center"
              >
                <i className="fas fa-external-link-alt mr-1"></i>
                <span className="hidden sm:inline">Vezi site-ul</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto flex relative">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          ></div>
        )}

        {/* Admin Sidebar */}
        <div className={`${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:inset-0`}>
          <nav className="p-4 space-y-2 h-full overflow-y-auto">
            {/* Mobile close button */}
            <div className="md:hidden flex justify-end mb-4">
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>
            
            {navigationItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)} // Close sidebar on mobile when navigating
                className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActivePath(item.path)
                    ? 'bg-primary-50 text-primary-700 border-l-4 border-primary-500'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-primary-600'
                }`}
              >
                <i className={`${item.icon} mr-3 ${isActivePath(item.path) ? 'text-primary-500' : 'text-gray-400'}`}></i>
                <div>
                  <div>{item.label}</div>
                  <div className="text-xs text-gray-500 font-normal">{item.description}</div>
                </div>
              </Link>
            ))}          
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-4 sm:p-6 md:p-8">
          {/* Page Header */}
          <div className="mb-6 md:mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{title}</h1>
                {subtitle && (
                  <p className="mt-1 text-sm text-gray-600">{subtitle}</p>
                )}
              </div>
              {headerActions && (
                <div className="flex items-center space-x-3">
                  {headerActions}
                </div>
              )}
            </div>
          </div>

          {/* Page Content */}
          <div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;