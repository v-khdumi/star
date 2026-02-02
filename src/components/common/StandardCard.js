import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardCard - Componenta card standard pentru consistenta across toate paginile
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Continutul cardului
 * @param {string} props.title - Titlul cardului (optional)
 * @param {string} props.subtitle - Subtitlul cardului (optional)
 * @param {React.ReactNode} props.headerActions - Actiuni pentru header (optional)
 * @param {React.ReactNode} props.footer - Footer pentru card (optional)
 * @param {string} props.className - Clase CSS suplimentare
 * @param {boolean} props.noPadding - Elimina padding-ul din body
 * @param {boolean} props.hoverable - Adaugă efecte de hover
 * @param {function} props.onClick - Handler pentru click pe card
 * @param {boolean} props.loading - Stare de loading
 * @param {boolean} props.compact - Mode compact (auto height, reduced padding)
 * @param {string} props.variant - Varianta de design: 'default' | 'detail' | 'hero'
 * @param {string} props.icon - Icon pentru header (FontAwesome class)
 * @param {string} props.iconColor - Culoarea iconului: 'blue' | 'purple' | 'green' | 'orange' | 'red' | 'indigo'
 */
const StandardCard = ({
  children,
  title,
  subtitle,
  headerActions,
  footer,
  className = '',
  noPadding = false,
  hoverable = false,
  onClick,
  loading = false,
  compact = false,
  variant = 'default',
  icon,
  iconColor = 'blue'
}) => {  // Detail variant uses modern styling from detail-pages.css
  const isDetail = variant === 'detail';
  
  const cardClasses = `
    ui-card ${isDetail ? 'detail-card' : 'bg-white rounded-xl shadow-md border border-gray-100'} overflow-hidden
    ${compact ? '' : ''}
    ${hoverable ? 'hover:shadow-lg hover:border-primary-200 hover:-translate-y-0.5 transition-all duration-300' : 'transition-shadow duration-200'}
    ${onClick ? 'cursor-pointer' : ''}
    ${className}
  `.trim();

  if (loading) {
    return (
      <div className={cardClasses} data-component="standard-card">
        <div className="animate-pulse">
          {(title || headerActions) && (
            <div className="ui-card-header px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100">
              <div className="flex justify-between items-center">
                <div>
                  <div className="h-5 sm:h-6 bg-gray-200 rounded w-32 sm:w-48 mb-2"></div>
                  {subtitle && <div className="h-3 sm:h-4 bg-gray-200 rounded w-24 sm:w-32"></div>}
                </div>
                {headerActions && <div className="h-6 sm:h-8 bg-gray-200 rounded w-16 sm:w-24"></div>}
              </div>
            </div>
          )}
          <div 
            className={noPadding ? '' : 'p-4 sm:p-6'}
            style={noPadding ? { padding: '0 !important' } : undefined}
          >
            <div className="space-y-4">
              <div className="h-4 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              <div className="h-4 bg-gray-200 rounded w-4/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cardClasses} onClick={onClick} data-component="standard-card" data-variant={variant}>      {/* Header */}
      {(title || headerActions) && (
        <div className={isDetail ? 'detail-card-header' : 'ui-card-header px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 bg-white'}>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              {isDetail && icon && (
                <div className={`detail-card-icon ${iconColor}`}>
                  <i className={icon}></i>
                </div>
              )}
              <div>
                {title && (
                  <h3 className={isDetail ? 'detail-card-title' : 'text-base sm:text-lg font-semibold text-gray-800'}>
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className="mt-1 text-xs sm:text-sm text-gray-500">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            {headerActions && (
              <div className="flex items-center space-x-2">
                {headerActions}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Body */}
      <div 
        className={
          noPadding 
            ? (compact ? '' : '')
            : (isDetail ? 'detail-card-body' : (compact ? 'p-3 sm:p-4' : 'p-4 sm:p-6'))
        }
        style={noPadding ? { padding: '0 !important' } : undefined}
      >
        {children}
      </div>

      {/* Footer */}
      {footer && (
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-100 bg-gray-50/50">
          {footer}
        </div>
      )}
    </div>
  );
};

StandardCard.propTypes = {
  children: PropTypes.node.isRequired,
  title: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  subtitle: PropTypes.string,
  headerActions: PropTypes.node,
  footer: PropTypes.node,
  className: PropTypes.string,
  noPadding: PropTypes.bool,
  hoverable: PropTypes.bool,
  onClick: PropTypes.func,
  loading: PropTypes.bool,
  compact: PropTypes.bool,
  variant: PropTypes.oneOf(['default', 'detail', 'hero']),
  icon: PropTypes.string,
  iconColor: PropTypes.oneOf(['blue', 'purple', 'green', 'orange', 'red', 'indigo'])
};

export default StandardCard;
