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
      // Get other components from current value
      const { month, day } = parseDate(value);
      
      // Build new date string - only add month/day if they exist
      let newValue = inputValue;
      if (inputValue && month) {
        newValue += `-${month}`;
        if (day) {
          newValue += `-${day}`;
        }
      }
      
      // Call parent directly
      onChange({
        target: { name, value: newValue }
      });
    }
  };

  const handleMonthChange = (e) => {
    const inputValue = e.target.value;
    console.log('🔧 Month onChange:', inputValue);
    
    // Get other components from current value
    const { year, day } = parseDate(value);
    
    // Build new value
    let newValue = '';
    if (inputValue) {
      // Format month with leading zero if needed
      const formattedMonth = inputValue.padStart(2, '0');
      if (year) {
        newValue = `${year}-${formattedMonth}`;
        if (day) {
          newValue += `-${day}`;
        }
      } else {
        // No year yet - store just the month with placeholder year
        newValue = `0000-${formattedMonth}`;
        if (day) {
          newValue += `-${day}`;
        }
      }
    } else {
      // Month cleared - keep only year if exists
      newValue = year || '';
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
    
    // Validate day (allow empty or 1-2 digits, max 31)
    if (inputValue === '' || (/^\d{1,2}$/.test(inputValue) && parseInt(inputValue, 10) <= 31)) {
      // Get other components from current value
      const { year, month } = parseDate(value);
      
      // Build new value
      let newValue = '';
      if (inputValue) {
        // Format day with leading zero if needed
        const formattedDay = inputValue.padStart(2, '0');
        if (year) {
          newValue = year;
          if (month) {
            newValue += `-${month}-${formattedDay}`;
          } else {
            // No month - add default month 01
            newValue += `-01-${formattedDay}`;
          }
        } else {
          // No year - use placeholder
          newValue = `0000-${month || '01'}-${formattedDay}`;
        }
      } else {
        // Day cleared - keep year and month
        if (year) {
          newValue = year;
          if (month) {
            newValue += `-${month}`;
          }
        }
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
  
  // For display, remove leading zeros from month and day
  const displayYear = dateComponents.year || '';
  const displayMonth = dateComponents.month || '';  // Keep as-is for select (values are '01', '02', etc.)
  const displayDay = dateComponents.day ? String(parseInt(dateComponents.day, 10)) : '';  // Remove leading zero for input
  
  // Debug only for specific cases
  if (name && (name.includes('birth') || name.includes('death'))) {
    console.log('🔧 DateFieldsInput render:', { name, value, dateComponents, displayYear, displayMonth, displayDay });
  }// Style classes
  const labelClass = labelSizeOverride || (compact ? 'text-xs' : 'text-sm');
  const inputClass = `
    w-full
    ${textSizeOverride || (compact ? 'text-sm' : 'text-sm')}
    px-3 py-2 border border-gray-300 rounded-md 
    focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500
    disabled:bg-gray-50 disabled:text-gray-500
    shadow-sm hover:border-gray-400 transition-colors
    ${error ? 'border-red-500 ring-1 ring-red-100' : ''}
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
      <div className="mb-1">
        <label className={`block text-left font-medium text-gray-700 ${labelClass}`}>
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      </div>      {/* Date inputs in a row */}
      <div className="flex space-x-2 max-w-full">
        {/* Year - optional */}
        <div className="w-20 flex-shrink-0">
          <input
            type="text"
            value={displayYear}
            onChange={handleYearChange}
            placeholder="An"
            disabled={disabled}
            className={inputClass}
          />
        </div>

        {/* Month - optional */}
        <div className="w-28 flex-shrink-0">
          <select
            value={displayMonth}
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
        <div className="w-14 flex-shrink-0">
          <input
            type="text"
            value={displayDay}
            onChange={handleDayChange}
            placeholder="Zi"
            disabled={disabled}
            className={inputClass}
            maxLength="2"
          />
        </div>
      </div>{/* Help text */}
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
