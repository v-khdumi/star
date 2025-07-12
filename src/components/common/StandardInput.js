import React, { useState } from 'react';
import PropTypes from 'prop-types';

/**
 * StandardInput - Componenta input standard pentru formuri
 * 
 * @param {Object} props
 * @param {string} props.label - Label-ul input-ului
 * @param {string} props.name - Numele input-ului
 * @param {string} props.type - Tipul input-ului
 * @param {any} props.value - Valoarea input-ului
 * @param {function} props.onChange - Handler pentru schimbare
 * @param {string} props.placeholder - Placeholder text
 * @param {boolean} props.required - Daca field-ul este obligatoriu
 * @param {boolean} props.disabled - Daca input-ul este disabled
 * @param {string} props.error - Mesaj de eroare
 * @param {string} props.helpText - Text de ajutor
 * @param {string} props.icon - Icona pentru input
 * @param {Array} props.options - Optiuni pentru select
 * @param {number} props.rows - Numar de randuri pentru textarea
 * @param {string} props.className - Clase CSS suplimentare
 * @param {boolean} props.autoFocus - Auto focus pe input
 */
const StandardInput = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  required = false,
  disabled = false,
  error = '',
  helpText = '',
  icon = '',
  options = [],
  rows = 4,
  className = '',
  autoFocus = false,
  ...props
}) => {
  // State for focus management
  const [focused, setFocused] = useState(false);

  const baseInputClasses = `
    block w-full px-4 py-3 text-sm text-gray-900 bg-white border border-gray-300 rounded-lg
    focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200
    disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
    ${error ? 'border-red-500 ring-2 ring-red-100' : ''}
    ${icon ? 'pl-12' : ''}
    ${className}
  `;

  const labelClasses = `
    block text-sm font-medium text-gray-700 mb-2
    ${required ? "after:content-['*'] after:text-red-500 after:ml-1" : ''}
  `;

  const renderInput = () => {
    switch (type) {
      case 'textarea':
        return (
          <textarea
            id={name}
            name={name}
            value={value || ''}
            onChange={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            rows={rows}
            autoFocus={autoFocus}
            className={baseInputClasses}
            {...props}
          />
        );

      case 'select':
        return (
          <select
            id={name}
            name={name}
            value={value || ''}
            onChange={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            required={required}
            disabled={disabled}
            autoFocus={autoFocus}
            className={baseInputClasses}
            {...props}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.map((option, index) => (
              <option 
                key={index} 
                value={typeof option === 'object' ? option.value : option}
              >
                {typeof option === 'object' ? option.label : option}
              </option>
            ))}
          </select>
        );

      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              id={name}
              name={name}
              type="checkbox"
              checked={value || false}
              onChange={onChange}
              disabled={disabled}
              autoFocus={autoFocus}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              {...props}
            />
            <label htmlFor={name} className="ml-3 text-sm text-gray-700">
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </label>
          </div>
        );

      default:
        return (
          <input
            id={name}
            name={name}
            type={type}
            value={value || ''}
            onChange={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            autoFocus={autoFocus}
            className={baseInputClasses}
            {...props}
          />
        );
    }
  };

  if (type === 'checkbox') {
    return (
      <div className="mb-4">
        {renderInput()}
        {error && (
          <p className="mt-2 text-sm text-red-600 flex items-center">
            <i className="fas fa-exclamation-circle mr-2"></i>
            {error}
          </p>
        )}
        {helpText && !error && (
          <p className="mt-2 text-sm text-gray-500">{helpText}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mb-4">
      {label && (
        <label htmlFor={name} className={labelClasses}>
          {label}
        </label>
      )}
      
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <i className={`${icon} text-gray-400`}></i>
          </div>
        )}
        {renderInput()}
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-600 flex items-center">
          <i className="fas fa-exclamation-circle mr-2"></i>
          {error}
        </p>
      )}
      
      {helpText && !error && (
        <p className="mt-2 text-sm text-gray-500">{helpText}</p>
      )}
    </div>
  );
};

StandardInput.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string.isRequired,
  type: PropTypes.string,
  value: PropTypes.any,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  error: PropTypes.string,
  helpText: PropTypes.string,
  icon: PropTypes.string,
  options: PropTypes.array,
  rows: PropTypes.number,
  className: PropTypes.string,
  autoFocus: PropTypes.bool
};

export default StandardInput;
