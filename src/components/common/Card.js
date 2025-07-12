import React from 'react';

/**
 * Modern, responsive Card component
 * 
 * @param {Object} props
 * @param {string} props.title - Card title
 * @param {React.ReactNode} props.children - Card content
 * @param {React.ReactNode} props.footer - Card footer
 * @param {React.ReactNode} props.actions - Card action buttons (top right)
 * @param {string} props.className - Additional classnames for the card
 * @param {string} props.headerClassName - Additional classnames for the header
 * @param {string} props.bodyClassName - Additional classnames for the body
 * @param {string} props.footerClassName - Additional classnames for the footer
 * @param {boolean} props.noPadding - Remove padding from the card body
 * @param {boolean} props.shadow - Add shadow to the card
 * @param {boolean} props.border - Add border to the card
 * @param {string} props.onClick - Click handler for the entire card
 */
const Card = ({
  title,
  children,
  footer,
  actions,
  className = '',
  headerClassName = '',
  bodyClassName = '',
  footerClassName = '',
  noPadding = false,
  shadow = true,
  border = false,
  onClick
}) => {
  // Base card styles
  const cardClasses = `
    bg-white rounded-lg overflow-hidden
    ${shadow ? 'shadow-md hover:shadow-lg transition-all duration-300' : ''}
    ${border ? 'border border-secondary-200' : ''}
    ${onClick ? 'cursor-pointer transform hover:-translate-y-1 transition-transform duration-300' : ''}
    ${className}
  `;

  return (
    <div className={cardClasses} onClick={onClick}>
      {/* Card Header */}
      {(title || actions) && (
        <div className={`flex flex-wrap justify-between items-center px-4 sm:px-6 py-3 sm:py-4 border-b border-secondary-100 ${headerClassName}`}>
          {title && (
            <h3 className="font-semibold text-lg text-secondary-800 mb-2 sm:mb-0">
              {title}
            </h3>
          )}
          
          {actions && (
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              {actions}
            </div>
          )}
        </div>
      )}
      
      {/* Card Body */}
      <div className={`${noPadding ? '' : 'p-4 sm:p-6'} ${bodyClassName}`}>
        {children}
      </div>
      
      {/* Card Footer */}
      {footer && (
        <div className={`px-4 sm:px-6 py-3 sm:py-4 border-t border-secondary-100 ${footerClassName}`}>
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
