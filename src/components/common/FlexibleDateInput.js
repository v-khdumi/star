import React, { useState, useRef, useEffect } from 'react';

/**
 * FlexibleDateInput - A flexible date picker that allows selecting:
 * - Just a year (e.g., "1850")
 * - Year + month (e.g., "1850-03" for March 1850)
 * - Full date (e.g., "1850-03-15")
 * 
 * Perfect for historical data where exact dates may not be known.
 */
const FlexibleDateInput = ({
  name,
  value,
  onChange,
  className = '',
  placeholder = 'Selectează perioada',
  disabled = false,
  required = false,
  minYear = 1500,
  maxYear = new Date().getFullYear() + 10,
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState('year'); // 'year', 'month', 'day'
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [yearSearch, setYearSearch] = useState('');
  const containerRef = useRef(null);
  const yearInputRef = useRef(null);

  const months = [
    'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
    'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'
  ];

  // Parse existing value
  useEffect(() => {
    if (value) {
      const parts = value.split('-');
      if (parts.length >= 1 && parts[0]) {
        setSelectedYear(parseInt(parts[0]));
        setYearSearch(parts[0]);
      }
      if (parts.length >= 2 && parts[1]) {
        setSelectedMonth(parseInt(parts[1]) - 1); // 0-indexed
      }
      if (parts.length >= 3 && parts[2]) {
        setSelectedDay(parseInt(parts[2]));
      }
    }
  }, [value]);
  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus year input when opened in year mode
  useEffect(() => {
    if (isOpen && mode === 'year' && yearInputRef.current) {
      // Small delay to ensure the dropdown is rendered
      setTimeout(() => {
        yearInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, mode]);

  // Generate years array (descending for easier selection of recent years)
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i);
  
  // Filter years based on search
  const filteredYears = yearSearch 
    ? years.filter(y => y.toString().includes(yearSearch))
    : years;

  // Get days in month
  const getDaysInMonth = (year, month) => {
    if (month === null || year === null) return 31;
    return new Date(year, month + 1, 0).getDate();
  };

  const emitChange = (year, month, day) => {
    let formattedValue = '';
    
    if (year !== null) {
      formattedValue = year.toString().padStart(4, '0');
      
      if (month !== null) {
        formattedValue += `-${(month + 1).toString().padStart(2, '0')}`;
        
        if (day !== null) {
          formattedValue += `-${day.toString().padStart(2, '0')}`;
        }
      }
    }

    const syntheticEvent = {
      target: {
        name,
        value: formattedValue,
        type: 'text'
      }
    };
    onChange(syntheticEvent);
  };
  const handleYearSelect = (year) => {
    console.log('🎯 Year selected:', year);
    setSelectedYear(year);
    setYearSearch(year.toString());
    setSelectedMonth(null);
    setSelectedDay(null);
    emitChange(year, null, null);
    // Small delay to ensure state updates before mode change
    setTimeout(() => {
      setMode('month');
      console.log('🎯 Mode changed to month');
    }, 10);
  };

  const handleMonthSelect = (monthIndex) => {
    setSelectedMonth(monthIndex);
    setSelectedDay(null);
    emitChange(selectedYear, monthIndex, null);
    setMode('day');
  };

  const handleDaySelect = (day) => {
    setSelectedDay(day);
    emitChange(selectedYear, selectedMonth, day);
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSelectedYear(null);
    setSelectedMonth(null);
    setSelectedDay(null);
    setYearSearch('');
    setMode('year');
    emitChange(null, null, null);
  };

  const handleConfirmPartial = () => {
    setIsOpen(false);
  };

  // Format display value
  const getDisplayValue = () => {
    if (!value) return '';
    
    const parts = value.split('-');
    if (parts.length === 1) {
      return parts[0]; // Just year
    } else if (parts.length === 2) {
      const monthIdx = parseInt(parts[1]) - 1;
      return `${months[monthIdx]} ${parts[0]}`;
    } else if (parts.length === 3) {
      const monthIdx = parseInt(parts[1]) - 1;
      return `${parseInt(parts[2])} ${months[monthIdx]} ${parts[0]}`;
    }
    return value;
  };  const renderYearPicker = () => (
    <div className="space-y-1">
      {/* Year search input */}
      <input
        ref={yearInputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={yearSearch}
        onChange={(e) => {
          e.stopPropagation();
          e.preventDefault();
          const val = e.target.value.replace(/\D/g, '');
          setYearSearch(val);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter' && filteredYears.length > 0) {
            e.preventDefault();
            if (yearSearch.length === 4) {
              const exactMatch = years.find(y => y.toString() === yearSearch);
              if (exactMatch) handleYearSelect(exactMatch);
            }
          }
        }}
        onKeyUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onFocus={(e) => e.stopPropagation()}
        placeholder="Caută anul..."
        className="w-full text-xs border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
        autoComplete="off"
      />
      {/* Years grid */}
      <div className="max-h-32 overflow-y-auto border border-gray-200 rounded">
        <div className="grid grid-cols-5 gap-0.5 p-1">
          {filteredYears.slice(0, 100).map(year => (
            <button
              key={year}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleYearSelect(year);
              }}
              className={`px-1 py-0.5 text-xs rounded transition-colors cursor-pointer ${selectedYear === year ? 'bg-primary-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              {year}
            </button>
          ))}
        </div>
        {filteredYears.length > 100 && (
          <div className="text-xs text-gray-400 text-center py-1 border-t">Tastează pentru mai mulți ani</div>
        )}
      </div>
    </div>
  );
  const renderMonthPicker = () => (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setMode('year')} className="text-xs text-primary-600 hover:text-primary-800">
          <i className="fas fa-arrow-left mr-1"></i>Înapoi
        </button>
        <span className="text-xs font-medium text-gray-700">{selectedYear}</span>
      </div>
      
      <div className="grid grid-cols-4 gap-1">
        {months.map((month, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleMonthSelect(idx)}
            className={`px-1 py-1 text-xs rounded transition-colors ${selectedMonth === idx ? 'bg-primary-600 text-white' : 'text-gray-700 hover:bg-gray-100 border border-gray-200'}`}
          >
            {month.substring(0, 3)}
          </button>
        ))}
      </div>
      
      <button type="button" onClick={handleConfirmPartial} className="w-full py-1 text-xs font-medium text-primary-600 hover:text-primary-800 border border-primary-200 rounded hover:bg-primary-50">
        <i className="fas fa-check mr-1"></i>Confirmă {selectedYear}
      </button>
    </div>
  );
  const renderDayPicker = () => {
    const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setMode('month')} className="text-xs text-primary-600 hover:text-primary-800">
            <i className="fas fa-arrow-left mr-1"></i>Înapoi
          </button>
          <span className="text-xs font-medium text-gray-700">{months[selectedMonth]} {selectedYear}</span>
        </div>
        
        <div className="grid grid-cols-7 gap-0.5 max-h-28 overflow-y-auto">
          {days.map(day => (
            <button
              key={day}
              type="button"
              onClick={() => handleDaySelect(day)}
              className={`w-6 h-6 text-xs rounded-full transition-colors ${selectedDay === day ? 'bg-primary-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              {day}
            </button>
          ))}
        </div>
        
        <button type="button" onClick={handleConfirmPartial} className="w-full py-1 text-xs font-medium text-primary-600 hover:text-primary-800 border border-primary-200 rounded hover:bg-primary-50">
          <i className="fas fa-check mr-1"></i>Confirmă {months[selectedMonth]} {selectedYear}
        </button>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Display input */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`
          w-full text-sm border border-gray-300 rounded-md px-3 py-2 bg-white shadow-sm 
          focus-within:ring-1 focus-within:ring-primary-500 focus-within:border-primary-500
          flex items-center justify-between cursor-pointer
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}
          ${className}
        `}
      >
        <span className={value ? 'text-gray-900' : 'text-gray-500'}>
          {getDisplayValue() || placeholder}
        </span>
        <div className="flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              title="Șterge"
            >
              <i className="fas fa-times text-xs"></i>
            </button>
          )}
          <i className="fas fa-calendar-alt text-gray-400"></i>
        </div>
      </div>

      {/* Hidden input for form submission */}
      <input
        type="hidden"
        name={name}
        value={value || ''}
        required={required}
        {...props}
      />      {/* Picker dropdown - compact */}
      {isOpen && (
        <div className="absolute z-50 mt-1 bg-white border border-gray-200 rounded shadow-lg p-2 min-w-[220px]">
          {/* Mode indicator - compact */}
          <div className="flex items-center gap-1 mb-2 pb-1 border-b border-gray-100 text-xs">
            <span className={`px-1.5 py-0.5 rounded ${mode === 'year' ? 'bg-primary-100 text-primary-700' : 'text-gray-400'}`}>An</span>
            <i className="fas fa-chevron-right text-gray-300" style={{fontSize: '8px'}}></i>
            <span className={`px-1.5 py-0.5 rounded ${mode === 'month' ? 'bg-primary-100 text-primary-700' : 'text-gray-400'}`}>Lună</span>
            <i className="fas fa-chevron-right text-gray-300" style={{fontSize: '8px'}}></i>
            <span className={`px-1.5 py-0.5 rounded ${mode === 'day' ? 'bg-primary-100 text-primary-700' : 'text-gray-400'}`}>Zi</span>
          </div>

          {mode === 'year' && renderYearPicker()}
          {mode === 'month' && renderMonthPicker()}
          {mode === 'day' && renderDayPicker()}

          {/* Close button */}
          <div className="mt-2 pt-1 border-t border-gray-100 text-right">
            <button type="button" onClick={() => setIsOpen(false)} className="text-xs text-gray-400 hover:text-gray-600">Închide</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FlexibleDateInput;
