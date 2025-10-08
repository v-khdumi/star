import React, { useState, useEffect, useRef } from 'react';
import apiAdapter from '../../services/apiAdapter';

const InstitutionsDropdown = ({
  label = "Instituții",
  name = "institutions",
  value = [], // Array of selected institution IDs
  onChange = () => {},
  placeholder = "Selectează instituții...",
  error = null,
  compact = false,
  required = false,
  maxSelections = null, // Limit the number of selections
  disabled = false,
  // New props for institution creation functionality
  showCreateButton = false,
  canCreateNew = false,
  createButtonText = "Adaugă instituție nouă",
  onCreateNew = null, // Callback when user wants to create new institution
  onRefreshOptions = null // Callback to refresh institutions list
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [availableInstitutions, setAvailableInstitutions] = useState([]);
  const [selectedInstitutions, setSelectedInstitutions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Initialize selected institutions from value prop
  useEffect(() => {
    if (Array.isArray(value) && value.length > 0) {
      const institutionIds = value.map(id => parseInt(id));
      const institutionsToSet = availableInstitutions.filter(institution => institutionIds.includes(institution.id));
      setSelectedInstitutions(institutionsToSet);
    } else {
      setSelectedInstitutions([]);
    }
  }, [value, availableInstitutions]);

  // Fetch institutions from API
  const fetchInstitutions = async (searchQuery = '', pageNum = 1, isNewSearch = false) => {
    setLoading(true);
    try {
      const response = await apiAdapter.getInstitutions({
        name: searchQuery.trim(),
        page: pageNum,
        limit: 100,
        sort: 'name',
        order: 'asc'
      });

      if (response.success && response.data) {
        console.log('🔍 Raw institutions API response:', response.data.slice(0, 2));
        
        const institutions = response.data.map(institution => {
          console.log(`🔥 Processing institution ${institution.id}:`, {
            id: institution.id,
            name: institution.name,
            city: institution.city,
            type: institution.type,
            fullInstitution: institution
          });
          
          return {
            id: institution.id,
            name: institution.name || '',
            city: institution.city || '',
            type: institution.type || '',
            display_name: institution.name || `Instituție #${institution.id}`
          };
        });

        console.log('🔍 Processed institutions data:', institutions.slice(0, 2));

        if (isNewSearch || pageNum === 1) {
          setAvailableInstitutions(institutions);
        } else {
          setAvailableInstitutions(prev => [...prev, ...institutions]);
        }

        setHasMore(institutions.length === 100);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Error fetching institutions:', error);
    }
    setLoading(false);
  };

  // Initial fetch
  useEffect(() => {
    fetchInstitutions('', 1, true);
  }, []);

  // Search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== '') {
        fetchInstitutions(searchTerm, 1, true);
      } else {
        fetchInstitutions('', 1, true);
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

  // Handle institution selection
  const handleInstitutionSelect = (institution) => {
    if (disabled) return;

    const isSelected = selectedInstitutions.find(i => i.id === institution.id);
    let newSelected;

    if (isSelected) {
      newSelected = selectedInstitutions.filter(i => i.id !== institution.id);
    } else {
      if (maxSelections && selectedInstitutions.length >= maxSelections) {
        return;
      }
      newSelected = [...selectedInstitutions, institution];
    }

    setSelectedInstitutions(newSelected);
    setSearchTerm('');
    
    // Update parent component
    const selectedIds = newSelected.map(i => i.id);
    onChange({
      target: {
        name,
        value: selectedIds
      }
    });
  };

  // Remove selected institution
  const handleRemoveInstitution = (institutionId) => {
    if (disabled) return;

    const newSelected = selectedInstitutions.filter(i => i.id !== institutionId);
    setSelectedInstitutions(newSelected);
    
    // Update parent component
    const selectedIds = newSelected.map(i => i.id);
    onChange({
      target: {
        name,
        value: selectedIds
      }
    });
  };

  // Load more institutions
  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchInstitutions(searchTerm, page + 1, false);
    }
  };

  // Handle create institution button click
  const handleCreateInstitution = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (onCreateNew) {
      const institutionData = {
        name: searchTerm.trim(),
        fullSearchQuery: searchTerm.trim()
      };
      
      onCreateNew(institutionData);
      setIsOpen(false);
    }
  };

  // Handle plus button click
  const handlePlusClick = () => {
    if (onCreateNew) {
      const institutionData = {
        name: '',
        fullSearchQuery: ''
      };
      
      onCreateNew(institutionData);
    }
  };

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const displayPlaceholder = maxSelections && selectedInstitutions.length >= maxSelections 
    ? `Limită atinsă (${maxSelections} instituții max)`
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
            disabled={disabled || (maxSelections && selectedInstitutions.length >= maxSelections)}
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

        {/* Selected institutions display */}
        {selectedInstitutions.length > 0 && (
          <div className="mt-1">
            <div className={`${compact ? 'text-xs' : 'text-sm'} text-gray-600`}>
              {selectedInstitutions.map((institution, index) => (
                <span key={institution.id} className="inline-flex items-center">
                  {institution.display_name}
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemoveInstitution(institution.id)}
                      className="ml-1 text-red-500 hover:text-red-700 text-sm"
                      title="Elimină instituția"
                    >
                      ×
                    </button>
                  )}
                  {index < selectedInstitutions.length - 1 && <span className="mx-2 text-gray-400">•</span>}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Dropdown list */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
            {loading && availableInstitutions.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500 text-center">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se încarcă instituțiile...
              </div>
            ) : availableInstitutions.length === 0 ? (
              <div className="px-3 py-2">
                <div className={`text-gray-500 mb-2 ${compact ? 'text-xs' : 'text-sm'} text-center`}>
                  Nu s-au găsit instituții{searchTerm.trim() && ` pentru "${searchTerm.trim()}"`}
                </div>
                {showCreateButton && canCreateNew && searchTerm.trim() && (
                  <button
                    type="button"
                    onMouseDown={handleCreateInstitution}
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
                {availableInstitutions.map((institution) => {
                  const isSelected = selectedInstitutions.find(i => i.id === institution.id);
                  const isDisabled = maxSelections && !isSelected && selectedInstitutions.length >= maxSelections;
                  
                  return (
                    <div
                      key={institution.id}
                      onClick={() => !isDisabled && handleInstitutionSelect(institution)}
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
                              {institution.display_name}
                            </span>
                            {institution.city && (
                              <span className="text-xs text-gray-500 truncate flex-shrink-0">
                                - {institution.city}
                              </span>
                            )}
                            {institution.type && (
                              <span className="text-xs text-gray-400 truncate flex-shrink-0">
                                ({institution.type})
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
                        'Încarcă mai multe instituții'
                      )}
                    </button>
                  </div>
                )}

                {/* Show create button at bottom if searching and no results */}
                {showCreateButton && canCreateNew && searchTerm.trim() && availableInstitutions.length > 0 && (
                  <div className="px-3 py-2 border-t">
                    <button
                      type="button"
                      onMouseDown={handleCreateInstitution}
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

export default InstitutionsDropdown;
