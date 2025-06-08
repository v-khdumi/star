import React from 'react';
import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 text-xs rounded-t-lg">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
        {/* Main footer content - moderately spacious layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {/* About section */}
          <div className="mb-3">
            <div className="flex items-center space-x-1.5 mb-2">
              <div className="w-4 h-4 bg-primary-600 text-white rounded-md flex items-center justify-center">
                <i className="fas fa-star text-xs"></i>
              </div>
              <h3 className="font-semibold text-gray-900 text-sm">STAR CEMEC</h3>
            </div>
            <p className="text-gray-600 text-xs leading-relaxed">
              Repertoriul spectacolelor teatrale și muzicale din România
            </p>
          </div>
          
                    
          {/* Information links */}
          <div className="mb-3">
            <h4 className="font-semibold text-gray-900 mb-2 text-sm">Informații</h4>
            <ul className="grid grid-cols-1 gap-1.5">
              <li>
                <Link to="/contact" className="text-gray-600 hover:text-primary-600 transition-colors flex items-center text-xs rounded-md hover:bg-gray-50 p-1">
                  <i className="fas fa-envelope text-gray-400 w-4 mr-1.5"></i>
                  <span>Contact</span>
                </Link>
              </li>
              <li>
                <Link to="/despre" className="text-gray-600 hover:text-primary-600 transition-colors flex items-center text-xs rounded-md hover:bg-gray-50 p-1">
                  <i className="fas fa-info-circle text-gray-400 w-4 mr-1.5"></i>
                  <span>Despre noi</span>
                </Link>
              </li>
              <li>
                <Link to="/politica-confidentialitate" className="text-gray-600 hover:text-primary-600 transition-colors flex items-center text-xs rounded-md hover:bg-gray-50 p-1">
                  <i className="fas fa-shield-alt text-gray-400 w-4 mr-1.5"></i>
                  <span>Confidențialitate</span>
                </Link>
              </li>
            </ul>
          </div>
          
          {/* Contact information */}
          <div className="mb-3">
            <h4 className="font-semibold text-gray-900 mb-2 text-sm">Contact</h4>
            <div className="grid grid-cols-1 gap-1.5">
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-envelope-open text-gray-400 w-4 mr-1.5"></i>
                <span>contact@star-cemec.ro</span>
              </div>
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-phone text-gray-400 w-4 mr-1.5"></i>
                <span>+40 21 XXX XXXX</span>
              </div>
              <div className="text-gray-600 flex items-center text-xs">
                <i className="fas fa-map-marker-alt text-gray-400 w-4 mr-1.5"></i>
                <span>București, RO</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Bottom copyright section - compact */}
        <div className="border-t border-gray-100 mt-2 pt-2">
          <div className="flex flex-row justify-between items-center text-xxs">
            <p className="text-gray-500">
              &copy; {new Date().getFullYear()} Star CEMEC. Toate drepturile rezervate.
            </p>
            
            <div className="flex space-x-2">
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-50 p-1" aria-label="Facebook">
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