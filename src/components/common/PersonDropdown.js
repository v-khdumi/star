import React, { useState, useEffect, useRef, useCallback } from 'react';
import apiAdapter from '../../services/apiAdapter';

/**
 * PersonDropdown - A searchable dropdown component for person selection
 * with option to open person form in modal if person doesn't exist
 */
const PersonDropdown = ({
  label = "Selectează persoana",
  name,
  value = '',
  onChange,
  onPersonSelect,
  placeholder = "Caută persoană...",
  error,
  required = false,
  compact = false,
  className = '',
  disabled = false,
  showCreateButton = true,
  createButtonText = "Adaugă persoană nouă",
  allowClear = true,
  maxItems = 10,
  textSizeOverride,
  labelSizeOverride,
  // New props for modal system
  onCreateNew, // Callback when user wants to create new person
  onRefreshOptions, // Callback to refresh persons list
  canCreateNew = true // Whether to show create button
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [selectedPerson, setSelectedPerson] = useState(null);
    // Pagination state
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 20; // Load 20 persons at a time
  
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);
  const searchTimeoutRef = useRef(null);  const blurTimeoutRef = useRef(null);
  
  // Load all persons when component mounts - ONLY ONCE
  useEffect(() => {
    if (!value && !initialLoadDoneRef.current) {
      initialLoadDoneRef.current = true;
      loadAllPersons();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount
    // Find selected person based on value and update display
  useEffect(() => {
    if (value && persons.length > 0) {
      const person = persons.find(p => 
        p.id === value || 
        p.id === parseInt(value) || 
        `${p.first_name || p.firstName} ${p.last_name || p.lastName}`.trim() === value
      );
      if (person) {
        setSelectedPerson(person);
        setSearchQuery(`${person.first_name || person.firstName} ${person.last_name || person.lastName}`.trim());
      }
    } else if (!value && searchQuery && !isOpen) {
      // Clear the search query if no value is selected and dropdown is closed
      setSelectedPerson(null);
      setSearchQuery('');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, persons]); // isOpen and searchQuery intentionally excluded to prevent loops  // Ref to track if initial load has been done
  const initialLoadDoneRef = useRef(false);
  const currentOffsetRef = useRef(0);
  
  // Load persons with pagination support
  const loadAllPersons = useCallback(async (reset = true) => {
    if (reset) {
      setLoading(true);
      currentOffsetRef.current = 0;
    } else {
      setLoadingMore(true);
    }
    
    const currentOffset = reset ? 0 : currentOffsetRef.current;
    
    try {
      const response = await apiAdapter.searchPersons('', { 
        limit: PAGE_SIZE, 
        offset: currentOffset 
      });
      const personsData = Array.isArray(response) ? response : response.data || [];
      const total = response.total || response.totalCount || personsData.length + currentOffset + 1;
      
      const formattedPersons = personsData.map(person => ({
        id: person.id,
        firstName: person.first_name || person.firstName || '',
        lastName: person.last_name || person.lastName || '',
        profession: person.profession || '',
        institution: person.institution_name || person.institution || '',
        imageUrl: person.image_url || person.imageUrl || '',
        first_name: person.first_name || person.firstName || '',
        last_name: person.last_name || person.lastName || ''
      }));
        if (reset) {
        setPersons(formattedPersons);
        currentOffsetRef.current = PAGE_SIZE;
      } else {
        setPersons(prev => [...prev, ...formattedPersons]);
        currentOffsetRef.current += PAGE_SIZE;
      }
      
      setTotalCount(total);
      setHasMore(personsData.length === PAGE_SIZE);
    } catch (error) {
      console.error('Error loading persons:', error);
      if (reset) setPersons([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [PAGE_SIZE]); // Remove offset dependency - use ref instead

  // Load more persons (pagination)
  const loadMorePersons = useCallback(() => {
    if (!loadingMore && hasMore && !searchQuery.trim()) {
      loadAllPersons(false);
    }
  }, [loadingMore, hasMore, searchQuery, loadAllPersons]);  // Search persons with debouncing
  const searchPersons = useCallback(async (query, options = {}) => {
    if (!query || query.length < 2) {
      loadAllPersons();
      return;
    }

    setLoading(true);
    // Reset pagination when searching
    currentOffsetRef.current = 0;
    setHasMore(false);
    
    try {
      const response = await apiAdapter.searchPersons(query, options);
      const personsData = Array.isArray(response) ? response : response.data || [];
      const total = response.total || personsData.length;
      
      const formattedPersons = personsData.slice(0, maxItems).map(person => ({
        id: person.id,
        firstName: person.first_name || person.firstName || '',
        lastName: person.last_name || person.lastName || '',
        profession: person.profession || '',
        institution: person.institution_name || person.institution || '',
        imageUrl: person.image_url || person.imageUrl || '',
        first_name: person.first_name || person.firstName || '',
        last_name: person.last_name || person.lastName || ''
      }));

      setPersons(formattedPersons);
      setTotalCount(total);
    } catch (error) {
      console.error('Error searching persons:', error);
      loadAllPersons();
    } finally {
      setLoading(false);
    }
  }, [maxItems, loadAllPersons]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
      }
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };
  }, []);

  // Handle search input change
  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setSearchQuery(newValue);
    setIsOpen(true);
    setHighlightedIndex(-1);
    
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = null;
    }
    
    // Clear selection when user starts typing (unless they're editing the selected person's name)
    if (selectedPerson && newValue !== `${selectedPerson.firstName || selectedPerson.first_name} ${selectedPerson.lastName || selectedPerson.last_name}`.trim()) {
      setSelectedPerson(null);
      if (onChange) {
        onChange({ target: { name, value: '' } });
      }
      if (onPersonSelect) {
        onPersonSelect(null);
      }
    }
    
    // Start search with debounce
    searchTimeoutRef.current = setTimeout(() => {
      if (newValue.trim() === '') {
        loadAllPersons();
      } else if (newValue.trim().length >= 2) {
        searchPersons(newValue.trim());
      } else {
        setPersons([]); // Clear results for single character
      }
      searchTimeoutRef.current = null;
    }, 300); // Faster debounce for better UX
  };

  // Handle person selection
  const handlePersonSelect = (person) => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    
    setIsOpen(false);
    setSearchQuery(`${person.firstName || person.first_name} ${person.lastName || person.last_name}`.trim());
    setHighlightedIndex(-1);
    setSelectedPerson(person);
    
    if (onChange) {
      onChange({ target: { name, value: person.id } });
    }
    if (onPersonSelect) {
      onPersonSelect(person);
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < persons.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev > 0 ? prev - 1 : persons.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && persons[highlightedIndex]) {
          handlePersonSelect(persons[highlightedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      default:
        break;
    }
  };

  // Handle focus
  const handleFocus = () => {
    setIsOpen(true);
    
    // Load persons if we don't have any and there's no search query
    if (persons.length === 0 && !searchQuery.trim()) {
      loadAllPersons();
    }
  };

  // Handle blur with proper timing for create button
  const handleBlur = (e) => {
    if (dropdownRef.current && e.relatedTarget && dropdownRef.current.contains(e.relatedTarget)) {
      return;
    }
    
    blurTimeoutRef.current = setTimeout(() => {
      const activeElement = document.activeElement;
      if (dropdownRef.current && dropdownRef.current.contains(activeElement)) {
        return;
      }
      
      setIsOpen(false);
      setHighlightedIndex(-1);
      blurTimeoutRef.current = null;
    }, 200);
  };

  // Handle clear selection
  const handleClear = () => {
    setSearchQuery('');
    setSelectedPerson(null);
    setIsOpen(false);
    
    if (onChange) {
      onChange({ target: { name, value: '' } });
    }
    if (onPersonSelect) {
      onPersonSelect(null);
    }
    
    // Load all persons again
    setTimeout(() => {
      loadAllPersons();
    }, 100);
    
    inputRef.current?.focus();
  };

  // Handle create new person
  const handleCreatePerson = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    
    if (onCreateNew) {
      const searchTerms = searchQuery.trim().split(' ');
      const firstName = searchTerms[0] || '';
      const lastName = searchTerms.slice(1).join(' ') || '';
      
      const personData = {
        firstName,
        lastName,
        fullSearchQuery: searchQuery.trim()
      };
      
      onCreateNew(personData);
      
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  // Handle plus button click
  const handlePlusClick = () => {
    if (onCreateNew) {
      const personData = {
        firstName: '',
        lastName: '',
        fullSearchQuery: ''
      };
      
      onCreateNew(personData);
    }
  };
  // Refresh options when callback is provided
  const handleRefreshOptions = useCallback(() => {
    // Don't call onRefreshOptions here to avoid infinite loops
    // The parent should handle its own refresh logic
    
    if (searchQuery.trim() && searchQuery.length >= 2) {
      searchPersons(searchQuery.trim());
    } else {
      loadAllPersons();
    }
  }, [searchQuery, searchPersons, loadAllPersons]);

  // Expose refresh function to parent
  useEffect(() => {
    if (name) {
      window[`personDropdownRefresh_${name}`] = handleRefreshOptions;
    }
    
    return () => {
      if (window[`personDropdownRefresh_${name}`]) {
        delete window[`personDropdownRefresh_${name}`];
      }
    };
  }, [name, handleRefreshOptions]);

  // Click outside handler
  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        if (blurTimeoutRef.current) {
          clearTimeout(blurTimeoutRef.current);
          blurTimeoutRef.current = null;
        }
        
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleDocumentClick, true);
      document.addEventListener('click', handleDocumentClick, true);
    }

    return () => {
      document.removeEventListener('mousedown', handleDocumentClick, true);
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [isOpen]);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Label */}
      {label && (
        <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || (compact ? 'text-xs' : 'text-sm')}`}>
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        {/* Search input - ALWAYS visible, no select mode */}
        <input
          ref={inputRef}
          type="text"
          name={name}
          value={searchQuery}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}          placeholder={placeholder}
          disabled={disabled}
          className={`
            w-full border border-gray-300 rounded-md bg-white shadow-sm hover:shadow-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent transition-all
            ${textSizeOverride ? `py-1.5 px-2 ${textSizeOverride}` : (compact ? 'py-1.5 px-2 text-xs' : 'py-2 px-3 text-sm')}
            ${error ? 'border-red-500 ring-red-100' : ''}
            ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}
            pr-16
          `}
        />

        {/* Right side buttons */}
        <div className="absolute inset-y-0 right-0 flex items-center">
          {/* Clear button */}
          {searchQuery && allowClear && !loading && (
            <button
              type="button"
              onClick={handleClear}
              className="text-gray-400 hover:text-gray-600 focus:outline-none mr-1 p-1"
              title="Șterge"
            >
              <i className="fas fa-times text-xs"></i>
            </button>
          )}
          
          {/* Plus button */}
          {showCreateButton && canCreateNew && !disabled && (
            <button
              type="button"
              onClick={handlePlusClick}
              className="text-blue-600 hover:text-blue-800 focus:outline-none mr-2 p-1"
              title={createButtonText}
            >
              <i className="fas fa-plus-circle text-xs"></i>
            </button>
          )}

          {/* Loading indicator */}
          {loading && (
            <div className="mr-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
            </div>
          )}
        </div>
      </div>      {/* Search Results Dropdown */}
      {isOpen && (
        <div 
          className="absolute z-[100] w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto"
          onMouseDown={(e) => {
            e.preventDefault();
          }}
        >
          {loading ? (
            <div className="px-3 py-2 text-sm text-gray-500 flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mr-2"></div>
              Se caută...
            </div>
          ) : persons.length > 0 ? (
            <>
              {persons.map((person, index) => (
                <div
                  key={person.id}
                  className={`
                    px-3 py-2 cursor-pointer border-b border-gray-100 last:border-b-0
                    ${index === highlightedIndex ? 'bg-blue-50' : 'hover:bg-gray-50'}
                    ${compact ? 'text-xs' : 'text-sm'}
                  `}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handlePersonSelect(person);
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handlePersonSelect(person);
                  }}
                  onMouseEnter={() => {
                    setHighlightedIndex(index);
                  }}
                >
                  <div className="flex items-center space-x-2">
                    {/* Person avatar */}
                    <div className="flex-shrink-0 w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                      {person.imageUrl ? (
                        <img 
                          src={person.imageUrl} 
                          alt=""
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-full h-full flex items-center justify-center ${person.imageUrl ? 'hidden' : ''}`}>
                        <i className="fas fa-user text-gray-400 text-xs"></i>
                      </div>
                    </div>
                    
                    {/* Person info */}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 truncate">
                        {person.firstName || person.first_name} {person.lastName || person.last_name}
                      </div>
                      {(person.profession || person.institution) && (
                        <div className="text-xs text-gray-500 truncate">
                          {[person.profession, person.institution].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
                {/* Create new person button WHEN THERE ARE RESULTS */}
              {showCreateButton && canCreateNew && searchQuery.trim() && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    onMouseDown={handleCreatePerson}
                    className={`
                      w-full px-3 py-2 text-left hover:bg-blue-50 text-blue-600 font-medium transition-colors
                      ${compact ? 'text-xs' : 'text-sm'}
                    `}
                  >
                    <i className="fas fa-plus mr-2"></i>
                    {createButtonText}: "{searchQuery.trim()}"
                  </button>
                </div>
              )}
              
              {/* Load More button - only when not searching */}
              {hasMore && !searchQuery.trim() && (
                <div className="border-t border-gray-200">
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      loadMorePersons();
                    }}
                    disabled={loadingMore}
                    className={`
                      w-full px-3 py-2 text-center hover:bg-gray-100 text-gray-600 font-medium transition-colors
                      ${compact ? 'text-xs' : 'text-sm'}
                      ${loadingMore ? 'cursor-wait' : 'cursor-pointer'}
                    `}
                  >                    {loadingMore ? (
                      <>
                        <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-gray-500 mr-2"></div>
                        Se încarcă...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-chevron-down mr-2"></i>
                        Încarcă mai multe ({persons.length} din {totalCount} afișate)
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          ) : searchQuery.length >= 2 ? (
            /* NO RESULTS FOUND */
            <div className="px-3 py-2">
              <div className={`text-gray-500 mb-2 ${compact ? 'text-xs' : 'text-sm'}`}>
                Nu s-au găsit persoane pentru "{searchQuery}"
              </div>
              {showCreateButton && canCreateNew && (
                <button
                  type="button"
                  onMouseDown={handleCreatePerson}
                  className={`
                    w-full px-2 py-1 text-left bg-blue-50 hover:bg-blue-100 text-blue-600 font-medium rounded transition-colors
                    ${compact ? 'text-xs' : 'text-sm'}
                  `}
                >
                  <i className="fas fa-plus mr-2"></i>
                  {createButtonText}: "{searchQuery.trim()}"
                </button>
              )}
            </div>
          ) : searchQuery.length > 0 && searchQuery.length < 2 ? (
            /* QUERY TOO SHORT */
            <div className={`px-3 py-2 text-gray-500 ${compact ? 'text-xs' : 'text-sm'}`}>
              Introduceți cel puțin 2 caractere pentru căutare
            </div>
          ) : (
            /* INITIAL STATE - show message when no search query */
            <div className={`px-3 py-2 text-gray-500 ${compact ? 'text-xs' : 'text-sm'}`}>
              Începeți să tastați pentru a căuta persoane
            </div>
          )}
        </div>
      )}

      {/* Error message */}
      {error && (
        <p className={`mt-1 text-red-600 ${compact ? 'text-xs' : 'text-sm'}`}>
          {error}
        </p>
      )}
    </div>
  );
};

export default PersonDropdown;
