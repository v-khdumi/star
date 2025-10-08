import React from 'react';
import FormInput from '../form/FormInput';

/**
 * Componentă pentru randarea câmpurilor dinamice de formular
 * @param {Array} fields - Lista câmpurilor dinamice
 * @param {Object} formData - Datele formularului
 * @param {Function} onChange - Funcția de schimbare a valorilor
 * @param {Object} errors - Erorile de validare
 * @param {boolean} disabled - Dacă câmpurile sunt dezactivate
 * @returns {JSX.Element}
 */
const DynamicFields = ({ 
  fields = [], 
  values = {}, 
  onChange = () => {}, 
  errors = {}, 
  loading = false,
  compact = false 
}) => {
  if (loading) {
    return (
      <div className="text-center py-8">
        <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
        <p className="text-gray-600 text-xs">Se încarcă câmpurile personalizate...</p>
      </div>
    );
  }

  if (!fields || fields.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 text-sm">
        <i className="fas fa-info-circle mr-2"></i>
        Nu există câmpuri personalizate configurate.
      </div>
    );
  }

  const handleFieldChange = (fieldId, value) => {
    onChange({
      ...values,
      [fieldId]: value
    });
  };
  const renderField = (field) => {
    const fieldLabel = field.label || field.display_name || field.field_id;
    const fieldProps = {
      label: fieldLabel + (field.required ? ' *' : ''),
      name: field.field_id,
      value: values[field.field_id] || '',
      onChange: (e) => handleFieldChange(field.field_id, e.target.value),
      error: errors[field.field_id],
      required: field.required,
      compact: compact
    };

    switch (field.field_type) {      case 'textarea':
        return (
          <FormInput
            {...fieldProps}
            type="textarea"
            textareaRows={6}
            maxRows={20}
            autoResize={true}
            className="text-base leading-relaxed"
          />
        );
      
      case 'number':
        return (
          <FormInput
            {...fieldProps}
            type="number"
          />
        );        case 'date':
        return (
          <FormInput
            {...fieldProps}
            type="date"
          />
        );
      
      case 'select':
        return (
          <FormInput
            {...fieldProps}
            type="select"
            options={field.options || []}
          />
        );
      
      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              id={field.field_id}
              name={field.field_id}
              checked={values[field.field_id] === true || values[field.field_id] === 'true'}
              onChange={(e) => handleFieldChange(field.field_id, e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />            <label htmlFor={field.field_id} className="ml-2 block text-sm text-gray-900">
              {field.label || field.display_name || field.field_id}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            {errors[field.field_id] && (
              <p className="mt-1 text-xs text-red-600">{errors[field.field_id]}</p>
            )}
          </div>
        );
      
      case 'url':
        return (
          <FormInput
            {...fieldProps}
            type="url"
            placeholder="https://..."
          />
        );
      
      case 'email':
        return (
          <FormInput
            {...fieldProps}
            type="email"
            placeholder="email@example.com"
          />
        );
      
      default:
        return (
          <FormInput
            {...fieldProps}
            type="text"
          />
        );
    }
  };

  return (
    <div className="space-y-3">
      {fields.map((field) => (
        <div key={field.field_id || field.id}>
          {renderField(field)}
        </div>
      ))}
    </div>
  );
};

export default DynamicFields;
