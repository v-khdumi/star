import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardPageLayout - Layout wrapper pentru consistenta across toate paginile
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Continutul principal al paginii
 * @param {string} props.title - Titlul paginii
 * @param {string} props.subtitle - Subtitlul paginii (optional)
 * @param {React.ReactNode} props.headerActions - Actiuni pentru header (optional)
 * @param {Array} props.breadcrumbs - Breadcrumbs pentru navigare
 * @param {string} props.icon - Icona pentru titlu (optional)
 * @param {boolean} props.fullWidth - Daca layout-ul trebuie sa fie full width
 * @param {string} props.backgroundColor - Culoarea de fundal
 * @param {boolean} props.withPadding - Daca sa adauge padding standard
 * @param {string} props.className - Clase CSS suplimentare
 */
const PageLayout = ({
  children,
  title,
  subtitle,
  headerActions,
  breadcrumbs = [],
  icon,
  fullWidth = false,
  backgroundColor = 'bg-[#f7f8fa]',
  withPadding = true,
  className = ''
}) => {
  return (
    <div className={`min-h-screen ${backgroundColor} ${className}`}>
      {/* Page Header */}
      {(title || breadcrumbs.length > 0) && (
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className={`${fullWidth ? 'w-full px-6' : 'max-w-none mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16'}`}>
            <div className="py-6 md:py-8">
              {/* Breadcrumbs */}
              {breadcrumbs.length > 0 && (
                <nav className="flex mb-4" aria-label="Breadcrumb">
                  <ol className="inline-flex items-center space-x-1 md:space-x-3">
                    <li className="inline-flex items-center">
                      <a 
                        href="/" 
                        className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors"
                      >
                        <i className="fas fa-home w-4 h-4 mr-2"></i>
                        Acasă
                      </a>
                    </li>
                    {breadcrumbs.map((crumb, index) => (
                      <li key={index}>
                        <div className="flex items-center">
                          <i className="fas fa-chevron-right text-gray-400 w-6 h-6"></i>
                          {index === breadcrumbs.length - 1 ? (
                            <span className="ml-1 text-sm font-medium text-gray-500 md:ml-2">
                              {crumb.label}
                            </span>
                          ) : (
                            <a 
                              href={crumb.to} 
                              className="ml-1 text-sm font-medium text-gray-700 hover:text-primary-600 md:ml-2 transition-colors"
                            >
                              {crumb.label}
                            </a>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}

              {/* Page Title and Actions */}
              <div className="md:flex md:items-center md:justify-between">
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate flex items-center">
                    {icon && <i className={`${icon} mr-3 text-primary-600`}></i>}
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="mt-1 text-sm text-gray-500">
                      {subtitle}
                    </p>
                  )}
                </div>
                {headerActions && (
                  <div className="mt-4 flex md:mt-0 md:ml-4">
                    {headerActions}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}      {/* Main Content */}
      <main className={withPadding ? 'py-6 md:py-8 pb-16 md:pb-20' : ''}>
        <div className={`${fullWidth ? 'w-full px-6' : 'max-w-none mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16'}`}>
          {children}
        </div>
      </main>
    </div>
  );
};

PageLayout.propTypes = {
  children: PropTypes.node.isRequired,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  headerActions: PropTypes.node,
  breadcrumbs: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      to: PropTypes.string
    })
  ),
  icon: PropTypes.string,
  fullWidth: PropTypes.bool,
  backgroundColor: PropTypes.string,
  withPadding: PropTypes.bool,
  className: PropTypes.string
};

export default PageLayout;
