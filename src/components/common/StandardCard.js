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
  loading = false
}) => {  const cardClasses = `
    bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-full flex flex-col
    ${hoverable ? 'hover:shadow-md transition-all duration-200 hover:border-primary-200' : ''}
    ${onClick ? 'cursor-pointer' : ''}
    ${className}
  `;

  if (loading) {
    return (
      <div className={cardClasses}>
        <div className="animate-pulse">          {(title || headerActions) && (
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100">
              <div className="flex justify-between items-center">
                <div>
                  <div className="h-5 sm:h-6 bg-gray-200 rounded w-32 sm:w-48 mb-2"></div>
                  {subtitle && <div className="h-3 sm:h-4 bg-gray-200 rounded w-24 sm:w-32"></div>}
                </div>
                {headerActions && <div className="h-6 sm:h-8 bg-gray-200 rounded w-16 sm:w-24"></div>}
              </div>
            </div>
          )}
          <div className={`${noPadding ? '' : 'p-4 sm:p-6'}`}>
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
    <div className={cardClasses} onClick={onClick}>      {/* Header */}
      {(title || headerActions) && (
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex justify-between items-center">
            <div>
              {title && (
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="mt-1 text-xs sm:text-sm text-gray-500">
                  {subtitle}
                </p>
              )}
            </div>
            {headerActions && (
              <div className="flex items-center space-x-2">
                {headerActions}
              </div>
            )}
          </div>
        </div>
      )}      {/* Body */}
      <div className={`flex-1 ${noPadding ? '' : 'p-4 sm:p-6'}`}>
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
  loading: PropTypes.bool
};

export default StandardCard;
