import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AdminLayout = ({ title, subtitle, children, headerActions }) => {
  const location = useLocation();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [notificationCounts, setNotificationCounts] = useState({ unread: 0 });
  
  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);  // Fetch notification counts
  useEffect(() => {
    const fetchNotificationCounts = async () => {
      try {
        // Temporarily disabled until notifications table is created
        // const response = await apiClient.get('/admin/notifications?limit=1');
        
        // if (response?.data?.success && response.data.counts) {
        //   setNotificationCounts(response.data.counts);
        // }
        
        // Set default values for now
        setNotificationCounts({ unread: 0 });
      } catch (error) {
        // Silently handle errors (likely missing notifications table)
        // console.error('Error fetching notification counts:', error);
        setNotificationCounts({ unread: 0 }); // Set default values
      }
    };

    fetchNotificationCounts();
    
    // Refresh counts every 30 seconds (disabled for now)
    // const interval = setInterval(fetchNotificationCounts, 30000);
    // return () => clearInterval(interval);
  }, []);
  const navigationItems = [
    // Dashboard și prezentare generală
    {
      path: '/admin',
      label: 'Dashboard',
      icon: 'fas fa-tachometer-alt',
      description: 'Prezentare generală'
    },
    
    // Gestionare utilizatori
    {
      path: '/admin/users',
      label: 'Utilizatori',
      icon: 'fas fa-users-cog',
      description: 'Gestionare utilizatori și editori'
    },
    {
      path: '/admin/registration-links',
      label: 'Link-uri înregistrare',
      icon: 'fas fa-link',
      description: 'Link-uri unice pentru editori'
    },
    
    // Gestionare conținut
    {
      path: '/admin/notifications',
      label: 'Notificări',
      icon: 'fas fa-bell',
      description: 'Cereri de aprobat și notificări',
      badge: true // This will show notification count
    },    {
      path: '/admin/vocabulary',
      label: 'Gestionare vocabular',
      icon: 'fas fa-tags',
      description: 'Administrează termenii din vocabular'
    },    {
      path: '/admin/duplicates',
      label: 'Detecția duplicatelor',
      icon: 'fas fa-clone',
      description: 'Identificare și gestionare duplicate'
    },
    {
      path: '/admin/database-sync',
      label: 'Sincronizare baze de date',
      icon: 'fas fa-sync-alt',
      description: 'Sincronizare production_arts → production_arts_v2'
    },
    {
      path: '/admin/image-management',
      label: 'Gestionare imagini',
      icon: 'fas fa-images',
      description: 'Administrează imaginile din aplicație'
    },
    
    // Configurare aplicație
    {
      path: '/admin/form-fields',
      label: 'Câmpuri formulare',
      icon: 'fas fa-edit',
      description: 'Configurare câmpuri dinamice'
    },    {
      path: '/admin/homepage',
      label: 'Homepage',
      icon: 'fas fa-home',
      description: 'Configurare pagină principală'
    },
    {
      path: '/admin/design',
      label: 'Design',
      icon: 'fas fa-palette',
      description: 'Configurare design și layout'
    },
    {
      path: '/admin/about-content',
      label: 'Despre noi',
      icon: 'fas fa-info-circle',
      description: 'Gestionare pagină despre noi'
    },
    {
      path: '/admin/blog',
      label: 'Blog',
      icon: 'fas fa-blog',
      description: 'Gestionare articole blog'
    },
    
    // Instrumente și analize
    {
      path: '/admin/reports',
      label: 'Rapoarte',
      icon: 'fas fa-chart-bar',
      description: 'Analize și statistici'
    },
    {
      path: '/admin/ai',
      label: 'AI',
      icon: 'fas fa-robot',
      description: 'Gestionare Azure OpenAI'
    }
  ];

  const isActivePath = (path) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">      {/* Admin Header - Like normal Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-none mx-auto px-4 xl:px-8 2xl:px-12">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3">
            <div className="flex items-center space-x-4">
              {/* Mobile menu button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-md text-gray-500 hover:text-primary-600 hover:bg-primary-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors"
                aria-label="Deschide meniul"
              >
                <div className="w-5 h-5 flex flex-col justify-center items-center">
                  <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full ${mobileMenuOpen ? 'rotate-45 translate-y-1' : '-translate-y-0.5'}`}></span>
                  <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full my-0.5 ${mobileMenuOpen ? 'opacity-0' : 'opacity-100'}`}></span>
                  <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full ${mobileMenuOpen ? '-rotate-45 -translate-y-1' : 'translate-y-0.5'}`}></span>
                </div>
              </button>
              
              {/* Admin Badge */}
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
            {/* Mobile Navigation Dropdown - like Header.js */}
          <div className={`md:hidden transition-all duration-300 ease-in-out z-20 ${mobileMenuOpen ? 'max-h-screen opacity-100 pb-4' : 'max-h-0 opacity-0 overflow-hidden'}`}>
            <nav className="bg-white rounded-lg p-2 border border-gray-200 shadow-sm space-y-0.5 mt-1">
              {navigationItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    isActivePath(item.path)
                      ? 'bg-primary-50 text-primary-700 font-semibold border-l-4 border-primary-500'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-primary-600 border-l-4 border-transparent'
                  }`}
                >
                  <i className={`${item.icon} mr-2.5 ${isActivePath(item.path) ? 'text-primary-500' : 'text-gray-400'}`}></i>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span>{item.label}</span>
                      {item.badge && notificationCounts.unread > 0 && (
                        <span className="bg-red-500 text-white text-xs font-bold rounded-full px-2 py-0.5 min-w-[18px] text-center ml-2">
                          {notificationCounts.unread > 99 ? '99+' : notificationCounts.unread}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 font-normal mt-0.5">
                      {item.description}
                    </div>
                  </div>
                </Link>
              ))}
              
              {/* Mobile User Info */}
              <div className="border-t border-gray-100 pt-2 mt-2">
                <div className="flex items-center bg-gray-50 rounded-md p-2 mx-1">
                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center shadow-sm">
                    <span className="text-white text-sm font-medium">
                      {(user?.name || user?.email || 'A').charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="ml-2.5">
                    <p className="text-xs text-gray-500 font-medium">Administrator:</p>
                    <p className="text-sm text-gray-700 font-medium">{user?.name || user?.email}</p>
                  </div>
                </div>
              </div>
            </nav>
          </div>
        </div>
      </div>      {/* Main Layout Container */}
      <div className="flex flex-1 w-full relative overflow-hidden">        {/* Desktop Sidebar - Clean and compact */}
        <div className="hidden md:flex md:flex-shrink-0 md:w-64 pl-4 lg:pl-6">
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navigationItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`group flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActivePath(item.path)
                    ? 'bg-primary-50 text-primary-700 border-l-4 border-primary-500'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-primary-600'
                }`}
              >
                <div className={`flex items-center justify-center w-8 h-8 rounded-lg mr-3 transition-colors ${
                  isActivePath(item.path) 
                    ? 'bg-primary-100 text-primary-600' 
                    : 'bg-gray-100 text-gray-500 group-hover:bg-primary-50 group-hover:text-primary-600'
                }`}>
                  <i className={`${item.icon} text-sm`}></i>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{item.label}</span>
                    {item.badge && notificationCounts.unread > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold rounded-full px-2 py-0.5 min-w-[18px] text-center ml-2">
                        {notificationCounts.unread > 99 ? '99+' : notificationCounts.unread}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 font-normal mt-0.5 truncate">
                    {item.description}
                  </div>
                </div>
              </Link>
            ))}
          </nav>
        </div>        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden px-4 lg:px-6 xl:px-8">
          {/* Page Header */}
          <div className="flex-shrink-0 mb-6 pt-4">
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

          {/* Page Content */}
          <div className="flex-1 overflow-y-auto pb-8">
            <div className="w-full">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;