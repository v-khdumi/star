import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardModal - Componenta modal standard
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Daca modal-ul este deschis
 * @param {function} props.onClose - Handler pentru inchidere
 * @param {string} props.title - Titlul modal-ului
 * @param {React.ReactNode} props.children - Continutul modal-ului
 * @param {React.ReactNode} props.footer - Footer-ul modal-ului
 * @param {string} props.size - sm, md, lg, xl, full
 * @param {boolean} props.closeOnOverlayClick - Daca se inchide la click pe overlay
 * @param {boolean} props.showCloseButton - Daca sa afiseze butonul de inchidere
 * @param {string} props.className - Clase CSS suplimentare
 */
const StandardModal = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeOnOverlayClick = true,
  showCloseButton = true,
  className = ''
}) => {
  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-none'
  };

  const handleOverlayClick = (e) => {
    if (closeOnOverlayClick && e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  React.useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, handleKeyDown]);
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto"
          onClick={handleOverlayClick}
        >
          {/* Overlay */}
          <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"></div>

          {/* Modal Container */}
          <div className="flex min-h-full items-center justify-center p-4">
            <div
              className={`
                relative bg-white rounded-xl shadow-xl transform transition-all
                w-full ${sizeClasses[size]} ${className}
              `}
            >
              {/* Header */}
              {(title || showCloseButton) && (
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {title}
                  </h3>
                  {showCloseButton && (
                    <button
                      type="button"
                      onClick={onClose}
                      className="
                        text-gray-400 hover:text-gray-600 transition-colors
                        focus:outline-none focus:text-gray-600
                      "
                    >
                      <span className="sr-only">Închide</span>
                      <i className="fas fa-times text-xl"></i>
                    </button>
                  )}
                </div>
              )}

              {/* Body */}
              <div className="px-6 py-6">
                {children}
              </div>

              {/* Footer */}
              {footer && (
                <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
                  {footer}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

StandardModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
  children: PropTypes.node.isRequired,
  footer: PropTypes.node,
  size: PropTypes.oneOf(['sm', 'md', 'lg', 'xl', 'full']),
  closeOnOverlayClick: PropTypes.bool,
  showCloseButton: PropTypes.bool,
  className: PropTypes.string
};

export default StandardModal;
