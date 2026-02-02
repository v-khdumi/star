import React, { useState, useEffect, useRef } from 'react';
import apiAdapter from '../../services/apiAdapter';

const WorksDropdown = ({
  label = "Lucrări",
  name = "works",
  value = [], // Array of selected work IDs
  onChange = () => {},
  placeholder = "Selectează lucrări...",
  error = null,
  compact = false,
  required = false,
  maxSelections = null, // Limit the number of selections
  disabled = false,
  // New props for work creation functionality
  showCreateButton = false,
  canCreateNew = false,
  createButtonText = "Adaugă lucrare nouă",
  onCreateNew = null, // Callback when user wants to create new work
  onRefreshOptions = null // Callback to refresh works list
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [availableWorks, setAvailableWorks] = useState([]);
  const [selectedWorks, setSelectedWorks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Initialize selected works from value prop
  useEffect(() => {
    if (Array.isArray(value) && value.length > 0) {
      const workIds = value.map(id => parseInt(id));
      const worksToSet = availableWorks.filter(work => workIds.includes(work.id));
      setSelectedWorks(worksToSet);
    } else {
      setSelectedWorks([]);
    }
  }, [value, availableWorks]);

  // Fetch works from API
  const fetchWorks = async (searchQuery = '', pageNum = 1, isNewSearch = false) => {
    setLoading(true);
    try {      const response = await apiAdapter.getWorks({
        title: searchQuery.trim(),
        page: pageNum,
        limit: 100, // Increased from 50 to 100 to show more works initially
        sort: 'name_ro',
        order: 'asc'
      });if (response.success && response.data) {
        console.log('🔍 Raw API response:', response.data.slice(0, 2)); // Debug raw data
          const works = response.data.map(work => {
          console.log(`🔥 Processing work ${work.id}:`, {
            id: work.id,
            name_ro: work.name_ro,
            authors_names: work.authors_names,
            category_name: work.category_name,
            fullWork: work
          });
          
          return {
            id: work.id,
            name_ro: work.name_ro || work.title,
            name_original: work.name_original || work.originalTitle,
            category_name: work.category_name || work.category,
            authors_names: work.authors_names || work.author || (Array.isArray(work.authors) ? 
              work.authors.map(a => a.name || a).join(', ') : '') || '',
            display_name: work.name_ro || work.title
          };
        });

        console.log('🔍 Processed works data:', works.slice(0, 2)); // Debug processed data

        if (isNewSearch || pageNum === 1) {
          setAvailableWorks(works);
        } else {
          setAvailableWorks(prev => [...prev, ...works]);
        }

        setHasMore(works.length === 100); // Updated to match new limit
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Error fetching works:', error);
    }
    setLoading(false);
  };
  // Initial fetch - load more works initially for better UX
  useEffect(() => {
    fetchWorks('', 1, true); // Load first 100 works on component mount
  }, []);

  // Search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== '') {
        fetchWorks(searchTerm, 1, true);
      } else {
        fetchWorks('', 1, true);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Handle clicking outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle work selection
  const handleWorkSelect = (work) => {
    if (disabled) return;

    const isAlreadySelected = selectedWorks.find(w => w.id === work.id);
    
    if (isAlreadySelected) {
      // Remove if already selected
      const newSelected = selectedWorks.filter(w => w.id !== work.id);
      setSelectedWorks(newSelected);
      
      // Update parent component
      const selectedIds = newSelected.map(w => w.id);
      onChange({
        target: {
          name,
          value: selectedIds
        }
      });
    } else {
      // Add if not selected and within limits
      if (!maxSelections || selectedWorks.length < maxSelections) {
        const newSelected = [...selectedWorks, work];
        setSelectedWorks(newSelected);
        
        // Update parent component
        const selectedIds = newSelected.map(w => w.id);
        onChange({
          target: {
            name,
            value: selectedIds
          }
        });
      }
    }
  };
  // Remove selected work
  const handleRemoveWork = (workId) => {
    if (disabled) return;

    const newSelected = selectedWorks.filter(w => w.id !== workId);
    setSelectedWorks(newSelected);
    
    // Update parent component
    const selectedIds = newSelected.map(w => w.id);
    onChange({
      target: {
        name,
        value: selectedIds
      }
    });
  };
  // Load more works
  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchWorks(searchTerm, page + 1, false);
    }
  };

  // Handle create work button click
  const handleCreateWork = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (onCreateNew) {
      const workData = {
        title: searchTerm.trim(),
        fullSearchQuery: searchTerm.trim()
      };
      
      onCreateNew(workData);
      setIsOpen(false);
    }
  };

  // Handle plus button click
  const handlePlusClick = () => {
    if (onCreateNew) {
      const workData = {
        title: '',
        fullSearchQuery: ''
      };
      
      onCreateNew(workData);
    }
  };

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const displayPlaceholder = maxSelections && selectedWorks.length >= maxSelections 
    ? `Limită atinsă (${maxSelections} lucrări max)`
    : placeholder;  return (
    <div>
      {/* Label */}
      <label className={`block text-left ${compact ? 'text-xs' : 'text-sm'} font-medium text-gray-700 mb-1`}>
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>      {/* Dropdown container */}
      <div className="relative" ref={dropdownRef}>
        {/* Search input / trigger */}        <div className="relative">
          <input
            ref={searchInputRef}
            type="text"
            name={name}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => !disabled && setIsOpen(true)}
            placeholder={displayPlaceholder}
            disabled={disabled || (maxSelections && selectedWorks.length >= maxSelections)}
            className={`
              w-full border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors shadow-sm hover:border-gray-400
              py-2 px-3 text-sm
              ${disabled ? 'bg-gray-50 cursor-not-allowed' : ''}
              ${error ? 'border-red-500 ring-1 ring-red-100' : ''}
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
        </div>{/* Selected works display */}
        {selectedWorks.length > 0 && (
          <div className="mt-1">
            <div className={`${compact ? 'text-xs' : 'text-sm'} text-gray-600`}>
              {selectedWorks.map((work, index) => (
                <span key={work.id} className="inline-flex items-center">
                  {work.display_name}
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemoveWork(work.id)}
                      className="ml-1 text-red-500 hover:text-red-700 text-sm"
                      title="Elimină lucrarea"
                    >
                      ×
                    </button>
                  )}
                  {index < selectedWorks.length - 1 && <span className="mx-2 text-gray-400">•</span>}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Dropdown list */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">            {loading && availableWorks.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500 text-left">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se încarcă lucrările...
              </div>) : availableWorks.length === 0 ? (
              <div className="px-3 py-2 text-left">
                <div className={`text-gray-500 mb-2 ${compact ? 'text-xs' : 'text-sm'}`}>
                  Nu s-au găsit lucrări{searchTerm.trim() && ` pentru "${searchTerm.trim()}"`}
                </div>
                {showCreateButton && canCreateNew && searchTerm.trim() && (
                  <button
                    type="button"
                    onMouseDown={handleCreateWork}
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
                {availableWorks.map((work) => {
                  const isSelected = selectedWorks.find(w => w.id === work.id);
                  const isDisabled = maxSelections && !isSelected && selectedWorks.length >= maxSelections;
                  
                  return (                    <div
                      key={work.id}
                      onClick={() => !isDisabled && handleWorkSelect(work)}
                      className={`
                        px-3 py-2 cursor-pointer border-b border-gray-100 last:border-b-0 text-left
                        ${isSelected ? 'bg-blue-50 text-blue-900' : 'hover:bg-gray-50'}
                        ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}
                        transition-colors duration-150
                      `}
                    >                      <div className="flex items-center justify-start">
                        <div className="flex-1 min-w-0 text-left">
                          <div className="flex items-center gap-2 flex-wrap justify-start">
                            {work.category_name && (
                              <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded flex-shrink-0">
                                {work.category_name}
                              </span>
                            )}                            <span className="text-sm font-medium truncate">
                              {work.display_name}
                            </span>                            {work.authors_names && work.authors_names.trim() && (
                              <span className="text-xs text-gray-500 truncate flex-shrink-0">
                                - {work.authors_names.trim()}
                              </span>
                            )}
                          </div>
                        </div>
                        {isSelected && (
                          <i className="fas fa-check text-blue-600 ml-2 flex-shrink-0"></i>
                        )}
                      </div>
                    </div>                  );
                })}
                
                {/* Create new work button WHEN THERE ARE RESULTS */}
                {showCreateButton && canCreateNew && searchTerm.trim() && availableWorks.length > 0 && (
                  <div className="border-t border-gray-200">
                    <button
                      type="button"
                      onMouseDown={handleCreateWork}
                      className={`
                        w-full px-3 py-2 text-left hover:bg-blue-50 text-blue-600 font-medium transition-colors
                        ${compact ? 'text-xs' : 'text-sm'}
                      `}
                    >
                      <i className="fas fa-plus mr-2"></i>
                      {createButtonText}: "{searchTerm.trim()}"
                    </button>
                  </div>
                )}
                
                {/* Load more button */}
                {hasMore && (
                  <div className="px-3 py-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loading}
                      className="w-full text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
                    >
                      {loading ? (
                        <><i className="fas fa-spinner fa-spin mr-2"></i>Se încarcă...</>
                      ) : (
                        'Încarcă mai multe lucrări'
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>      {/* Selection count */}
      {selectedWorks.length > 0 && (
        <div className={`${compact ? 'text-xs' : 'text-sm'} text-gray-500 mt-1`}>
          {selectedWorks.length} {selectedWorks.length === 1 ? 'lucrare selectată' : 'lucrări selectate'}
        </div>
      )}

      {/* Error message */}
      {error && (
        <p className={`${compact ? 'text-xs' : 'text-sm'} text-red-600 mt-1`}>
          {error}
        </p>
      )}
    </div>
  );
};

export default WorksDropdown;
