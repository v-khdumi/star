import React, { useState, useRef, useEffect } from 'react';
import { format, parse, isValid, getDaysInMonth, startOfMonth, getDay } from 'date-fns';
import { ro } from 'date-fns/locale';

/**
 * DateInput - A Romanian-localized date picker component
 * Replaces native HTML date input with a custom Romanian calendar
 * Supports granular year/month selection via dropdowns
 */
const DateInput = ({
  name,
  value,
  onChange,
  className = '',
  placeholder = 'Selectează data',
  disabled = false,
  required = false,
  min,
  max,
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [displayDate, setDisplayDate] = useState(() => {
    if (value) {
      const parsed = parse(value, 'yyyy-MM-dd', new Date());
      return isValid(parsed) ? parsed : new Date();
    }
    return new Date();
  });
  const containerRef = useRef(null);

  const months = [
    'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
    'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'
  ];

  const weekDays = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];
  
  // Generate years range (1500 to current year + 10) - extended for historical performances
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 1500 + 11 }, (_, i) => currentYear + 10 - i);

  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update displayDate when value changes
  useEffect(() => {
    if (value) {
      const parsed = parse(value, 'yyyy-MM-dd', new Date());
      if (isValid(parsed)) {
        setDisplayDate(parsed);
      }
    }
  }, [value]);

  const handleDateSelect = (day) => {
    const selectedDate = new Date(displayDate.getFullYear(), displayDate.getMonth(), day);
    const formattedDate = format(selectedDate, 'yyyy-MM-dd');
    
    // Create a synthetic event
    const syntheticEvent = {
      target: {
        name,
        value: formattedDate,
        type: 'date'
      }
    };
    
    onChange(syntheticEvent);
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    const syntheticEvent = {
      target: {
        name,
        value: '',
        type: 'date'
      }
    };
    onChange(syntheticEvent);
  };

  const navigateMonth = (direction) => {
    setDisplayDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };

  const navigateYear = (direction) => {
    setDisplayDate(prev => {
      const newDate = new Date(prev);
      newDate.setFullYear(prev.getFullYear() + direction);
      return newDate;
    });
  };

  const renderCalendar = () => {
    const year = displayDate.getFullYear();
    const month = displayDate.getMonth();
    const daysInMonth = getDaysInMonth(displayDate);
    const firstDayOfMonth = startOfMonth(displayDate);
    // getDay returns 0 for Sunday, we want Monday to be 0
    let startDay = getDay(firstDayOfMonth) - 1;
    if (startDay < 0) startDay = 6;

    const days = [];
    
    // Empty cells for days before the first day of the month
    for (let i = 0; i < startDay; i++) {
      days.push(<div key={`empty-${i}`} className="w-8 h-8"></div>);
    }

    // Days of the month
    const selectedValue = value ? parse(value, 'yyyy-MM-dd', new Date()) : null;
    const today = new Date();

    for (let day = 1; day <= daysInMonth; day++) {
      const currentDate = new Date(year, month, day);
      const isSelected = selectedValue && 
        selectedValue.getDate() === day && 
        selectedValue.getMonth() === month && 
        selectedValue.getFullYear() === year;
      const isToday = 
        today.getDate() === day && 
        today.getMonth() === month && 
        today.getFullYear() === year;

      // Check min/max constraints
      let isDisabled = false;
      if (min) {
        const minDate = parse(min, 'yyyy-MM-dd', new Date());
        if (isValid(minDate) && currentDate < minDate) isDisabled = true;
      }
      if (max) {
        const maxDate = parse(max, 'yyyy-MM-dd', new Date());
        if (isValid(maxDate) && currentDate > maxDate) isDisabled = true;
      }

      days.push(
        <button
          key={day}
          type="button"
          disabled={isDisabled}
          onClick={() => handleDateSelect(day)}
          className={`
            w-8 h-8 rounded-full text-sm font-medium transition-all duration-150
            ${isSelected 
              ? 'bg-primary-600 text-white shadow-md' 
              : isToday 
                ? 'bg-primary-100 text-primary-700 border border-primary-300' 
                : 'text-gray-700 hover:bg-gray-100'
            }
            ${isDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  const formattedDisplayValue = value 
    ? format(parse(value, 'yyyy-MM-dd', new Date()), 'd MMMM yyyy', { locale: ro })
    : '';

  return (
    <div ref={containerRef} className="relative">
      {/* Input field */}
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
          {formattedDisplayValue || placeholder}
        </span>
        <div className="flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              title="Șterge data"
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
      />      {/* Calendar dropdown */}
      {isOpen && (
        <div className="absolute z-50 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl p-3 min-w-[300px]">
          {/* Header with navigation */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigateYear(-1)}
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                title="Anul anterior"
              >
                <i className="fas fa-angle-double-left text-xs"></i>
              </button>
              <button
                type="button"
                onClick={() => navigateMonth(-1)}
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                title="Luna anterioară"
              >
                <i className="fas fa-angle-left text-xs"></i>
              </button>
            </div>

            {/* Clickable Month/Year - opens pickers */}
            <div className="flex items-center gap-2">
              {/* Month Selector */}
              {showMonthPicker ? (
                <select
                  value={displayDate.getMonth()}
                  onChange={(e) => {
                    const newDate = new Date(displayDate);
                    newDate.setMonth(parseInt(e.target.value));
                    setDisplayDate(newDate);
                    setShowMonthPicker(false);
                  }}
                  onBlur={() => setShowMonthPicker(false)}
                  autoFocus
                  className="text-sm font-semibold text-gray-800 border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-primary-500"
                >
                  {months.map((month, idx) => (
                    <option key={idx} value={idx}>{month}</option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => { setShowMonthPicker(true); setShowYearPicker(false); }}
                  className="font-semibold text-gray-800 text-sm hover:text-primary-600 hover:underline"
                  title="Click pentru a selecta luna"
                >
                  {months[displayDate.getMonth()]}
                </button>
              )}
              
              {/* Year Selector */}
              {showYearPicker ? (
                <select
                  value={displayDate.getFullYear()}
                  onChange={(e) => {
                    const newDate = new Date(displayDate);
                    newDate.setFullYear(parseInt(e.target.value));
                    setDisplayDate(newDate);
                    setShowYearPicker(false);
                  }}
                  onBlur={() => setShowYearPicker(false)}
                  autoFocus
                  className="text-sm font-semibold text-gray-800 border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-primary-500"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => { setShowYearPicker(true); setShowMonthPicker(false); }}
                  className="font-semibold text-gray-800 text-sm hover:text-primary-600 hover:underline"
                  title="Click pentru a selecta anul"
                >
                  {displayDate.getFullYear()}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigateMonth(1)}
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                title="Luna următoare"
              >
                <i className="fas fa-angle-right text-xs"></i>
              </button>
              <button
                type="button"
                onClick={() => navigateYear(1)}
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                title="Anul următor"
              >
                <i className="fas fa-angle-double-right text-xs"></i>
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map(day => (
              <div key={day} className="w-8 h-6 flex items-center justify-center text-xs font-medium text-gray-500">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar days */}
          <div className="grid grid-cols-7 gap-1">
            {renderCalendar()}
          </div>

          {/* Quick actions */}
          <div className="mt-3 pt-2 border-t border-gray-100 flex justify-between">
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                setDisplayDate(today);
                handleDateSelect(today.getDate());
              }}
              className="text-xs text-primary-600 hover:text-primary-700 font-medium"
            >
              Astăzi
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Închide
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DateInput;
