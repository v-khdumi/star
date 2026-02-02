import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardAlert - Componenta alert standard pentru mesaje
 * 
 * @param {Object} props
 * @param {string} props.type - success, error, warning, info
 * @param {string} props.title - Titlul alert-ului (optional)
 * @param {React.ReactNode} props.children - Continutul alert-ului
 * @param {string} props.message - Mesajul alert-ului (alternativa la children)
 * @param {boolean} props.dismissible - Daca poate fi inchis
 * @param {function} props.onDismiss - Handler pentru inchidere
 * @param {function} props.onClose - Handler pentru inchidere (alias pentru onDismiss)
 * @param {string} props.className - Clase CSS suplimentare
 * @param {boolean} props.border - Daca sa aiba border
 * @param {string} props.size - sm, md, lg
 */
const StandardAlert = ({
  type = 'info',
  title,
  children,
  message,
  dismissible = false,
  onDismiss,
  onClose,
  className = '',
  border = true,
  size = 'md'
}) => {  const typeConfig = {
    success: {
      bgColor: 'bg-gradient-to-r from-green-50 to-emerald-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-800',
      iconColor: 'text-green-500',
      icon: 'fas fa-check-circle'
    },
    error: {
      bgColor: 'bg-gradient-to-r from-red-50 to-rose-50',
      borderColor: 'border-red-200',
      textColor: 'text-red-800',
      iconColor: 'text-red-500',
      icon: 'fas fa-exclamation-circle'
    },
    warning: {
      bgColor: 'bg-gradient-to-r from-amber-50 to-yellow-50',
      borderColor: 'border-amber-200',
      textColor: 'text-amber-800',
      iconColor: 'text-amber-500',
      icon: 'fas fa-exclamation-triangle'
    },
    info: {
      bgColor: 'bg-gradient-to-r from-blue-50 to-sky-50',
      borderColor: 'border-blue-200',
      textColor: 'text-blue-800',
      iconColor: 'text-blue-500',
      icon: 'fas fa-info-circle'
    }
  };

  const sizeConfig = {
    sm: 'p-3 text-sm',
    md: 'p-4 text-sm',
    lg: 'p-6 text-base'
  };
  const config = typeConfig[type];
  const sizeClass = sizeConfig[size];
  
  // Handle both onDismiss and onClose
  const handleClose = onDismiss || onClose;
  
  // Use message if provided, otherwise use children
  const content = message || children;

  return (
    <div
      className={`
        ui-alert-${type} ${config.bgColor} ${config.textColor} rounded-lg
        ${border ? `border ${config.borderColor}` : ''}
        ${sizeClass}
        ${className}
      `}
      role="alert"
      data-alert-type={type}
    >
      <div className="flex">
        <div className="flex-shrink-0">
          <i className={`${config.icon} ${config.iconColor}`}></i>
        </div>
        
        <div className="ml-3 flex-1">
          {title && (
            <h3 className="font-medium mb-1">
              {title}
            </h3>
          )}
          <div className={title ? 'text-sm' : ''}>
            {content}
          </div>
        </div>

        {(dismissible || handleClose) && (
          <div className="ml-auto pl-3">
            <div className="-mx-1.5 -my-1.5">
              <button
                type="button"
                onClick={handleClose}
                className={`
                  inline-flex rounded-md p-1.5 ${config.textColor}
                  hover:bg-opacity-20 hover:bg-gray-500
                  focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-600
                `}
              >
                <span className="sr-only">Închide</span>
                <i className="fas fa-times w-5 h-5"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

StandardAlert.propTypes = {
  type: PropTypes.oneOf(['success', 'error', 'warning', 'info']),
  title: PropTypes.string,
  children: PropTypes.node,
  message: PropTypes.string,
  dismissible: PropTypes.bool,
  onDismiss: PropTypes.func,
  onClose: PropTypes.func,
  className: PropTypes.string,
  border: PropTypes.bool,
  size: PropTypes.oneOf(['sm', 'md', 'lg'])
};

export default StandardAlert;
