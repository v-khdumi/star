import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import aiSettingsService from '../../services/aiSettingsService';
import homepageService from '../../services/homepageService';
import Logo from '../common/Logo';
import ChangePasswordModal from '../auth/ChangePasswordModal';

function Header() {
  const { user, logout, isAdmin, isEditor } = useAuth();
  
  // Debug logging pentru utilizator și rol
  React.useEffect(() => {
    console.log('🔍 Header - User state:', {
      user: user ? {
        email: user.email,
        role: user.role,
        status: user.status,
        institution_id: user.institution_id
      } : null,
      isAdminResult: isAdmin(),
      isEditorResult: isEditor()
    });
  }, [user, isAdmin, isEditor]);
  
  const [pageEnabled, setPageEnabled] = useState(true); // Default to true
  const [headerSettings, setHeaderSettings] = useState({
    title: 'Repertoriul Digital',
    subtitle: 'Spectacole teatrale și muzicale'
  });
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Check if AI page is enabled
  useEffect(() => {
    const checkPageStatus = async () => {      try {
        const enabled = await aiSettingsService.isPageEnabled();
        setPageEnabled(enabled);
      } catch (error) {
        // Suppress error logging for 401 errors to avoid console spam
        if (!error.message?.includes('401')) {
          console.error('Error checking AI page status:', error);
        }
        setPageEnabled(false);
      }
    };    checkPageStatus();
    
    // Poll for updates every 5 seconds for immediate response to admin changes
    const interval = setInterval(checkPageStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  // Load header settings
  useEffect(() => {    const loadHeaderSettings = async () => {
      try {
        const settings = await homepageService.getSettings();
        
        // If settings exist, use them exactly as they are (including empty strings for hiding)
        // Only use defaults if settings are null/undefined
        if (settings && (settings.hasOwnProperty('header_title') || settings.hasOwnProperty('header_subtitle'))) {
          setHeaderSettings({
            title: settings.header_title || '',
            subtitle: settings.header_subtitle || ''
          });
        } else {
          // Use defaults only when no settings exist at all
          setHeaderSettings({
            title: 'Repertoriul Digital',
            subtitle: 'Spectacole teatrale și muzicale'
          });
        }
      } catch (error) {
        console.error('Error loading header settings:', error);
        // Keep default values on error
        setHeaderSettings({
          title: 'Repertoriul Digital',
          subtitle: 'Spectacole teatrale și muzicale'
        });
      }
    };

    loadHeaderSettings();    // Listen for settings changes
    const handleSettingsChange = (newSettings) => {
      if (newSettings) {
        // Use the exact values from settings (including empty strings for hiding)
        setHeaderSettings({
          title: newSettings.header_title || '',
          subtitle: newSettings.header_subtitle || ''
        });
      }
    };

    homepageService.addListener(handleSettingsChange);

    return () => {
      homepageService.removeListener(handleSettingsChange);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };
  const isActivePath = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  // Toate elementele de navigare pe un singur rând
  const navigationItems = [
    { path: '/', label: 'Acasă', icon: 'fa-home' },
    { path: '/despre-noi', label: 'Despre noi', icon: 'fa-info-circle' },
    { path: '/blog', label: 'Blog', icon: 'fa-blog' },
    { path: '/contact', label: 'Contact', icon: 'fa-envelope' },
    // Only include AI link if AI page is enabled
    ...(pageEnabled ? [{ path: '/ai-chat', label: 'AI', icon: 'fa-comments' }] : []),
    { path: '/spectacole', label: 'Spectacole', icon: 'fa-theater-masks' },
    { path: '/lucrari', label: 'Lucrări', icon: 'fa-book-open' },
    { path: '/persoane', label: 'Persoane', icon: 'fa-users' },
    { path: '/institutii', label: 'Instituții', icon: 'fa-building' }
  ];

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">      {/* Top colored bar */}
      <div className="h-4" style={{ background: '#2C5282' }}>
      </div>
        {/* Main header */}      
      <div className="max-w-none mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 2xl:px-16">
        <div className="flex justify-between items-center py-2.5">{/* Logo */}          <Link to="/" className="flex items-center space-x-2 sm:space-x-3 group">
            <Logo size="small" className="transition-transform duration-200 group-hover:scale-105" />
            {(headerSettings.title || headerSettings.subtitle) && (
              <div className="hidden sm:block">
                {headerSettings.title && (
                  <h1 className="text-base sm:text-lg font-bold text-gray-800 leading-tight group-hover:text-primary-600 transition-colors duration-200">
                    {headerSettings.title}
                  </h1>
                )}
                {headerSettings.subtitle && (
                  <p className="text-xs text-gray-500 leading-none">
                    {headerSettings.subtitle}
                  </p>
                )}
              </div>
            )}
          </Link>{/* Desktop Navigation - toate pe un singur rând, frumos delimitate */}
          <nav className="hidden lg:flex items-center">
            <div className="flex items-center bg-gray-50 rounded-lg p-1 border border-gray-200 shadow-sm space-x-0.5">
              {navigationItems.map((item, index) => (
                <React.Fragment key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center px-2.5 py-1.5 text-xs font-medium transition-all duration-200 rounded-md whitespace-nowrap ${
                      isActivePath(item.path)
                        ? 'text-primary-700 bg-white font-semibold shadow-sm border border-primary-200'
                        : 'text-gray-600 hover:text-primary-600 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <i className={`fas ${item.icon} mr-1.5 ${isActivePath(item.path) ? 'text-primary-500' : 'text-gray-400'}`}></i>
                    <span>{item.label}</span>
                  </Link>                  {/* Separator între Contact și Spectacole */}
                  {item.path === '/contact' && (
                    <div className="h-4 w-px bg-gray-300 mx-1"></div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </nav>
          
          {/* User Menu & Mobile Menu Button */}
          <div className="flex items-center space-x-3">            {/* User Section - doar Admin/Editor și Deconectare cu dimensiuni uniforme */}
            {user ? (
              <div className="flex flex-col items-end space-y-1">                
                {/* Admin/Editor Buttons */}                
                <div className="flex items-center space-x-2">
                  {/* Show Admin Panel button */}
                  {(user?.role === 'Administrator' || user?.role === 'admin' || isAdmin()) && (
                    <Link 
                      to="/admin" 
                      className="flex items-center justify-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 shadow-sm min-w-[90px] h-[30px]"
                    >
                      <span className="bg-purple-100 text-purple-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                        <i className="fas fa-crown text-xs"></i>
                      </span>
                      Admin Panel
                    </Link>
                  )}                
                  {/* Show Editor Panel button */}
                  {(user?.role === 'editor' || user?.role === 'Editor' || user?.role === 'moderator' || user?.role === 'Moderator' || isEditor()) && (
                    <Link 
                      to="/editor" 
                      className="flex items-center justify-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 shadow-sm min-w-[90px] h-[30px]"
                    >
                      <span className="bg-blue-100 text-blue-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                        <i className="fas fa-user-cog text-xs"></i>
                      </span>
                      Editor Panel
                    </Link>
                  )}
                    {/* Change Password button */}                  <button 
                    onClick={() => setShowPasswordModal(true)}
                    className="flex items-center justify-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 p-1.5 rounded-md text-xs font-medium transition-all duration-200 shadow-sm w-[30px] h-[30px]"
                    title="Schimbă parola"
                  >
                    <span className="bg-yellow-100 text-yellow-600 p-0.5 rounded flex items-center justify-center">
                      <i className="fas fa-key text-xs"></i>
                    </span>
                  </button>
                  
                  {/* Logout button */}
                  {user && (
                    <button 
                      onClick={handleLogout}
                      className="flex items-center justify-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 shadow-sm min-w-[90px] h-[30px]"
                    >
                      <span className="bg-red-100 text-red-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                        <i className="fas fa-sign-out-alt text-xs"></i>
                      </span>
                      Deconectare
                    </button>
                  )}
                </div>
              </div>) : (
              <div className="flex flex-col items-end space-y-1">
              </div>
            )}
            
            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-md border border-gray-200 hover:bg-gray-50 transition-all duration-200 shadow-sm"
              aria-label="Deschide meniu"
            >
              <div className="w-5 h-5 flex flex-col justify-center items-center">
                <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full ${isMenuOpen ? 'rotate-45 translate-y-1' : '-translate-y-0.5'}`}></span>
                <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full my-0.5 ${isMenuOpen ? 'opacity-0' : 'opacity-100'}`}></span>
                <span className={`bg-gray-600 block transition-all duration-200 ease-out h-0.5 w-4 rounded-full ${isMenuOpen ? '-rotate-45 -translate-y-1' : 'translate-y-0.5'}`}></span>
              </div>
            </button>
          </div>
        </div>        {/* Mobile Navigation */}
        <div className={`lg:hidden transition-all duration-300 ease-in-out z-30 ${isMenuOpen ? 'max-h-screen opacity-100 pb-4' : 'max-h-0 opacity-0 overflow-hidden'}`}>
          <nav className="bg-white rounded-lg p-2 border border-gray-200 shadow-sm space-y-0.5 mt-1">
            {navigationItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  isActivePath(item.path)
                    ? 'bg-primary-50 text-primary-700 font-semibold border-l-4 border-primary-500'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-primary-600 border-l-4 border-transparent'
                }`}
              >
                <i className={`fas ${item.icon} mr-2.5 ${isActivePath(item.path) ? 'text-primary-500' : 'text-gray-400'}`}></i>
                <span>{item.label}</span>
              </Link>
            ))}
            
            {/* Mobile User Info - improved */}
            {user && (
              <div className="border-t border-gray-100 pt-2 mt-2">
                <div className="flex items-center bg-gray-50 rounded-md p-2 mx-1">
                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center shadow-sm">
                    <span className="text-white text-sm font-medium">
                      {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="ml-2.5">
                    <p className="text-xs text-gray-500 font-medium">Conectat ca:</p>
                    <p className="text-sm text-gray-700 font-medium">{user.name || user.email}</p>
                  </div>
                </div>
              </div>
            )}
          </nav>        </div>
      </div>
      
      {/* Password Change Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </header>
  );
}

export default Header;