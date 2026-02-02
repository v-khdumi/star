import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AdminLayout = ({ title, subtitle, children, headerActions }) => {
  const location = useLocation();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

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
      description: 'Gestionare utilizatori și link-uri'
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
    },    {
      path: '/admin/database-sync',
      label: 'Sincronizare DB',
      icon: 'fas fa-sync-alt',
      description: 'Sincronizare production_arts → production_arts_v2'
    },
      // Configurare aplicație
    {
      path: '/admin/form-fields',
      label: 'Câmpuri formulare',
      icon: 'fas fa-edit',
      description: 'Configurare câmpuri dinamice'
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
  };  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50" data-component="admin-layout">      {/* Admin Header - Mobile only */}
      <div className="md:hidden app-header bg-white border-b border-gray-200 shadow-sm flex-shrink-0 z-30" data-component="app-header">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-4">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-gray-500 hover:text-primary-600 hover:bg-primary-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors"
              aria-label="Deschide meniul"
            >
              <div className="w-5 h-5 flex flex-col justify-center items-center">
                <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full ${mobileMenuOpen ? 'rotate-45 translate-y-1' : '-translate-y-0.5'}`}></span>
                <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full my-0.5 ${mobileMenuOpen ? 'opacity-0' : 'opacity-100'}`}></span>
                <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full ${mobileMenuOpen ? '-rotate-45 -translate-y-1' : 'translate-y-0.5'}`}></span>
              </div>
            </button>
            
            <h1 className="text-base font-bold text-gray-900">Admin</h1>
          </div>
          
          {/* Mobile User Info */}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {(user?.name || user?.email || 'A').charAt(0).toUpperCase()}
              </span>
            </div>
            <Link
              to="/"
              className="text-sm text-gray-500 hover:text-primary-600 p-2 rounded-md hover:bg-gray-50 transition-colors"
            >
              <i className="fas fa-external-link-alt text-xs"></i>
            </Link>
          </div>
        </div>
          {/* Mobile Navigation Dropdown */}
        <div className={`transition-all duration-300 ease-in-out ${mobileMenuOpen ? 'max-h-screen opacity-100 pb-4' : 'max-h-0 opacity-0 overflow-hidden'}`}>
          <nav className="bg-white rounded-lg p-2 border border-gray-200 shadow-sm space-y-0.5 mx-4 mt-1">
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
      </div>      {/* Main Layout Container - Desktop */}
      <div className="flex flex-1 w-full overflow-hidden">
        {/* Desktop Sidebar - Clean White with Autohide */}
        <aside 
          className={`hidden md:flex md:flex-col flex-shrink-0 admin-sidebar bg-white border-r border-gray-200 shadow-sm transition-all duration-300 ease-in-out ${
            sidebarExpanded ? 'w-60' : 'w-16'
          }`}
          onMouseEnter={() => setSidebarExpanded(true)}
          onMouseLeave={() => setSidebarExpanded(false)}
          data-component="admin-sidebar"
        >
          {/* Sidebar Header */}
          <div className="flex items-center h-16 px-4 border-b border-gray-100 bg-gradient-to-r from-primary-50 to-white">
            <div className="flex items-center flex-1 min-w-0">
              <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center shadow-md flex-shrink-0">
                <i className="fas fa-user-shield text-white text-sm"></i>
              </div>
              <div className={`ml-3 transition-all duration-300 overflow-hidden ${sidebarExpanded ? 'opacity-100 max-w-[150px]' : 'opacity-0 max-w-0'}`}>
                <h2 className="text-sm font-bold text-gray-800 whitespace-nowrap">Admin Panel</h2>
                <p className="text-xs text-gray-500 whitespace-nowrap">STAR Database</p>
              </div>
            </div>
            <Link
              to="/"
              className={`text-gray-400 hover:text-primary-600 transition-all duration-200 flex-shrink-0 ${sidebarExpanded ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}
              title="Mergi la site"
            >
              <i className="fas fa-external-link-alt text-sm"></i>
            </Link>
          </div>
          
          {/* Sidebar Navigation */}
          <nav className="flex-1 overflow-y-auto py-3 px-2">
            <div className="space-y-1">
              {navigationItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-item group relative flex items-center h-10 rounded-lg transition-all duration-200 ${
                    sidebarExpanded ? 'px-3' : 'justify-center'
                  } ${
                    isActivePath(item.path)
                      ? 'active admin-sidebar-active bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-primary-600'
                  }`}
                  title={!sidebarExpanded ? item.label : ''}
                >
                  {/* Active indicator bar */}
                  {isActivePath(item.path) && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary-500 rounded-r-full"></div>
                  )}
                  
                  {/* Icon - always centered in its space */}
                  <div className={`w-8 h-8 flex items-center justify-center rounded-md flex-shrink-0 transition-colors ${
                    isActivePath(item.path) 
                      ? 'bg-primary-100 text-primary-600' 
                      : 'text-gray-400 group-hover:text-primary-500 group-hover:bg-primary-50'
                  }`}>
                    <i className={`${item.icon} text-sm`}></i>
                  </div>
                  
                  {/* Label - aligned left */}
                  <div className={`ml-3 flex-1 flex items-center justify-between transition-all duration-300 overflow-hidden ${
                    sidebarExpanded ? 'opacity-100 max-w-[180px]' : 'opacity-0 max-w-0'
                  }`}>
                    <span className="text-sm font-medium whitespace-nowrap">{item.label}</span>
                    {item.badge && notificationCounts.unread > 0 && (
                      <span className="ml-2 bg-red-500 text-white text-xs font-bold rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                        {notificationCounts.unread > 99 ? '99+' : notificationCounts.unread}
                      </span>
                    )}
                  </div>
                  
                  {/* Badge for collapsed state */}
                  {!sidebarExpanded && item.badge && notificationCounts.unread > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-4 h-4 flex items-center justify-center text-[10px]">
                      {notificationCounts.unread > 9 ? '9+' : notificationCounts.unread}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </nav>
          
          {/* Sidebar Footer - User Info */}
          <div className={`border-t border-gray-100 p-3 bg-gray-50/50 ${sidebarExpanded ? '' : 'flex justify-center'}`}>
            <div className={`flex items-center ${sidebarExpanded ? '' : ''}`}>
              <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center shadow flex-shrink-0">
                <span className="text-white text-sm font-medium">
                  {(user?.name || user?.email || 'A').charAt(0).toUpperCase()}
                </span>
              </div>
              <div className={`ml-3 transition-all duration-300 overflow-hidden ${sidebarExpanded ? 'opacity-100 max-w-[150px]' : 'opacity-0 max-w-0'}`}>
                <p className="text-xs text-gray-400 whitespace-nowrap">Conectat ca</p>
                <p className="text-sm text-gray-700 font-medium truncate">{user?.name || user?.email}</p>
              </div>
            </div>
          </div>
        </aside>        {/* Main Content Area - Modern Design */}
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden admin-page bg-gradient-to-br from-gray-50 via-gray-50 to-primary-50/20">
          <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
            {/* Page Header - Modern Style */}
            {(title || headerActions) && (
              <div className="mb-6 sm:mb-8">
                <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">                  <div className="min-w-0 flex-1 text-left">
                    {title && (
                      <div className="flex items-center justify-start">
                        <div className="w-1 h-7 bg-gradient-to-b from-primary-500 to-primary-600 rounded-full mr-3 flex-shrink-0"></div>
                        <h1 className="text-xl sm:text-2xl md:text-2xl font-bold text-gray-800 tracking-tight text-left">{title}</h1>
                      </div>
                    )}
                    {subtitle && (
                      <p className="mt-2 ml-4 text-sm text-gray-500 text-left">{subtitle}</p>
                    )}
                  </div>
                  {headerActions && (
                    <div className="flex items-center space-x-3 flex-shrink-0">
                      {headerActions}
                    </div>
                  )}
                </div>
              </div>
            )}            {/* Page Content */}
            <div className="w-full text-left">
              {children}
            </div>
            
            {/* Bottom Spacer for footer visibility */}
            <div className="h-16 sm:h-20"></div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;