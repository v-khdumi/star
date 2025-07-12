import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';

function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 text-xs rounded-t-lg">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
        {/* Main footer content - moderately spacious layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">          {/* About section */}
          <div className="mb-3">
            <div className="flex items-center space-x-2 mb-3">
              <Logo size="small" />
            </div>            <h3 className="font-semibold text-gray-900 text-sm mb-2">Repertoriul Digital</h3>
            <div className="text-gray-600 text-xs leading-relaxed mb-2 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <a 
                  href="https://biblioteca-digitala.ro/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                >
                  <i className="fas fa-external-link-alt mr-1"></i>
                  Biblioteca Digitală
                </a>
                <span className="text-gray-400">•</span>
                <a 
                  href="https://www.afcn.ro/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                >
                  <i className="fas fa-external-link-alt mr-1"></i>
                  AFCN
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a 
                  href="https://cimec.ro/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                >
                  <i className="fas fa-external-link-alt mr-1"></i>
                  CIMEC
                </a>
                <span className="text-gray-400">•</span>
                <a 
                  href="https://www.facebook.com/DirectiaPatrimoniuDigitalCIMEC/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline transition-colors"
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
          <div className="mb-3">
            <h4 className="font-semibold text-gray-900 mb-2 text-sm">Contact</h4>            <div className="grid grid-cols-1 gap-1.5">
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-envelope-open text-gray-400 w-4 mr-1.5"></i>
                <span>cimec@cimec.ro</span>
              </div>
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-phone text-gray-400 w-4 mr-1.5"></i>
                <span>+(40 21) 317 90 72</span>
                <span>+(40 21) 317 90 63</span>
              </div>
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-map-marker-alt text-gray-400 w-4 mr-1.5"></i>
                <span>București, România</span>
              </div>
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-globe text-gray-400 w-4 mr-1.5"></i>
                <span>patrimoniu.ro</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Bottom copyright section - compact */}
        <div className="border-t border-gray-100 mt-2 pt-2">
          <div className="flex flex-row justify-between items-center text-xxs">            <p className="text-gray-500">
              &copy; {new Date().getFullYear()} Institutul Național al Patrimoniului. Toate drepturile rezervate.
            </p>
              <div className="flex space-x-2">
              <a href="https://www.facebook.com/DirectiaPatrimoniuDigitalCIMEC/" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-1" aria-label="Facebook - Direcția Patrimoniu Digital CIMEC">
                <i className="fab fa-facebook-f text-xs"></i>
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-1" aria-label="Twitter">
                <i className="fab fa-twitter text-xs"></i>
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-1" aria-label="Instagram">
                <i className="fab fa-instagram text-xs"></i>
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-1" aria-label="YouTube">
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