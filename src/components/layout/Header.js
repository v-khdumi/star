import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAIEnabled } from '../../hooks/useAIEnabled';
import Logo from '../common/Logo';

function Header() {
  const { user, logout, isAdmin, isModerator } = useAuth();
  const { aiEnabled } = useAIEnabled();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActivePath = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };  const navigationItems = [
    { path: '/', label: 'Acasă', icon: 'fa-home' },
    { path: '/spectacole', label: 'Spectacole', icon: 'fa-theater-masks' },
    { path: '/lucrari', label: 'Lucrări', icon: 'fa-book-open' },
    { path: '/persoane', label: 'Persoane', icon: 'fa-users' },
    { path: '/institutii', label: 'Instituții', icon: 'fa-building' },
    { path: '/blog', label: 'Blog', icon: 'fa-blog' },
    // Only include AI link if AI is enabled
    ...(aiEnabled ? [{ path: '/ai-chat', label: 'AI', icon: 'fa-comments' }] : []),
    { path: '/contact', label: 'Contact', icon: 'fa-envelope' }
  ];

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">      {/* Top colored bar */}
      <div className="h-4" style={{ background: '#2C5282' }}>
      </div>
      
      {/* Main header */}      
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6">
        <div className="flex justify-between items-center py-2.5">          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 sm:space-x-3 group">
            <Logo size="small" className="transition-transform duration-200 group-hover:scale-105" />
            <div className="hidden sm:block">
              <h1 className="text-base sm:text-lg font-bold text-gray-800 leading-tight group-hover:text-primary-600 transition-colors duration-200">
                Repertoriul Digital
              </h1>
              <p className="text-xs text-gray-500 leading-none">
                Spectacole teatrale și muzicale
              </p>
            </div>
          </Link>
          
          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navigationItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-3 py-2 text-xs font-medium transition-all duration-200 rounded-md ${
                  isActivePath(item.path)
                    ? 'text-primary-700 bg-primary-50 font-semibold shadow-sm border border-primary-100'
                    : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50'
                }`}
              >
                <i className={`fas ${item.icon} mr-1.5 ${isActivePath(item.path) ? 'text-primary-500' : 'text-gray-400'}`}></i>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
          
          {/* User Menu & Mobile Menu Button */}
          <div className="flex items-center space-x-3">
            {/* User Section */}
            {user ? (
              <div className="flex items-center space-x-2">                
                <div className="hidden md:flex items-center space-x-2 bg-gradient-to-r from-gray-50 to-white rounded-full px-3 py-1.5 border border-gray-200 shadow-sm">
                  <div className="w-5 h-5 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs">
                      {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-gray-700">
                    {user.name || user.email}
                  </span>
                </div>                <div className="flex items-center space-x-1.5">
                  {/* DEBUG: Log user role */}
                  {console.log('🔍 Header Debug - User object:', user)}
                  {console.log('🔍 Header Debug - User role:', user.role)}
                  {console.log('🔍 Header Debug - isAdmin() result:', isAdmin())}                  {isAdmin() && (
                    <Link 
                      to="/admin" 
                      className="flex items-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 shadow-sm"
                    >
                      <span className="bg-purple-100 text-purple-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                        <i className="fas fa-crown text-xs"></i>
                      </span>
                      Admin
                    </Link>
                  )}
                  {isModerator() && (
                    <Link 
                      to="/moderator" 
                      className="flex items-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 shadow-sm"
                    >
                      <span className="bg-blue-100 text-blue-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                        <i className="fas fa-user-cog text-xs"></i>
                      </span>
                      Moderator
                    </Link>
                  )}
                  <button 
                    onClick={handleLogout}
                    className="flex items-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 shadow-sm"
                  >
                    <span className="bg-red-100 text-red-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                      <i className="fas fa-sign-out-alt text-xs"></i>
                    </span>
                    Deconectare
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link 
                  to="/login" 
                  className="flex items-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 shadow-sm"
                >
                  <span className="bg-primary-100 text-primary-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                    <i className="fas fa-sign-in-alt text-xs"></i>
                  </span>
                  Conectare
                </Link>
                <Link 
                  to="/register" 
                  className="flex items-center bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 shadow-sm"
                >
                  <span className="bg-green-100 text-green-600 p-0.5 rounded mr-1.5 flex items-center justify-center">
                    <i className="fas fa-user-plus text-xs"></i>
                  </span>
                  Înregistrare
                </Link>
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
        </div>

        {/* Mobile Navigation */}
        <div className={`lg:hidden transition-all duration-300 ease-in-out ${isMenuOpen ? 'max-h-screen opacity-100 pb-4' : 'max-h-0 opacity-0 overflow-hidden'}`}>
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
          </nav>
        </div>
      </div>
    </header>
  );
}

export default Header;