import React from 'react';

function Footer() {
  return (
    <footer className="app-footer bg-gray-50 border-t border-gray-200" data-component="app-footer">
      {/* Single compact row */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
          
          {/* Left: Copyright & Institution */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="font-medium text-gray-700">Repertoriul Digital</span>
            <span className="hidden sm:inline text-gray-300">|</span>
            <span>&copy; {new Date().getFullYear()} Institutul Național al Patrimoniului</span>
          </div>
          
          {/* Center: Quick Links */}
          <div className="flex items-center gap-3 text-xs">
            <a 
              href="https://biblioteca-digitala.ro/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-gray-500 hover:text-blue-600 transition-colors"
            >
              Biblioteca Digitală
            </a>
            <span className="text-gray-300">•</span>
            <a 
              href="https://cimec.ro/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-gray-500 hover:text-blue-600 transition-colors"
            >
              CIMEC
            </a>
            <span className="text-gray-300">•</span>
            <a 
              href="https://www.afcn.ro/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-gray-500 hover:text-blue-600 transition-colors"
            >
              AFCN
            </a>
          </div>
          
          {/* Right: Social Icons & Contact */}
          <div className="flex items-center gap-3">
            {/* Contact compact */}
            <a 
              href="mailto:cimec@cimec.ro" 
              className="text-xs text-gray-500 hover:text-blue-600 transition-colors hidden md:flex items-center gap-1"
            >
              <i className="fas fa-envelope text-[10px]"></i>
              <span>cimec@cimec.ro</span>
            </a>
            
            {/* Social Icons */}
            <div className="flex items-center gap-1">
              <a 
                href="https://www.facebook.com/DirectiaPatrimoniuDigitalCIMEC/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all" 
                aria-label="Facebook"
              >
                <i className="fab fa-facebook-f text-xs"></i>
              </a>
              <a 
                href="https://x.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all" 
                aria-label="X (Twitter)"
              >
                <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              <a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-pink-600 hover:bg-pink-50 transition-all" 
                aria-label="Instagram"
              >
                <i className="fab fa-instagram text-xs"></i>
              </a>
              <a 
                href="https://youtube.com" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all" 
                aria-label="YouTube"
              >
                <i className="fab fa-youtube text-xs"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;