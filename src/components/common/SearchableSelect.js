import React, { useState, useRef, useEffect } from 'react';

/**
 * SearchableSelect - Dropdown cu funcționalitate de căutare
 * Permite utilizatorului să caute și să selecteze dintr-o listă mare de opțiuni
 */
const SearchableSelect = ({ 
  name,
  value, 
  onChange, 
  options = [], 
  placeholder = "Selectează...",
  emptyMessage = "Toate opțiunile",
  className = "",
  label = "",
  icon = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  // Normalizare text pentru căutare (elimină diacritice)
  const normalizeText = (text) => {
    if (!text) return '';
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ă/g, 'a')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/ș/g, 's')
      .replace(/ț/g, 't');
  };

  // Helper pentru a obține value și label din option (suportă string sau {value, label})
  const getOptionValue = (option) => {
    if (typeof option === 'object' && option !== null) {
      return option.value;
    }
    return option;
  };

  const getOptionLabel = (option) => {
    if (typeof option === 'object' && option !== null) {
      return option.label || option.value;
    }
    return option;
  };
  // Helper pentru compararea valorilor (suportă atât string cât și number)
  const valuesMatch = (val1, val2) => {
    if (val1 === val2) return true;
    // Convert to string for comparison if types differ
    return String(val1) === String(val2);
  };

  // Filtrare și sortare opțiuni bazată pe search term
  const filteredOptions = React.useMemo(() => {
    if (!searchTerm) return options;
    
    const normalizedSearch = normalizeText(searchTerm);
    
    // Filtrează opțiunile care conțin termenul de căutare
    const filtered = options.filter(option => {
      const optionLabel = getOptionLabel(option);
      const normalizedOption = normalizeText(optionLabel);
      return normalizedOption.includes(normalizedSearch);
    });
    
    // Sortează rezultatele: cele care încep cu termenul căutat apar primele
    return filtered.sort((a, b) => {
      const labelA = normalizeText(getOptionLabel(a));
      const labelB = normalizeText(getOptionLabel(b));
      
      const startsWithA = labelA.startsWith(normalizedSearch);
      const startsWithB = labelB.startsWith(normalizedSearch);
      
      // Dacă una începe cu termenul și alta nu, pune prima care începe cu termenul
      if (startsWithA && !startsWithB) return -1;
      if (!startsWithA && startsWithB) return 1;
      
      // Dacă ambele încep sau nu încep cu termenul, sortează alfabetic
      return labelA.localeCompare(labelB);
    });
  }, [options, searchTerm]);

  // Găsește label-ul opțiunii selectate
  const selectedLabel = value 
    ? (options.find(opt => valuesMatch(getOptionValue(opt), value)) 
        ? getOptionLabel(options.find(opt => valuesMatch(getOptionValue(opt), value)))
        : value)
    : '';

  // Close dropdown când se face click în afara componentului
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus input când se deschide dropdown-ul
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Scroll la opțiunea highlighted
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const highlightedElement = listRef.current.children[highlightedIndex];
      if (highlightedElement) {
        highlightedElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);
  const handleSelect = (option) => {
    const optionValue = getOptionValue(option);
    onChange({
      target: {
        name,
        value: optionValue
      }
    });
    setIsOpen(false);
    setSearchTerm('');
    setHighlightedIndex(-1);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange({
      target: {
        name,
        value: ''
      }
    });
    setSearchTerm('');
  };

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < filteredOptions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          handleSelect(filteredOptions[highlightedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSearchTerm('');
        setHighlightedIndex(-1);
        break;
      default:
        break;
    }
  };
  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="block text-left text-xs font-medium text-gray-700 mb-1">
          {icon && <i className={`${icon} mr-1 text-gray-500`}></i>}
          {label}
        </label>
      )}      {/* Select Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full text-left text-sm border border-gray-300 rounded-md px-3 py-2 bg-white shadow-sm hover:shadow-md hover:border-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 flex items-center justify-between transition-all ${className}`}
      >
        <span className={value ? 'text-gray-900' : 'text-gray-500'}>
          {selectedLabel || emptyMessage}
        </span>
        <div className="flex items-center gap-1">
          {value && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleClear(e);
                }
              }}
              className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
            >
              <i className="fas fa-times text-xs"></i>
            </span>
          )}
          <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'} text-gray-400 text-xs`}></i>
        </div>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg flex flex-col" style={{ maxHeight: '320px' }}>
          {/* Search Input - Fixed at top */}
          <div className="p-2 border-b border-gray-200 bg-white flex-shrink-0">
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setHighlightedIndex(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder={`Caută ${placeholder.toLowerCase()}...`}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-primary-500 focus:border-primary-500 pl-8"
              />
              <i className="fas fa-search absolute left-2.5 top-2.5 text-gray-400 text-xs"></i>
            </div>
          </div>

          {/* Options List - Scrollable */}
          <div 
            ref={listRef} 
            className="flex-1 overflow-y-auto overscroll-contain"
            style={{ maxHeight: '260px' }}
          >
            {/* Empty option */}
            <button
              type="button"
              onClick={() => handleSelect('')}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-primary-50 ${
                !value ? 'bg-primary-100 font-medium' : ''
              }`}
            >
              {emptyMessage}
            </button>
            
            {/* Filtered options */}
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => {
                const optionValue = getOptionValue(option);
                const optionLabel = getOptionLabel(option);
                const isSelected = valuesMatch(value, optionValue);
                return (
                  <button
                    key={`${optionValue}-${index}`}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                      isSelected 
                        ? 'bg-primary-100 font-medium text-primary-700' 
                        : highlightedIndex === index
                        ? 'bg-primary-50'
                        : 'hover:bg-gray-50'
                    }`}
                    onMouseEnter={() => setHighlightedIndex(index)}
                  >
                    {optionLabel}
                    {isSelected && (
                      <i className="fas fa-check ml-2 text-primary-600"></i>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-2 text-sm text-gray-500 italic">
                Nu s-au găsit rezultate
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
