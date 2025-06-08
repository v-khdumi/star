import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Modern, responsive Page Header component
 * 
 * @param {Object} props
 * @param {string} props.title - Page title
 * @param {string} props.subtitle - Optional subtitle
 * @param {React.ReactNode} props.actions - Action buttons
 * @param {Array} props.breadcrumbs - Breadcrumbs array of {label, to} objects
 * @param {string} props.className - Additional classnames
 * @param {string} props.icon - Optional icon for the title
 */
const PageHeader = ({ 
  title, 
  subtitle, 
  actions, 
  breadcrumbs = [], 
  className = '',
  icon 
}) => {
  return (
    <div className={`bg-white mb-6 px-4 py-4 sm:px-6 sm:py-6 shadow-sm border-b border-secondary-100 ${className}`}>
      <div className="container mx-auto">
        {/* Breadcrumbs */}
        {breadcrumbs.length > 0 && (
          <nav className="text-sm mb-2">
            <ol className="flex flex-wrap items-center">
              <li>
                <Link to="/" className="text-primary-600 hover:text-primary-800">
                  <i className="fas fa-home"></i>
                  <span className="sr-only">Acasă</span>
                </Link>
              </li>
              
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={index}>
                  <li className="mx-2 text-secondary-400">
                    <i className="fas fa-chevron-right text-xs"></i>
                  </li>
                  <li>
                    {index === breadcrumbs.length - 1 ? (
                      <span className="text-secondary-700">{crumb.label}</span>
                    ) : (
                      <Link to={crumb.to} className="text-primary-600 hover:text-primary-800">
                        {crumb.label}
                      </Link>
                    )}
                  </li>
                </React.Fragment>
              ))}
            </ol>
          </nav>
        )}
        
        {/* Header content */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-secondary-800 flex items-center">
              {icon && <i className={`${icon} mr-2 text-primary-600`}></i>}
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-secondary-500">{subtitle}</p>}
          </div>
          
          {actions && (
            <div className="flex space-x-2 items-center">
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PageHeader;
