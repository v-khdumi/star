import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardPageLayout - Master layout component for absolute consistency across all pages
 * Ensures identical structure, spacing, typography, and behavior on every page
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Main page content
 * @param {string} props.title - Page title (required for accessibility, can be hidden)
 * @param {string} props.subtitle - Page subtitle (optional)
 * @param {React.ReactNode} props.headerActions - Actions for page header (optional)
 * @param {Array} props.breadcrumbs - Breadcrumb navigation
 * @param {string} props.icon - Icon for page title
 * @param {boolean} props.fullWidth - Whether to use full width layout
 * @param {boolean} props.hideTitle - Whether to hide the title visually (still accessible)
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
  hideTitle = false,
  className = '',
  backgroundColor = 'bg-white'
}) => {
  return (
    <div className={`page-wrapper ${className}`}>      {/* Page Header - Modern design with proper spacing from margins */}
      {(breadcrumbs.length > 0 || (title && !hideTitle)) && (
        <div className={`relative overflow-hidden ${backgroundColor === 'bg-white' ? 'bg-gradient-to-br from-gray-50 via-white to-sky-50' : backgroundColor}`}>
          {/* Subtle background pattern */}          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100 rounded-full -translate-y-32 translate-x-32 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-sky-100 rounded-full translate-y-32 -translate-x-32 blur-3xl"></div>
          </div>
          <div className={`relative z-10 ${fullWidth ? 'max-w-none px-4 sm:px-6 xl:px-12 2xl:px-16' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}`}>            <div className="page-header-content py-2 sm:py-3">              {/* Breadcrumbs - Always show if provided */}              {breadcrumbs.length > 0 && (
                <nav className="mb-1 sm:mb-2 overflow-x-auto inline-block" aria-label="Breadcrumb">
                  <ol className="flex items-center space-x-2 text-xs bg-white/70 backdrop-blur-sm px-3 py-1.5 rounded-full border border-white/50 shadow-sm whitespace-nowrap">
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
                </nav>              )}
                {/* Page Title and Subtitle - Only show if not hidden */}
              {title && !hideTitle && (
              <div className="mb-2 sm:mb-3">
                <div className="space-y-0.5 sm:space-y-1">
                  <h1 className="heading-lg flex items-center text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
                    {icon && (
                      <i className={`${icon} mr-2 sm:mr-3 text-primary-600 flex-shrink-0 text-lg sm:text-xl md:text-2xl`}></i>
                    )}
                    <span>{title}</span>
                  </h1>                  {subtitle && (
                    <p className="text-body text-xs sm:text-sm md:text-base text-gray-600 leading-relaxed">
                      {subtitle}
                    </p>
                  )}
                </div>              </div>
              )}              {/* Header Actions - Simple layout */}
              {headerActions && (
                <div className="mt-2 sm:mt-3 flex justify-center">
                  <div className="flex gap-2">
                    {headerActions}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>      )}      {/* Main Content Area - Modern spacing and constraints with bottom padding */}
      <main className="page-content pb-12 sm:pb-16 lg:pb-20">
        <div className={fullWidth ? 'max-w-none px-4 sm:px-6 xl:px-12 2xl:px-16' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}>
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
  hideTitle: PropTypes.bool,
  className: PropTypes.string,
  backgroundColor: PropTypes.string
};

export default StandardPageLayout;
