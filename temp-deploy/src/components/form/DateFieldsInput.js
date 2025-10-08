import React from 'react';

/**
 * DateFieldsInput - Component pentru introducerea datelor cu 3 câmpuri separate (an, lună, zi)
 * Toate câmpurile sunt opționale - anul, luna și ziua pot fi null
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
  className = '',  disabled = false
}) => {
  // Parse existing date value - simplified to handle partial inputs
  const parseDate = (dateStr) => {
    if (!dateStr) return { year: '', month: '', day: '' };
    
    // Convert to string if it's not already a string
    const dateString = typeof dateStr === 'string' ? dateStr : String(dateStr);    // Handle different date formats
    let year = '', month = '', day = '';
    if (dateString.includes('-')) {
      // YYYY-MM-DD format
      const parts = dateString.split('-');
      year = parts[0] === '0000' ? '' : parts[0] || '';
      month = parts[1] || '';
      day = parts[2] || '';
    } else if (dateString.includes('.')) {
      // YYYY.MM.DD format
      const parts = dateString.split('.');
      year = parts[0] || '';
      month = parts[1] || '';
      day = parts[2] || '';
    } else if (/^\d+$/.test(dateString)) {
      // Pure numeric string - treat as year (for partial input support)
      year = dateString;
    } else {
      // Try to extract year from text like "1975", "Martie 1975", "15 martie 1975"
      const yearMatch = dateString.match(/\b(19|20)\d{2}\b/);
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
        
        const lowerStr = dateString.toLowerCase();
        for (const [monthName, monthNum] of Object.entries(monthNames)) {
          if (lowerStr.includes(monthName)) {
            month = monthNum;
            break;
          }
        }
        
        // Try to extract day
        const dayMatch = dateString.match(/\b(\d{1,2})\b/);
        if (dayMatch && parseInt(dayMatch[0]) <= 31) {
          day = dayMatch[0].padStart(2, '0');
        }
      }
    }
      return { year, month, day };
  };

  // Simple direct handlers that immediately call parent onChange
  const handleYearChange = (e) => {
    const inputValue = e.target.value;
    console.log('🔧 Year onChange:', inputValue);
    
    // Validate year (allow empty or 1-4 digits)
    if (inputValue === '' || /^\d{1,4}$/.test(inputValue)) {
      // Get other components
      const { month, day } = parseDate(value);
      
      // Build new date string
      let newValue = inputValue;
      if (inputValue && month) {
        newValue += `-${month.padStart(2, '0')}`;
        if (day) {
          newValue += `-${day.padStart(2, '0')}`;
        }
      }
      
      // Call parent directly
      onChange({
        target: { name, value: newValue }      });
    }
  };  const handleMonthChange = (e) => {
    const inputValue = e.target.value;
    console.log('🔧 Month onChange:', inputValue);
    
    // Get other components
    const { year, day } = parseDate(value);
    
    // Always build the new value - simple and direct like handleYearChange
    let newValue = year || '';
    if (inputValue) {
      newValue += newValue ? `-${inputValue.padStart(2, '0')}` : `0000-${inputValue.padStart(2, '0')}`;
      if (day) {
        newValue += `-${day.padStart(2, '0')}`;
      }
    }
    
    console.log('🔧 Month newValue:', newValue);
    
    // Call parent directly
    onChange({
      target: { name, value: newValue }
    });
  };
  const handleDayChange = (e) => {
    const inputValue = e.target.value;
    console.log('🔧 Day onChange:', inputValue);
    
    // Validate day (allow empty or 1-2 digits)
    if (inputValue === '' || /^\d{1,2}$/.test(inputValue)) {
      // Get other components
      const { year, month } = parseDate(value);
      
      // Build new value - simple and direct
      let newValue = '';
      if (year) {
        newValue = year;
        if (month) {
          newValue += `-${month.padStart(2, '0')}`;
        } else if (inputValue) {
          // Day but no month - add default month
          newValue += `-01`;
        }
        if (inputValue) {
          newValue += `-${inputValue.padStart(2, '0')}`;
        }
      } else if (inputValue) {
        // Only day - add placeholder year and month
        newValue = `0000-01-${inputValue.padStart(2, '0')}`;
      }
      
      console.log('🔧 Day newValue:', newValue);
      
      // Call parent directly
      onChange({
        target: { name, value: newValue }
      });
    }
  };

  // Calculate date components for rendering (recalculated on each render to reflect current value)
  const dateComponents = parseDate(value);
  // Debug only for specific cases
  if (name && (name.includes('birth') || name.includes('death'))) {
    console.log('🔧 DateFieldsInput render:', { name, value, dateComponents });
  }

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
      <div className="flex space-x-2">        {/* Year - optional */}
        <div className="flex-1">
          <input
            type="text"
            value={dateComponents.year || ''}
            onChange={handleYearChange}
            placeholder="An"
            disabled={disabled}
            className={inputClass}
          />
        </div>

        {/* Month - optional */}
        <div className="flex-1">
          <select
            value={dateComponents.month || ''}
            onChange={handleMonthChange}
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
            type="text"
            value={dateComponents.day || ''}
            onChange={handleDayChange}
            placeholder="Zi"
            disabled={disabled}
            className={inputClass}
            maxLength="2"
          />
        </div>
      </div>

      {/* Help text */}
      <div className="mt-1 text-xs text-gray-500">
        Toate câmpurile sunt opționale. Puteți completa doar informațiile disponibile.
      </div>

      {/* Error message */}
      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
};

export default DateFieldsInput;
