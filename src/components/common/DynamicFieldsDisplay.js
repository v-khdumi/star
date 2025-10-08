import React from 'react';

/**
 * Componentă pentru afișarea câmpurilor dinamice în modale (read-only)
 * @param {Array} fields - Lista câmpurilor dinamice
 * @param {Object} data - Datele entității
 * @param {string} title - Titlul secțiunii (opțional)
 * @returns {JSX.Element}
 */
const DynamicFieldsDisplay = ({ fields = [], data = {}, title = "Informații suplimentare" }) => {
  if (!fields || fields.length === 0) {
    return null;
  }

  // Filtrează doar câmpurile care au valori
  const fieldsWithValues = fields.filter(field => {
    const value = data[field.field_id];
    return value !== undefined && value !== null && value !== '';
  });

  if (fieldsWithValues.length === 0) {
    return null;
  }

  const formatValue = (field, value) => {
    if (!value) return '-';

    switch (field.field_type) {
      case 'checkbox':
        return value ? 'Da' : 'Nu';
      
      case 'date':
        try {
          const date = new Date(value);
          return date.toLocaleDateString('ro-RO', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });
        } catch {
          return value;
        }
      
      case 'url':
        return (
          <a 
            href={value} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 underline break-all"
          >
            {value}
          </a>
        );
      
      case 'email':
        return (
          <a 
            href={`mailto:${value}`}
            className="text-blue-600 hover:text-blue-800 underline"
          >
            {value}
          </a>
        );
      
      case 'textarea':
        return (
          <div className="whitespace-pre-wrap text-gray-700">
            {value}
          </div>
        );
      
      case 'select':
        // Pentru câmpurile select, afișăm valoarea formatată dacă există options
        try {
          const options = field.options ? JSON.parse(field.options) : [];
          const option = options.find(opt => (opt.value || opt) === value);
          return option ? (option.label || option) : value;
        } catch {
          return value;
        }
      
      default:
        return value;
    }
  };

  return (
    <div className="dynamic-fields-display">
      <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
        <i className="fas fa-list-ul mr-2 text-blue-600"></i>
        {title}
      </h4>
      
      <div className="space-y-4">
        {fieldsWithValues.map(field => {
          const value = data[field.field_id];
          const formattedValue = formatValue(field, value);
          
          return (            <div key={field.field_id} className="border-b border-gray-100 pb-3 last:border-b-0">
              <div className="flex flex-col sm:flex-row sm:justify-between">
                <dt className="text-sm font-medium text-gray-600 mb-1 sm:mb-0 flex items-center">
                  {field.label || field.display_name || field.field_id}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </dt>
                <dd className="text-sm text-gray-900 sm:text-right sm:max-w-xs">
                  {formattedValue}
                </dd>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DynamicFieldsDisplay;
