import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardPageLayout - Master layout component for absolute consistency across all pages
 * Ensures identical structure, spacing, typography, and behavior on every page
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Main page content
 * @param {string} props.title - Page title (required)
 * @param {string} props.subtitle - Page subtitle (optional)
 * @param {React.ReactNode} props.headerActions - Actions for page header (optional)
 * @param {Array} props.breadcrumbs - Breadcrumb navigation
 * @param {string} props.icon - Icon for page title
 * @param {boolean} props.fullWidth - Whether to use full width layout
 * @param {string} props.className - Additional CSS classes
 */
const StandardPageLayout = ({
  children,
  title,
  subtitle,
  headerActions,
  breadcrumbs = [],
  icon,
  fullWidth = false,
  className = '',
  backgroundColor = 'bg-white'
}) => {
  return (
    <div className={`page-wrapper ${className}`}>      {/* Page Header - Modern design with proper spacing from margins */}
      {title && (
        <div className={`relative overflow-hidden ${backgroundColor === 'bg-white' ? 'bg-gradient-to-br from-gray-50 via-white to-sky-50' : backgroundColor}`}>
          {/* Subtle background pattern */}          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100 rounded-full -translate-y-32 translate-x-32 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-sky-100 rounded-full translate-y-32 -translate-x-32 blur-3xl"></div>
          </div>
          
          <div className={`relative z-10 max-w-none mx-auto px-2 sm:px-3 lg:px-4 xl:px-8 2xl:px-12 ${fullWidth ? 'max-w-none px-6' : ''}`}>
            <div className="page-header-content py-8 sm:py-12">              {/* Breadcrumbs - Modern styling with better spacing */}
              {breadcrumbs.length > 0 && (
                <nav className="mb-4 sm:mb-6 flex justify-center sm:justify-start" aria-label="Breadcrumb">
                  <ol className="flex items-center space-x-2 sm:space-x-3 text-xs sm:text-sm bg-white/70 backdrop-blur-sm px-3 sm:px-4 py-2 rounded-full border border-white/50 shadow-sm">
                    {breadcrumbs.map((crumb, index) => (
                      <React.Fragment key={index}>
                        {index > 0 && (
                          <li className="text-gray-300">
                            <i className="fas fa-chevron-right text-xs"></i>
                          </li>
                        )}
                        <li>
                          {index === breadcrumbs.length - 1 ? (
                            <span className="text-gray-700 font-medium">
                              {crumb.label}
                            </span>
                          ) : (
                            <a 
                              href={crumb.to} 
                              className="text-primary-600 hover:text-primary-700 transition-colors duration-200 font-medium"
                            >
                              {crumb.label}
                            </a>
                          )}
                        </li>
                      </React.Fragment>
                    ))}
                  </ol>
                </nav>
              )}
                {/* Page Title and Subtitle - Modern centered layout */}
              <div className="text-center mb-6 sm:mb-8">
                <div className="space-y-3 sm:space-y-4">
                  <h1 className="heading-lg flex items-center justify-center text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 tracking-tight">
                    {icon && (
                      <i className={`${icon} mr-2 sm:mr-4 text-primary-600 flex-shrink-0`}></i>
                    )}
                    <span>{title}</span>
                  </h1>                  {subtitle && (
                    <p className="text-body text-sm sm:text-base md:text-lg text-gray-600 max-w-none mx-auto leading-relaxed px-4">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
                {/* Header Actions - Modern centered layout with glass effect */}
              {headerActions && (
                <div className="flex justify-center mt-6 sm:mt-8">
                  <div className="flex items-center space-x-2 sm:space-x-4 bg-white/80 backdrop-blur-sm border border-white/60 rounded-2xl px-4 sm:px-6 py-3 sm:py-4 shadow-lg hover:shadow-xl transition-all duration-300">
                    {headerActions}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>      )}        {/* Main Content Area - Modern spacing and constraints with bottom padding */}
      <main className="page-content pb-8 sm:pb-12 lg:pb-16">
        <div className={`max-w-none mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 ${fullWidth ? 'max-w-none px-4 sm:px-6' : ''}`}>
          {children}
        </div>
      </main>
    </div>
  );
};

StandardPageLayout.propTypes = {
  children: PropTypes.node.isRequired,
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  headerActions: PropTypes.node,  breadcrumbs: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      to: PropTypes.string
    })
  ),
  icon: PropTypes.string,
  fullWidth: PropTypes.bool,
  className: PropTypes.string,
  backgroundColor: PropTypes.string
};

export default StandardPageLayout;
