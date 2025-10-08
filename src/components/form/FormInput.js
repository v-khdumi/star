import React, { useState, useCallback } from 'react';
import AutoResizeTextarea from './AutoResizeTextarea';
import DateFieldsInput from './DateFieldsInput';

// This component handles the rendering of various form field types with consistent styling
// It also implements the auto-capitalization for title, name and first name fields
const FormInput = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  required = false,
  placeholder = '',
  options = [],
  error = '',
  autoCapitalize = false,
  fixSpacing = false,
  iconLeft,
  iconRight,
  className = '',
  tooltip,
  disabled = false,
  modern = false, // NEW: for modern style
  compact = false, // NEW: for compact style with reduced margins and padding
  hideLabel = false, // NEW: option to hide label
  textareaRows = 4, // NEW: control textarea rows - compact default
  maxRows = 15, // NEW: control maximum rows before scrolling - default to 15
  autoResize = false, // NEW: enable auto-resize for textareas
  append, // NEW: append content to the right side of input
  onClick, // NEW: onClick handler for inputs
  // NEW: Text size override props
  textSizeOverride = null, // 'text-sm', 'text-base', etc.
  labelSizeOverride = null, // 'text-xs', 'text-sm', etc.
}) => {  const [focused, setFocused] = useState(false); // eslint-disable-line no-unused-vars
  const [showTooltip, setShowTooltip] = useState(false);
  
  // Determine actual text size classes to use
  const actualTextSize = textSizeOverride || (compact ? 'text-xs' : className || 'text-base');
  const actualLabelSize = labelSizeOverride || (compact ? 'text-xs' : 'text-sm');
    // OPTIMIZED: Memoized handler for auto-capitalization to prevent re-creation on every render
  const handleChange = useCallback((e) => {
    let newValue = e.target.value;
    
    // Auto-capitalize first letter if needed (for titles, names, etc.)
    if (autoCapitalize && newValue && typeof newValue === 'string') {
      newValue = newValue.charAt(0).toUpperCase() + newValue.slice(1);
    }
    
    onChange({
      target: {
        name,
        value: newValue
      }
    });
  }, [autoCapitalize, name, onChange]);
  // Debug logging for specific fields that should contain AI data
  if (['title', 'synopsis', 'program_notes', 'awards', 'bibliography'].includes(name)) {
    console.log(`🔧 FormInput [${name}] - Rendering:`, {
      hasValue: !!value,
      valueLength: value ? value.length : 0,
      valuePreview: value ? value.substring(0, 50) + (value.length > 50 ? '...' : '') : 'NO VALUE',
      timestamp: new Date().toLocaleTimeString()
    });
  }
  
  const renderField = () => {
    switch (type) {
      case 'textarea':        
        if (autoResize) {
          return (
            <div className="relative">
              {iconLeft && (
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className={`${iconLeft} text-gray-400`}></i>
                </div>
              )}              <AutoResizeTextarea
                id={name}
                name={name}
                value={value || ''}
                onChange={fixSpacing ? handleChange : onChange}
                onClick={onClick}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className={`textarea-standard ${compact ? 'py-1.5' : 'py-4'} ${actualTextSize} ${modern ? 'bg-gray-50 border-2 border-gray-200 focus:border-primary-500 focus:bg-white shadow-sm rounded-xl transition-all' : ''} ${
                  iconLeft ? 'pl-10' : ''
                } ${
                  error ? 'input-error' : ''
                } ${
                  fixSpacing ? 'fixed-spacing' : ''
                }`}
                placeholder={placeholder}
                required={required}
                disabled={disabled}
                minRows={textareaRows}
                maxRows={maxRows}
              />
            </div>
          );
        }
        
        return (
          <div className="relative">
            {iconLeft && (
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className={`${iconLeft} text-gray-400`}></i>
              </div>
            )}              <textarea
                id={name}
                name={name}
                value={value || ''}
                onChange={fixSpacing ? handleChange : onChange}
                onClick={onClick}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className={`textarea-standard ${compact ? 'py-1.5' : 'py-4'} ${actualTextSize} ${modern ? 'bg-gray-50 border-2 border-gray-200 focus:border-primary-500 focus:bg-white shadow-sm rounded-xl transition-all' : ''} ${
                  iconLeft ? 'pl-10' : ''
                } ${
                  error ? 'input-error' : ''
                } ${
                  fixSpacing ? 'fixed-spacing' : ''
                }`}
              placeholder={placeholder}
              required={required}
              disabled={disabled}
              rows={textareaRows}
              style={{
                overflowY: 'auto', // Add scrollbar for overflow content
                maxHeight: maxRows ? `${20 * maxRows + 16}px` : 'none' // Apply max height if maxRows is provided
              }}
            />
          </div>
        );
        
      case 'select':
        return (
          <div className="relative">
            {iconLeft && (
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className={`${iconLeft} text-gray-400`}></i>
              </div>
            )}            <select
              id={name}
              name={name}
              value={value || ''}
              onChange={onChange}
              onClick={onClick}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className={`select-standard ${compact ? 'py-1.5' : 'py-3'} ${actualTextSize} ${modern ? 'bg-gray-50 border-2 border-gray-200 focus:border-primary-500 focus:bg-white shadow-sm rounded-xl transition-all' : ''} ${
                iconLeft ? 'pl-10' : ''
              } ${
                error ? 'input-error' : ''
              }`}
              required={required}
              disabled={disabled}
            >
              <option value="">{placeholder || 'Selectează'}</option>
              {Array.isArray(options) && options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

          </div>
        );        case 'date':
        case 'date-fields':
          // Use the new DateFieldsInput component for better date handling
          return (
            <DateFieldsInput
              label={label}
              name={name}
              value={value}
              onChange={onChange}
              error={error}
              required={required}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={compact}
              className={className}
              disabled={disabled}
            />
          );
        
        case 'date-legacy':
          // Legacy date input - kept for backward compatibility
          return (
            <div className="relative">
              {iconLeft && (
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className={`${iconLeft} text-gray-400`}></i>
                </div>
              )}
              <input
                type="text"
                id={name}
                name={name}
                value={value || ''}
                onChange={onChange}
                onClick={onClick}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className={`input-standard ${compact ? 'py-1.5' : 'py-3'} ${actualTextSize} ${modern ? 'bg-gray-50 border-2 border-gray-200 focus:border-primary-500 focus:bg-white shadow-sm rounded-xl transition-all' : ''} ${
                  iconLeft ? 'pl-10' : ''
                } ${
                  error ? 'input-error' : ''
                }`}
                placeholder={placeholder || "ex: 2023, Martie 2023, 15 martie 2023"}
                required={required}
                disabled={disabled}
              />
              {iconRight && (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <i className={`${iconRight} text-gray-400`}></i>
                </div>
              )}
            </div>
          );
        
      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              id={name}
              name={name}
              checked={value || false}
              onChange={(e) => onChange({
                target: {
                  name,
                  value: e.target.checked
                }
              })}
              onClick={onClick}
              disabled={disabled}
              className={`form-checkbox h-5 w-5 ${error ? 'border-danger-500' : ''} ${className}`}
            />
            <label htmlFor={name} className="ml-2 block text-sm text-secondary-700">
              {label}
            </label>
          </div>
        );
      
      default:
        return (
          <div className="relative">
            {iconLeft && (
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className={`${iconLeft} text-gray-400`}></i>
              </div>
            )}            <input
              type={type}
              id={name}
              name={name}
              value={value || ''}
              onChange={(e) => {
                // For number fields, convert empty string to null or undefined
                if (type === 'number' && e.target.value === '') {
                  onChange({
                    target: {
                      name,
                      value: null
                    }
                  });
                } else if (autoCapitalize) {
                  handleChange(e);
                } else {
                  onChange(e);
                }
              }}
              onClick={onClick}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className={`input-standard ${compact ? 'py-1.5' : 'py-3'} ${actualTextSize} ${modern ? 'bg-gray-50 border-2 border-gray-200 focus:border-primary-500 focus:bg-white shadow-sm rounded-xl transition-all' : ''} ${
                iconLeft ? 'pl-10' : ''
              } ${
                iconRight ? 'pr-10' : ''
              } ${
                error ? 'input-error' : ''
              }`}
              placeholder={placeholder}
              required={required}
              disabled={disabled}
            />
            {iconRight && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                <i className={`${iconRight} text-gray-400`}></i>
              </div>
            )}
          </div>
        );
    }
  };
  return (
    <div className={`${compact ? 'mb-2' : 'mb-4'} ${type === 'checkbox' ? 'flex items-center' : ''}`}>
      {type !== 'checkbox' && !hideLabel && type !== 'date' && type !== 'date-fields' && (
        <div className="flex items-center mb-1">
          <label htmlFor={name} className={`form-label ${actualLabelSize}`}>
            {label}
            {required && <span className="text-danger-500 ml-1">*</span>}
          </label>
          
          {tooltip && (
            <div className="relative ml-2" onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}>
              <i className="fas fa-info-circle text-secondary-400 hover:text-primary-500 cursor-help"></i>
              {showTooltip && (
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 -translate-y-2 w-48 bg-secondary-800 text-white text-xs p-2 rounded shadow-lg z-10">
                  {tooltip}
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-secondary-800"></div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <div className="flex">
        <div className="flex-1">
          {renderField()}
        </div>
        {append && (
          <div className="flex-shrink-0">
            {append}
          </div>
        )}      </div>
      {/* Don't show error for date fields as they handle their own errors */}
      {error && type !== 'date' && type !== 'date-fields' && (
        <p className="mt-1 text-xs text-danger-500">{error}</p>
      )}
    </div>
  );
};

export default FormInput;
