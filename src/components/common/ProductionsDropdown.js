import React, { useState, useEffect, useRef } from 'react';
import apiAdapter from '../../services/apiAdapter';

const ProductionsDropdown = ({
  label = "Spectacole",
  name = "productions",
  value = [], // Array of selected production IDs
  onChange = () => {},
  placeholder = "Selectează spectacole...",
  error = null,
  compact = false,
  required = false,
  maxSelections = null, // Limit the number of selections
  disabled = false,
  // New props for production creation functionality
  showCreateButton = false,
  canCreateNew = false,
  createButtonText = "Adaugă spectacol nou",
  onCreateNew = null, // Callback when user wants to create new production
  onRefreshOptions = null // Callback to refresh productions list
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [availableProductions, setAvailableProductions] = useState([]);
  const [selectedProductions, setSelectedProductions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Initialize selected productions from value prop
  useEffect(() => {
    if (Array.isArray(value) && value.length > 0) {
      const productionIds = value.map(id => parseInt(id));
      const productionsToSet = availableProductions.filter(production => productionIds.includes(production.id));
      setSelectedProductions(productionsToSet);
    } else {
      setSelectedProductions([]);
    }
  }, [value, availableProductions]);

  // Fetch productions from API
  const fetchProductions = async (searchQuery = '', pageNum = 1, isNewSearch = false) => {
    setLoading(true);
    try {
      const response = await apiAdapter.getProductions({
        title: searchQuery.trim(),
        page: pageNum,
        limit: 100,
        sort: 'title',
        order: 'asc'
      });

      if (response.success && response.data) {
        console.log('🔍 Raw productions API response:', response.data.slice(0, 2));
        
        const productions = response.data.map(production => {
          console.log(`🔥 Processing production ${production.id}:`, {
            id: production.id,
            title: production.title,
            institution: production.institution,
            year: production.year,
            fullProduction: production
          });
          
          return {
            id: production.id,
            title: production.title || production.name,
            institution: production.institution || production.institution_name,
            year: production.year || production.premiere_year,
            display_name: production.title || production.name
          };
        });

        console.log('🔍 Processed productions data:', productions.slice(0, 2));

        if (isNewSearch || pageNum === 1) {
          setAvailableProductions(productions);
        } else {
          setAvailableProductions(prev => [...prev, ...productions]);
        }

        setHasMore(productions.length === 100);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Error fetching productions:', error);
    }
    setLoading(false);
  };

  // Initial fetch
  useEffect(() => {
    fetchProductions('', 1, true);
  }, []);

  // Search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== '') {
        fetchProductions(searchTerm, 1, true);
      } else {
        fetchProductions('', 1, true);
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

  // Handle production selection
  const handleProductionSelect = (production) => {
    if (disabled) return;

    const isSelected = selectedProductions.find(p => p.id === production.id);
    let newSelected;

    if (isSelected) {
      newSelected = selectedProductions.filter(p => p.id !== production.id);
    } else {
      if (maxSelections && selectedProductions.length >= maxSelections) {
        return;
      }
      newSelected = [...selectedProductions, production];
    }

    setSelectedProductions(newSelected);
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

  // Remove selected production
  const handleRemoveProduction = (productionId) => {
    if (disabled) return;

    const newSelected = selectedProductions.filter(p => p.id !== productionId);
    setSelectedProductions(newSelected);
    
    // Update parent component
    const selectedIds = newSelected.map(p => p.id);
    onChange({
      target: {
        name,
        value: selectedIds
      }
    });
  };

  // Load more productions
  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchProductions(searchTerm, page + 1, false);
    }
  };

  // Handle create production button click
  const handleCreateProduction = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (onCreateNew) {
      const productionData = {
        title: searchTerm.trim(),
        fullSearchQuery: searchTerm.trim()
      };
      
      onCreateNew(productionData);
      setIsOpen(false);
    }
  };

  // Handle plus button click
  const handlePlusClick = () => {
    if (onCreateNew) {
      const productionData = {
        title: '',
        fullSearchQuery: ''
      };
      
      onCreateNew(productionData);
    }
  };

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const displayPlaceholder = maxSelections && selectedProductions.length >= maxSelections 
    ? `Limită atinsă (${maxSelections} spectacole max)`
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
            disabled={disabled || (maxSelections && selectedProductions.length >= maxSelections)}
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

        {/* Selected productions display */}
        {selectedProductions.length > 0 && (
          <div className="mt-1">
            <div className={`${compact ? 'text-xs' : 'text-sm'} text-gray-600`}>
              {selectedProductions.map((production, index) => (
                <span key={production.id} className="inline-flex items-center">
                  {production.display_name}
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemoveProduction(production.id)}
                      className="ml-1 text-red-500 hover:text-red-700 text-sm"
                      title="Elimină spectacolul"
                    >
                      ×
                    </button>
                  )}
                  {index < selectedProductions.length - 1 && <span className="mx-2 text-gray-400">•</span>}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Dropdown list */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
            {loading && availableProductions.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500 text-center">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se încarcă spectacolele...
              </div>
            ) : availableProductions.length === 0 ? (
              <div className="px-3 py-2">
                <div className={`text-gray-500 mb-2 ${compact ? 'text-xs' : 'text-sm'} text-center`}>
                  Nu s-au găsit spectacole{searchTerm.trim() && ` pentru "${searchTerm.trim()}"`}
                </div>
                {showCreateButton && canCreateNew && searchTerm.trim() && (
                  <button
                    type="button"
                    onMouseDown={handleCreateProduction}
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
                {availableProductions.map((production) => {
                  const isSelected = selectedProductions.find(p => p.id === production.id);
                  const isDisabled = maxSelections && !isSelected && selectedProductions.length >= maxSelections;
                  
                  return (
                    <div
                      key={production.id}
                      onClick={() => !isDisabled && handleProductionSelect(production)}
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
                              {production.display_name}
                            </span>
                            {production.institution && (
                              <span className="text-xs text-gray-500 truncate flex-shrink-0">
                                - {production.institution}
                              </span>
                            )}
                            {production.year && (
                              <span className="text-xs text-gray-400 truncate flex-shrink-0">
                                ({production.year})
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
                        'Încarcă mai multe spectacole'
                      )}
                    </button>
                  </div>
                )}

                {/* Show create button at bottom if searching and no results */}
                {showCreateButton && canCreateNew && searchTerm.trim() && availableProductions.length > 0 && (
                  <div className="px-3 py-2 border-t">
                    <button
                      type="button"
                      onMouseDown={handleCreateProduction}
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

export default ProductionsDropdown;
