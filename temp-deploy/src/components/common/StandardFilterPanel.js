import React from 'react';
import PropTypes from 'prop-types';
import { StandardInput, StandardButton } from '../common';

/**
 * StandardFilterPanel - Consistent filter panel for all list pages
 * Ensures identical appearance and behavior across all pages with filters
 */
const StandardFilterPanel = ({
  filters,
  onFilterChange,
  onReset,
  onApply,
  children,
  showMobileToggle = false,
  isVisible = true,
  onToggle,
  loading = false
}) => {
  const handleFilterChange = (field, value) => {
    onFilterChange({
      ...filters,
      [field]: value
    });
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    }
  };

  const handleApply = () => {
    if (onApply) {
      onApply();
    }
  };

  return (
    <>
      {/* Mobile Filter Toggle Button */}
      {showMobileToggle && (
        <div className="block md:hidden mb-4">
          <StandardButton
            variant="outline"
            onClick={onToggle}
            icon="fas fa-filter"
            fullWidth
          >
            {isVisible ? 'Ascunde Filtrele' : 'Afișează Filtrele'}
          </StandardButton>
        </div>
      )}

      {/* Filter Panel */}
      <div className={`filter-panel ${!isVisible && showMobileToggle ? 'hidden md:block' : ''}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="heading-sm mb-0">
            <i className="fas fa-filter mr-2 text-primary-600"></i>
            Filtrare
          </h3>
          <StandardButton
            variant="ghost"
            size="sm"
            onClick={handleReset}
            icon="fas fa-times"
            disabled={loading}
          >
            Resetează
          </StandardButton>
        </div>

        {/* Filter Fields Container */}
        <div className="filter-grid">
          {children}
        </div>

        {/* Filter Actions */}
        <div className="filter-actions">
          <StandardButton
            variant="primary"
            onClick={handleApply}
            loading={loading}
            icon="fas fa-search"
          >
            Aplică Filtrele
          </StandardButton>
          <StandardButton
            variant="outline"
            onClick={handleReset}
            disabled={loading}
            icon="fas fa-eraser"
          >
            Resetează Toate
          </StandardButton>
        </div>
      </div>
    </>
  );
};

/**
 * StandardFilterField - Individual filter field component
 * Ensures consistent styling for all filter inputs
 */
const StandardFilterField = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  options = [],
  placeholder,
  icon,
  ...props
}) => {
  const handleChange = (e) => {
    onChange(name, e.target.value);
  };

  return (
    <div className="filter-group">
      <label className="label-standard">
        {icon && <i className={`${icon} mr-1 text-gray-400`}></i>}
        {label}
      </label>
      
      {type === 'select' ? (
        <select
          name={name}
          value={value || ''}
          onChange={handleChange}
          className="select-standard"
          {...props}
        >
          <option value="">{placeholder || `Toate ${label.toLowerCase()}`}</option>
          {options.map((option, index) => (
            <option key={index} value={option.value || option}>
              {option.label || option}
            </option>
          ))}
        </select>
      ) : (
        <StandardInput
          type={type}
          name={name}
          value={value || ''}
          onChange={(e) => onChange(name, e.target.value)}
          placeholder={placeholder}
          icon={icon}
          {...props}
        />
      )}
    </div>
  );
};

StandardFilterPanel.propTypes = {
  filters: PropTypes.object.isRequired,
  onFilterChange: PropTypes.func.isRequired,
  onReset: PropTypes.func,
  onApply: PropTypes.func,
  children: PropTypes.node.isRequired,
  showMobileToggle: PropTypes.bool,
  isVisible: PropTypes.bool,
  onToggle: PropTypes.func,
  loading: PropTypes.bool
};

StandardFilterField.propTypes = {
  label: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  type: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,  options: PropTypes.array,
  placeholder: PropTypes.string,
  icon: PropTypes.string
};

export { StandardFilterPanel, StandardFilterField };
export default StandardFilterPanel;
