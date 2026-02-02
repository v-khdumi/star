// filepath: c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\src\components\common\OrganizationDropdown.js
import React, { useState, useEffect, useRef } from 'react';
import apiClient from '../../services/apiClient';

const OrganizationDropdown = ({
  label = "Organizație",
  name = "organization_id",
  value = null, // Single organization ID (for single select) or array of IDs (for multiple)
  onChange = () => {},
  placeholder = "Selectează organizație...",
  error = null,
  compact = false,
  required = false,
  multiple = false, // Allow multiple selections
  maxSelections = null, // Limit selections (only for multiple mode)
  disabled = false,
  showCreateButton = false,
  canCreateNew = false,
  createButtonText = "Adaugă organizație nouă",
  onCreateNew = null, // Callback when user wants to create new organization
  onRefreshOptions = null // Callback to refresh organizations list
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [availableOrganizations, setAvailableOrganizations] = useState([]);
  const [selectedOrganizations, setSelectedOrganizations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Initialize selected organizations from value prop
  useEffect(() => {
    if (multiple) {
      if (Array.isArray(value) && value.length > 0) {
        const orgIds = value.map(id => parseInt(id));
        const orgsToSet = availableOrganizations.filter(org => orgIds.includes(org.id));
        setSelectedOrganizations(orgsToSet);
      } else {
        setSelectedOrganizations([]);
      }
    } else {
      if (value) {
        const org = availableOrganizations.find(o => o.id === parseInt(value));
        setSelectedOrganizations(org ? [org] : []);
      } else {
        setSelectedOrganizations([]);
      }
    }
  }, [value, availableOrganizations, multiple]);

  // Fetch organizations from API
  const fetchOrganizations = async (searchQuery = '', pageNum = 1, isNewSearch = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', pageNum);
      params.append('limit', 100);
      params.append('sort', 'name');
      params.append('order', 'asc');
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }

      const response = await apiClient.get(`/organizations?${params.toString()}`);

      if (response.data.success && response.data.data) {
        const organizations = response.data.data.map(org => ({
          id: org.id,
          name: org.name || '',
          name_en: org.name_en || '',
          city: org.city || '',
          country: org.country || '',
          type: org.type || '',
          display_name: org.name || `Organizație #${org.id}`
        }));

        if (isNewSearch || pageNum === 1) {
          setAvailableOrganizations(organizations);
        } else {
          setAvailableOrganizations(prev => [...prev, ...organizations]);
        }

        setHasMore(organizations.length === 100);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Error fetching organizations:', error);
    }
    setLoading(false);
  };

  // Initial fetch
  useEffect(() => {
    fetchOrganizations('', 1, true);
  }, []);

  // Search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== '') {
        fetchOrganizations(searchTerm, 1, true);
      } else {
        fetchOrganizations('', 1, true);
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

  // Handle organization selection
  const handleOrganizationSelect = (org) => {
    if (disabled) return;

    if (multiple) {
      const isSelected = selectedOrganizations.find(o => o.id === org.id);
      let newSelected;

      if (isSelected) {
        newSelected = selectedOrganizations.filter(o => o.id !== org.id);
      } else {
        if (maxSelections && selectedOrganizations.length >= maxSelections) {
          return;
        }
        newSelected = [...selectedOrganizations, org];
      }

      setSelectedOrganizations(newSelected);
      setSearchTerm('');
      
      // Update parent component with array of IDs
      const selectedIds = newSelected.map(o => o.id);
      onChange({
        target: {
          name,
          value: selectedIds
        }
      });
    } else {
      // Single selection mode
      setSelectedOrganizations([org]);
      setSearchTerm('');
      setIsOpen(false);
      
      onChange({
        target: {
          name,
          value: org.id
        }
      });
    }
  };

  // Handle removal
  const handleRemove = (orgToRemove, e) => {
    e?.stopPropagation();
    if (disabled) return;

    if (multiple) {
      const newSelected = selectedOrganizations.filter(o => o.id !== orgToRemove.id);
      setSelectedOrganizations(newSelected);
      
      const selectedIds = newSelected.map(o => o.id);
      onChange({
        target: {
          name,
          value: selectedIds
        }
      });
    } else {
      setSelectedOrganizations([]);
      onChange({
        target: {
          name,
          value: null
        }
      });
    }
  };

  // Load more results
  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchOrganizations(searchTerm, page + 1, false);
    }
  };

  // Get filtered options (exclude already selected in multiple mode)
  const filteredOptions = multiple 
    ? availableOrganizations.filter(org => !selectedOrganizations.find(s => s.id === org.id))
    : availableOrganizations;

  return (
    <div className={`relative ${compact ? '' : 'mb-3'}`} ref={dropdownRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Selected Items Display / Trigger */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`min-h-[38px] border rounded-md px-3 py-2 cursor-pointer flex flex-wrap gap-1.5 items-center
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white hover:border-primary-300'}
          ${error ? 'border-red-300' : 'border-gray-300'}
          ${isOpen ? 'ring-2 ring-primary-500 border-primary-500' : ''}
        `}
      >
        {selectedOrganizations.length > 0 ? (
          selectedOrganizations.map(org => (
            <span 
              key={org.id} 
              className="inline-flex items-center gap-1 bg-primary-100 text-primary-800 px-2 py-0.5 rounded-md text-sm"
            >
              <i className="fas fa-building text-xs"></i>
              {org.name}
              {org.city && <span className="text-primary-600 text-xs">({org.city})</span>}
              {!disabled && (
                <button
                  type="button"
                  onClick={(e) => handleRemove(org, e)}
                  className="ml-1 text-primary-600 hover:text-primary-800"
                >
                  <i className="fas fa-times text-xs"></i>
                </button>
              )}
            </span>
          ))
        ) : (
          <span className="text-gray-400">{placeholder}</span>
        )}
        <div className="ml-auto">
          <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'} text-gray-400`}></i>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <p className="mt-1 text-sm text-red-500">{error}</p>
      )}

      {/* Dropdown */}
      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-hidden">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-200">
            <div className="relative">
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Caută organizații..."
                className="w-full px-3 py-2 pl-8 text-sm border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                autoFocus
              />
              <i className="fas fa-search absolute left-2.5 top-2.5 text-gray-400 text-sm"></i>
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-40 overflow-y-auto">
            {loading && filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-gray-500">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se încarcă...
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-gray-500">
                {searchTerm ? 'Nicio organizație găsită' : 'Nu există organizații disponibile'}
              </div>
            ) : (
              filteredOptions.map(org => {
                const isSelected = multiple 
                  ? selectedOrganizations.find(s => s.id === org.id)
                  : selectedOrganizations[0]?.id === org.id;

                return (
                  <div
                    key={org.id}
                    onClick={() => handleOrganizationSelect(org)}
                    className={`px-3 py-2 cursor-pointer flex items-center justify-between hover:bg-primary-50 
                      ${isSelected ? 'bg-primary-100' : ''}`}
                  >
                    <div>
                      <div className="font-medium text-gray-900">{org.name}</div>
                      <div className="text-xs text-gray-500">
                        {[org.type, org.city, org.country].filter(Boolean).join(' • ')}
                      </div>
                    </div>
                    {isSelected && (
                      <i className="fas fa-check text-primary-600"></i>
                    )}
                  </div>
                );
              })
            )}

            {/* Load more button */}
            {hasMore && !loading && filteredOptions.length > 0 && (
              <button
                type="button"
                onClick={handleLoadMore}
                className="w-full px-3 py-2 text-sm text-primary-600 hover:bg-primary-50 border-t border-gray-200"
              >
                <i className="fas fa-arrow-down mr-2"></i>
                Încarcă mai multe
              </button>
            )}

            {loading && filteredOptions.length > 0 && (
              <div className="px-3 py-2 text-center text-gray-500 text-sm">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se încarcă...
              </div>
            )}
          </div>

          {/* Create New Button */}
          {(showCreateButton || canCreateNew) && onCreateNew && (
            <div className="p-2 border-t border-gray-200">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onCreateNew(searchTerm);
                }}
                className="w-full px-3 py-2 text-sm text-primary-600 hover:bg-primary-50 rounded-md flex items-center justify-center gap-2"
              >
                <i className="fas fa-plus"></i>
                {createButtonText}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OrganizationDropdown;
