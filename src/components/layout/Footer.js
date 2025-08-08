import React from 'react';
import Logo from '../common/Logo';

function Footer() {
  return (    <footer className="bg-white border-t border-gray-200 text-xs rounded-t-lg">
      <div className="max-w-none mx-auto py-3 px-3 sm:py-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        {/* Main footer content - mobile optimized layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
          {/* About section */}
          <div className="mb-2 sm:mb-3">
            <div className="flex items-center space-x-2 mb-2 sm:mb-3">
              <Logo size="small" />
            </div>
            <h3 className="font-semibold text-gray-900 text-sm mb-1.5 sm:mb-2">Repertoriul Digital</h3>
            <div className="text-gray-600 text-xs leading-relaxed mb-1.5 sm:mb-2 space-y-1">
              {/* Mobile: Stack links vertically, Desktop: Keep horizontal */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 space-y-1 sm:space-y-0">
                <a 
                  href="https://biblioteca-digitala.ro/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors inline-block"
                >
                  <i className="fas fa-external-link-alt mr-1"></i>
                  Biblioteca Digitală
                </a>
                <span className="text-gray-400 hidden sm:inline">•</span>
                <a 
                  href="https://www.afcn.ro/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors inline-block"
                >
                  <i className="fas fa-external-link-alt mr-1"></i>
                  AFCN
                </a>
              </div>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 space-y-1 sm:space-y-0">
                <a 
                  href="https://cimec.ro/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors inline-block"
                >
                  <i className="fas fa-external-link-alt mr-1"></i>
                  CIMEC
                </a>
                <span className="text-gray-400 hidden sm:inline">•</span>
                <a 
                  href="https://www.facebook.com/DirectiaPatrimoniuDigitalCIMEC/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors inline-block"
                >
                  <i className="fab fa-facebook mr-1"></i>
                  Facebook
                </a>
              </div>
            </div>
            <p className="text-gray-500 text-xs leading-relaxed">
              Institutul Național al Patrimoniului<br />
              Ministerul Culturii
            </p>
          </div>

          {/* Contact information */}
          <div className="mb-2 sm:mb-3">
            <h4 className="font-semibold text-gray-900 mb-1.5 sm:mb-2 text-sm">Contact</h4>
            <div className="grid grid-cols-1 gap-1 sm:gap-1.5">
              <div className="text-gray-600 flex items-start text-xs">
                <i className="fas fa-envelope-open text-gray-400 w-4 mr-1.5 mt-0.5 flex-shrink-0"></i>
                <span className="break-all">cimec@cimec.ro</span>
              </div>
              <div className="text-gray-600 flex items-start text-xs">
                <i className="fas fa-phone text-gray-400 w-4 mr-1.5 mt-0.5 flex-shrink-0"></i>
                <div className="flex flex-col space-y-0.5">
                  <span>+(40 21) 317 90 72</span>
                  <span>+(40 21) 317 90 63</span>
                </div>
              </div>
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-map-marker-alt text-gray-400 w-4 mr-1.5 flex-shrink-0"></i>
                <span>București, România</span>
              </div>
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-globe text-gray-400 w-4 mr-1.5 flex-shrink-0"></i>
                <span>patrimoniu.ro</span>
              </div>
            </div>
          </div>
        </div>        
        {/* Bottom copyright section - mobile optimized */}
        <div className="border-t border-gray-100 mt-2 pt-2">
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0 text-xxs">
            <p className="text-gray-500 text-center sm:text-left text-xs">
              &copy; {new Date().getFullYear()} Institutul Național al Patrimoniului. Toate drepturile rezervate.
            </p>
            <div className="flex space-x-3 sm:space-x-2">
              <a href="https://www.facebook.com/DirectiaPatrimoniuDigitalCIMEC/" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-2 sm:p-1" aria-label="Facebook - Direcția Patrimoniu Digital CIMEC">
                <i className="fab fa-facebook-f text-sm sm:text-xs"></i>
              </a>              <a href="https://x.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-2 sm:p-1" aria-label="X (Twitter)">
                <div className="w-4 h-4 sm:w-3 sm:h-3 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-full h-full fill-current hover:scale-105 transition-transform duration-200">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </div>
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-2 sm:p-1" aria-label="Instagram">
                <i className="fab fa-instagram text-sm sm:text-xs"></i>
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-2 sm:p-1" aria-label="YouTube">
                <i className="fab fa-youtube text-sm sm:text-xs"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;