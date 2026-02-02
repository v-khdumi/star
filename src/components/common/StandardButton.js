import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardButton - Componenta buton standard pentru consistenta across toate paginile
 * 
 * @param {Object} props
 * @param {string} props.variant - primary, secondary, outline, danger, success, warning, ghost
 * @param {string} props.size - xs, sm, md, lg, xl
 * @param {boolean} props.fullWidth - Daca butonul ocupa toata latimea
 * @param {boolean} props.loading - Stare de loading
 * @param {boolean} props.disabled - Daca butonul este disabled
 * @param {string} props.icon - Clasa icon-ului (optional)
 * @param {string} props.iconPosition - left sau right
 * @param {string} props.type - Tipul butonului (button, submit, reset)
 * @param {function} props.onClick - Handler pentru click
 * @param {string} props.className - Clase CSS suplimentare
 * @param {React.ReactNode} props.children - Continutul butonului
 */
const StandardButton = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  icon = '',
  iconPosition = 'left',
  type = 'button',
  onClick,
  className = '',
  children,
  ...props
}) => {  // Base classes pentru toate butoanele - Modern design
  const baseClasses = `
    inline-flex items-center justify-center font-medium transition-all duration-200
    focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed
    border rounded-lg active:scale-[0.98]
  `;
  // Size classes - updated to match design system standards
  const sizeClasses = {
    xs: 'px-2.5 py-1.5 text-xs leading-4 min-h-[28px]',
    sm: 'px-3 py-1.5 text-sm leading-5 min-h-[32px]',
    md: 'px-4 py-2 text-sm leading-5 min-h-[36px]',
    lg: 'px-6 py-2.5 text-base leading-6 min-h-[42px]',
    xl: 'px-8 py-3 text-lg leading-7 min-h-[48px]'
  };

  // Variant classes - Modern gradient style
  const variantClasses = {
    primary: `
      bg-gradient-to-r from-primary-600 to-primary-700 border-primary-600 text-white
      hover:from-primary-700 hover:to-primary-800 hover:border-primary-700
      focus:ring-primary-500 shadow-sm hover:shadow-md
    `,
    secondary: `
      bg-gray-100 border-gray-200 text-gray-700
      hover:bg-gray-200 hover:border-gray-300
      focus:ring-gray-400 shadow-sm
    `,
    outline: `
      bg-white border-gray-200 text-gray-700
      hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600
      focus:ring-primary-500 shadow-sm
    `,
    danger: `
      bg-gradient-to-r from-red-500 to-red-600 border-red-500 text-white
      hover:from-red-600 hover:to-red-700 hover:border-red-600
      focus:ring-red-500 shadow-sm hover:shadow-md
    `,
    success: `
      bg-gradient-to-r from-green-500 to-green-600 border-green-500 text-white
      hover:from-green-600 hover:to-green-700 hover:border-green-600
      focus:ring-green-500 shadow-sm hover:shadow-md
    `,
    warning: `
      bg-gradient-to-r from-amber-500 to-amber-600 border-amber-500 text-white
      hover:from-amber-600 hover:to-amber-700 hover:border-amber-600
      focus:ring-amber-500 shadow-sm hover:shadow-md
    `,
    ghost: `
      bg-transparent border-transparent text-gray-600
      hover:bg-gray-100 hover:text-gray-900
      focus:ring-gray-400
    `
  };

  const classes = `
    ui-btn-${variant} ${baseClasses}
    ${sizeClasses[size]}
    ${variantClasses[variant]}
    ${fullWidth ? 'w-full' : ''}
    ${className}
  `;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={classes}
      data-variant={variant}
      {...props}
    >
      {loading ? (
        <>
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
          Se procesează...
        </>
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <i className={`${icon} ${children ? 'mr-2' : ''}`}></i>
          )}
          {children}
          {icon && iconPosition === 'right' && (
            <i className={`${icon} ${children ? 'ml-2' : ''}`}></i>
          )}
        </>
      )}
    </button>
  );
};

StandardButton.propTypes = {
  variant: PropTypes.oneOf(['primary', 'secondary', 'outline', 'danger', 'success', 'warning', 'ghost']),
  size: PropTypes.oneOf(['xs', 'sm', 'md', 'lg', 'xl']),
  fullWidth: PropTypes.bool,
  loading: PropTypes.bool,
  disabled: PropTypes.bool,
  icon: PropTypes.string,
  iconPosition: PropTypes.oneOf(['left', 'right']),
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  onClick: PropTypes.func,
  className: PropTypes.string,
  children: PropTypes.node
};

export default StandardButton;
