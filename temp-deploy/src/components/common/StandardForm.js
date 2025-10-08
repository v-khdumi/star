import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardForm - Componenta form standard pentru consistenta across toate paginile
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Continutul formului
 * @param {function} props.onSubmit - Handler pentru submit
 * @param {string} props.title - Titlul formului (optional)
 * @param {string} props.subtitle - Subtitlul formului (optional)
 * @param {React.ReactNode} props.actions - Actiuni pentru form (butoane)
 * @param {string} props.className - Clase CSS suplimentare
 * @param {boolean} props.loading - Stare de loading
 * @param {string} props.loadingText - Text pentru loading
 */
const StandardForm = ({
  children,
  onSubmit,
  title,
  subtitle,
  actions,
  className = '',
  loading = false,
  loadingText = 'Se procesează...'
}) => {
  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}>
      {/* Form Header */}
      {(title || subtitle) && (
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          {title && (
            <h3 className="text-lg font-semibold text-gray-900">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="mt-1 text-sm text-gray-500">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {/* Form Body */}
      <form onSubmit={onSubmit} className="p-6">
        {loading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mr-3"></div>
              <span className="text-gray-600">{loadingText}</span>
            </div>
          </div>
        )}
        
        <div className="space-y-6">
          {children}
        </div>

        {/* Form Actions */}
        {actions && (
          <div className="mt-8 pt-6 border-t border-gray-100">
            <div className="flex justify-end space-x-3">
              {actions}
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

StandardForm.propTypes = {
  children: PropTypes.node.isRequired,
  onSubmit: PropTypes.func.isRequired,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  actions: PropTypes.node,
  className: PropTypes.string,
  loading: PropTypes.bool,
  loadingText: PropTypes.string
};

export default StandardForm;
