import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Modern, responsive Button component
 * 
 * @param {Object} props
 * @param {string} props.variant - Primary, secondary, outline, danger, success, warning
 * @param {string} props.size - sm, md, lg
 * @param {boolean} props.fullWidth - Whether button should take full width
 * @param {boolean} props.isLoading - Show loading indicator
 * @param {boolean} props.disabled - Disable button
 * @param {string} props.to - If provided, button becomes a Link
 * @param {string} props.type - Button type (button, submit, reset)
 * @param {string} props.className - Additional classnames
 * @param {function} props.onClick - Click handler
 * @param {React.ReactNode} props.children - Button content
 * @param {string} props.icon - Optional icon className (e.g., "fas fa-plus")
 * @param {string} props.iconPosition - left or right
 */
const Button = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  isLoading = false,
  disabled = false,
  to,
  type = 'button',
  className = '',
  onClick,
  children,
  icon,
  iconPosition = 'left'
}) => {
  // Base styles for all buttons
  const baseClasses = 'btn inline-flex items-center justify-center font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed';
  
  // Size styles
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm rounded-base',
    md: 'px-4 py-2 rounded-base',
    lg: 'px-6 py-3 text-lg rounded-lg',
  };
  
  // Variant styles
  const variantClasses = {
    primary: 'bg-primary-600 hover:bg-primary-700 text-white focus:ring-primary-500 shadow-button',
    secondary: 'bg-secondary-100 hover:bg-secondary-200 text-secondary-800 focus:ring-secondary-500 shadow-button',
    outline: 'border border-secondary-300 hover:bg-secondary-50 text-secondary-700 focus:ring-primary-500',
    success: 'bg-success-500 hover:bg-success-700 text-white focus:ring-success-500 shadow-button',
    danger: 'bg-danger-500 hover:bg-danger-700 text-white focus:ring-danger-500 shadow-button',
    warning: 'bg-warning-500 hover:bg-warning-700 text-white focus:ring-warning-500 shadow-button',
    text: 'text-primary-600 hover:bg-primary-50 hover:text-primary-700'
  };
  
  const classes = `${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`;

  // Content with icon and loading state
  const content = (
    <>
      {isLoading ? (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : icon && iconPosition === 'left' ? (
        <i className={`${icon} mr-2`}></i>
      ) : null}
      
      <span>{children}</span>
      
      {!isLoading && icon && iconPosition === 'right' && (
        <i className={`${icon} ml-2`}></i>
      )}
    </>
  );

  // Render as Link if 'to' is provided
  if (to) {
    return (
      <Link to={to} className={classes} onClick={onClick} disabled={disabled || isLoading}>
        {content}
      </Link>
    );
  }

  // Otherwise render as button
  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={disabled || isLoading}
    >
      {content}
    </button>
  );
};

export default Button;
