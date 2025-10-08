import React, { useState, useEffect, useRef } from 'react';
import apiAdapter from '../../services/apiAdapter';

const PersonsDropdown = ({
  label = "Persoane",
  name = "persons", 
  value = [], // Array of selected person IDs
  onChange = () => {},
  placeholder = "Selectează persoane...",
  error = null,
  compact = false,
  required = false,
  maxSelections = null, // Limit the number of selections
  disabled = false,
  // New props for person creation functionality
  showCreateButton = false,
  canCreateNew = false,
  createButtonText = "Adaugă persoană nouă",
  onCreateNew = null, // Callback when user wants to create new person
  onRefreshOptions = null // Callback to refresh persons list
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [availablePersons, setAvailablePersons] = useState([]);
  const [selectedPersons, setSelectedPersons] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Initialize selected persons from value prop
  useEffect(() => {
    if (Array.isArray(value) && value.length > 0) {
      const personIds = value.map(id => parseInt(id));
      const personsToSet = availablePersons.filter(person => personIds.includes(person.id));
      setSelectedPersons(personsToSet);
    } else {
      setSelectedPersons([]);
    }
  }, [value, availablePersons]);

  // Fetch persons from API
  const fetchPersons = async (searchQuery = '', pageNum = 1, isNewSearch = false) => {
    setLoading(true);
    try {
      const response = await apiAdapter.getPersons({
        search: searchQuery.trim(),
        page: pageNum,
        limit: 100,
        sort: 'last_name',
        order: 'asc'
      });

      if (response.success && response.data) {
        console.log('🔍 Raw persons API response:', response.data.slice(0, 2));
        
        const persons = response.data.map(person => {
          console.log(`🔥 Processing person ${person.id}:`, {
            id: person.id,
            first_name: person.first_name,
            last_name: person.last_name,
            profession: person.profession,
            fullPerson: person
          });
          
          return {
            id: person.id,
            first_name: person.first_name || '',
            last_name: person.last_name || '',
            profession: person.profession || '',
            display_name: `${person.first_name || ''} ${person.last_name || ''}`.trim() || `Persoană #${person.id}`
          };
        });

        console.log('🔍 Processed persons data:', persons.slice(0, 2));

        if (isNewSearch || pageNum === 1) {
          setAvailablePersons(persons);
        } else {
          setAvailablePersons(prev => [...prev, ...persons]);
        }

        setHasMore(persons.length === 100);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Error fetching persons:', error);
    }
    setLoading(false);
  };

  // Initial fetch
  useEffect(() => {
    fetchPersons('', 1, true);
  }, []);

  // Search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== '') {
        fetchPersons(searchTerm, 1, true);
      } else {
        fetchPersons('', 1, true);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle person selection
  const handlePersonSelect = (person) => {
    if (disabled) return;

    const isSelected = selectedPersons.find(p => p.id === person.id);
    let newSelected;

    if (isSelected) {
      newSelected = selectedPersons.filter(p => p.id !== person.id);
    } else {
      if (maxSelections && selectedPersons.length >= maxSelections) {
        return;
      }
      newSelected = [...selectedPersons, person];
    }

    setSelectedPersons(newSelected);
    setSearchTerm('');
    
    // Update parent component
    const selectedIds = newSelected.map(p => p.id);
    onChange({
      target: {
        name,
        value: selectedIds
      }
    });
  };

  // Remove selected person
  const handleRemovePerson = (personId) => {
    if (disabled) return;

    const newSelected = selectedPersons.filter(p => p.id !== personId);
    setSelectedPersons(newSelected);
    
    // Update parent component
    const selectedIds = newSelected.map(p => p.id);
    onChange({
      target: {
        name,
        value: selectedIds
      }
    });
  };

  // Load more persons
  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchPersons(searchTerm, page + 1, false);
    }
  };

  // Handle create person button click
  const handleCreatePerson = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (onCreateNew) {
      const personData = {
        name: searchTerm.trim(),
        fullSearchQuery: searchTerm.trim()
      };
      
      onCreateNew(personData);
      setIsOpen(false);
    }
  };

  // Handle plus button click
  const handlePlusClick = () => {
    if (onCreateNew) {
      const personData = {
        name: '',
        fullSearchQuery: ''
      };
      
      onCreateNew(personData);
    }
  };

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const displayPlaceholder = maxSelections && selectedPersons.length >= maxSelections 
    ? `Limită atinsă (${maxSelections} persoane max)`
    : placeholder;

  return (
    <div>
      {/* Label */}
      <label className={`block ${compact ? 'text-xs' : 'text-sm'} font-medium text-gray-700 mb-1`}>
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      {/* Dropdown container */}
      <div className="relative" ref={dropdownRef}>
        {/* Search input / trigger */}
        <div className="relative">
          <input
            ref={searchInputRef}
            type="text"
            name={name}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => !disabled && setIsOpen(true)}
            placeholder={displayPlaceholder}
            disabled={disabled || (maxSelections && selectedPersons.length >= maxSelections)}
            className={`
              w-full border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent transition-colors
              py-1.5 px-2 text-xs
              ${disabled ? 'bg-gray-50 cursor-not-allowed' : ''}
              ${error ? 'border-red-500 ring-red-100' : ''}
              ${showCreateButton && canCreateNew && !disabled ? 'pr-16' : 'pr-8'}
            `}
          />
          
          <div className="absolute inset-y-0 right-0 flex items-center">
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

            <div className="pointer-events-none mr-2">
              <i className={`fas fa-chevron-down text-gray-400 text-xs transform transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>
            </div>
          </div>
        </div>

        {/* Selected persons display */}
        {selectedPersons.length > 0 && (
          <div className="mt-1">
            <div className={`${compact ? 'text-xs' : 'text-sm'} text-gray-600`}>
              {selectedPersons.map((person, index) => (
                <span key={person.id} className="inline-flex items-center">
                  {person.display_name}
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemovePerson(person.id)}
                      className="ml-1 text-red-500 hover:text-red-700 text-sm"
                      title="Elimină persoana"
                    >
                      ×
                    </button>
                  )}
                  {index < selectedPersons.length - 1 && <span className="mx-2 text-gray-400">•</span>}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Dropdown list */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
            {loading && availablePersons.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500 text-center">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se încarcă persoanele...
              </div>
            ) : availablePersons.length === 0 ? (
              <div className="px-3 py-2">
                <div className={`text-gray-500 mb-2 ${compact ? 'text-xs' : 'text-sm'} text-center`}>
                  Nu s-au găsit persoane{searchTerm.trim() && ` pentru "${searchTerm.trim()}"`}
                </div>
                {showCreateButton && canCreateNew && searchTerm.trim() && (
                  <button
                    type="button"
                    onMouseDown={handleCreatePerson}
                    className={`
                      w-full px-2 py-1 text-left bg-blue-50 hover:bg-blue-100 text-blue-600 font-medium rounded transition-colors
                      ${compact ? 'text-xs' : 'text-sm'}
                    `}
                  >
                    <i className="fas fa-plus mr-2"></i>
                    {createButtonText}: "{searchTerm.trim()}"
                  </button>
                )}
              </div>
            ) : (
              <>
                {availablePersons.map((person) => {
                  const isSelected = selectedPersons.find(p => p.id === person.id);
                  const isDisabled = maxSelections && !isSelected && selectedPersons.length >= maxSelections;
                  
                  return (
                    <div
                      key={person.id}
                      onClick={() => !isDisabled && handlePersonSelect(person)}
                      className={`
                        px-3 py-2 cursor-pointer border-b border-gray-100 last:border-b-0
                        ${isSelected ? 'bg-blue-50 text-blue-900' : 'hover:bg-gray-50'}
                        ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}
                        transition-colors duration-150
                      `}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium truncate">
                              {person.display_name}
                            </span>
                            {person.profession && (
                              <span className="text-xs text-gray-500 truncate flex-shrink-0">
                                - {person.profession}
                              </span>
                            )}
                          </div>
                        </div>
                        {isSelected && (
                          <i className="fas fa-check text-blue-600 ml-2 flex-shrink-0"></i>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Load more button */}
                {hasMore && (
                  <div className="px-3 py-2 border-t">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loading}
                      className={`
                        w-full px-2 py-1 text-center bg-gray-50 hover:bg-gray-100 text-gray-600 rounded transition-colors
                        ${compact ? 'text-xs' : 'text-sm'}
                        ${loading ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                    >
                      {loading ? (
                        <>
                          <i className="fas fa-spinner fa-spin mr-2"></i>
                          Se încarcă...
                        </>
                      ) : (
                        'Încarcă mai multe persoane'
                      )}
                    </button>
                  </div>
                )}

                {/* Show create button at bottom if searching and no results */}
                {showCreateButton && canCreateNew && searchTerm.trim() && availablePersons.length > 0 && (
                  <div className="px-3 py-2 border-t">
                    <button
                      type="button"
                      onMouseDown={handleCreatePerson}
                      className={`
                        w-full px-2 py-1 text-left bg-blue-50 hover:bg-blue-100 text-blue-600 font-medium rounded transition-colors
                        ${compact ? 'text-xs' : 'text-sm'}
                      `}
                    >
                      <i className="fas fa-plus mr-2"></i>
                      {createButtonText}: "{searchTerm.trim()}"
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Error display */}
      {error && (
        <div className={`mt-1 ${compact ? 'text-xs' : 'text-sm'} text-red-600`}>
          {error}
        </div>
      )}
    </div>
  );
};

export default PersonsDropdown;
