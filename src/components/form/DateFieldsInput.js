import React from 'react';

/**
 * DateFieldsInput - Component pentru introducerea datelor cu 3 câmpuri separate (an, lună, zi)
 * Anul este obligatoriu, luna și ziua pot fi null
 */
const DateFieldsInput = ({
  label,
  name,
  value, // format: "YYYY-MM-DD" or string
  onChange,
  error = '',
  required = false,
  textSizeOverride,
  labelSizeOverride,
  compact = false,
  className = '',
  disabled = false
}) => {
  
  // Parse existing date value
  const parseDate = (dateStr) => {
    if (!dateStr) return { year: '', month: '', day: '' };
    
    // Handle different date formats
    let year = '', month = '', day = '';
    
    if (dateStr.includes('-')) {
      // YYYY-MM-DD format
      const parts = dateStr.split('-');
      year = parts[0] || '';
      month = parts[1] || '';
      day = parts[2] || '';
    } else if (dateStr.includes('.')) {
      // YYYY.MM.DD format
      const parts = dateStr.split('.');
      year = parts[0] || '';
      month = parts[1] || '';
      day = parts[2] || '';
    } else {
      // Try to extract year from text like "1975", "Martie 1975", "15 martie 1975"
      const yearMatch = dateStr.match(/\b(19|20)\d{2}\b/);
      if (yearMatch) {
        year = yearMatch[0];
        
        // Try to extract month name or number
        const monthNames = {
          'ianuarie': '01', 'jan': '01',
          'februarie': '02', 'feb': '02',
          'martie': '03', 'mar': '03',
          'aprilie': '04', 'apr': '04',
          'mai': '05',
          'iunie': '06', 'iun': '06',
          'iulie': '07', 'iul': '07',
          'august': '08', 'aug': '08',
          'septembrie': '09', 'sep': '09',
          'octombrie': '10', 'oct': '10',
          'noiembrie': '11', 'nov': '11',
          'decembrie': '12', 'dec': '12'
        };
        
        const lowerStr = dateStr.toLowerCase();
        for (const [monthName, monthNum] of Object.entries(monthNames)) {
          if (lowerStr.includes(monthName)) {
            month = monthNum;
            break;
          }
        }
        
        // Try to extract day
        const dayMatch = dateStr.match(/\b(\d{1,2})\b/);
        if (dayMatch && parseInt(dayMatch[0]) <= 31) {
          day = dayMatch[0].padStart(2, '0');
        }
      }
    }
    
    return { year, month, day };
  };

  const dateComponents = parseDate(value);

  // Handle field changes
  const handleFieldChange = (fieldType, fieldValue) => {
    const updated = { ...dateComponents, [fieldType]: fieldValue };
    
    // Construct date string - only include non-empty components
    let dateStr = '';
    if (updated.year) {
      dateStr = updated.year;
      if (updated.month) {
        dateStr += `-${updated.month.padStart(2, '0')}`;
        if (updated.day) {
          dateStr += `-${updated.day.padStart(2, '0')}`;
        }
      }
    }
    
    // Call parent onChange
    onChange({
      target: {
        name,
        value: dateStr
      }
    });
  };

  // Style classes
  const labelClass = labelSizeOverride || (compact ? 'text-xs' : 'text-sm');
  const inputClass = `
    ${textSizeOverride || (compact ? 'text-xs' : 'text-sm')}
    px-2 py-1.5 border border-gray-300 rounded-md 
    focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500
    disabled:bg-gray-50 disabled:text-gray-500
    ${error ? 'border-red-500' : ''}
  `;

  // Month options
  const monthOptions = [
    { value: '', label: 'Luna' },
    { value: '01', label: 'Ianuarie' },
    { value: '02', label: 'Februarie' },
    { value: '03', label: 'Martie' },
    { value: '04', label: 'Aprilie' },
    { value: '05', label: 'Mai' },
    { value: '06', label: 'Iunie' },
    { value: '07', label: 'Iulie' },
    { value: '08', label: 'August' },
    { value: '09', label: 'Septembrie' },
    { value: '10', label: 'Octombrie' },
    { value: '11', label: 'Noiembrie' },
    { value: '12', label: 'Decembrie' }
  ];

  return (
    <div className={`${compact ? 'mb-2' : 'mb-4'} ${className}`}>
      {/* Label */}
      <div className="flex items-center mb-1">
        <label className={`block font-medium text-gray-700 ${labelClass}`}>
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      </div>

      {/* Date inputs in a row */}
      <div className="flex space-x-2">
        {/* Year - obligatoriu */}
        <div className="flex-1">
          <input
            type="number"
            value={dateComponents.year}
            onChange={(e) => handleFieldChange('year', e.target.value)}
            placeholder="An*"
            min="1800"
            max="2100"
            required={required}
            disabled={disabled}
            className={inputClass}
          />
        </div>

        {/* Month - optional */}
        <div className="flex-1">
          <select
            value={dateComponents.month}
            onChange={(e) => handleFieldChange('month', e.target.value)}
            disabled={disabled}
            className={inputClass}
          >
            {monthOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Day - optional */}
        <div className="flex-1">
          <input
            type="number"
            value={dateComponents.day}
            onChange={(e) => handleFieldChange('day', e.target.value)}
            placeholder="Zi"
            min="1"
            max="31"
            disabled={disabled}
            className={inputClass}
          />
        </div>
      </div>

      {/* Help text */}
      <div className="mt-1 text-xs text-gray-500">
        Anul este obligatoriu. Luna și ziua sunt opționale.
      </div>

      {/* Error message */}
      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
};

export default DateFieldsInput;
