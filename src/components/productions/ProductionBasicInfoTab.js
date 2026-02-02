// Productions Basic Info Tab Component
import React, { useCallback, useState, useEffect } from 'react';
import FormInput from '../form/FormInput';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';
import WorksDropdown from '../common/WorksDropdown';
import SearchableSelect from '../common/SearchableSelect';
import apiAdapter from '../../services/apiAdapter';
import apiClient from '../../services/apiClient';

const BasicInfoTab = ({
  formData,
  setFormData,
  handleChange,
  errors = {},
  productionTypeOptions = [],
  availableInstitutions = [],
  loadingInstitutions = false,
  userRole = '',
  isLoading = false,
  previewImage = '/images/profile-placeholder.jpg',
  imageSourceType = 'url',
  setImageSourceType = () => {},
  selectedGalleryImage = null,
  handleSwitchToUrl = () => {},
  textSizeOverride,
  labelSizeOverride
}) => {
  // State for coupe parts management
  const [coupeParts, setCoupeParts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingParts, setLoadingParts] = useState(false);
  
  // State for lookup values from database
  const [lookupData, setLookupData] = useState({
    productionTypes: [],
    productionGenres: [],
    languages: [],
    performanceTypes: []
  });
  const [loadingLookup, setLoadingLookup] = useState(true); // eslint-disable-line no-unused-vars

  // Load lookup values from API on component mount
  useEffect(() => {
    const loadLookupValues = async () => {
      try {
        setLoadingLookup(true);
        const response = await apiClient.get('/lookup-all');
        if (response.data?.success && response.data?.data) {
          const { productionTypes, productionGenres, languages, performanceTypes } = response.data.data;
          setLookupData({
            productionTypes: productionTypes || [],
            productionGenres: productionGenres || [],
            languages: languages || [],
            performanceTypes: performanceTypes || []
          });
          console.log('✅ Loaded lookup values:', {
            types: productionTypes?.length,
            genres: productionGenres?.length,
            languages: languages?.length,
            performanceTypes: performanceTypes?.length
          });
        }
      } catch (error) {
        console.error('❌ Error loading lookup values:', error);
      } finally {
        setLoadingLookup(false);
      }
    };
    
    loadLookupValues();
  }, []);

  // Convert lookup data to dropdown options format
  const typeOptions = lookupData.productionTypes.length > 0
    ? lookupData.productionTypes.map(t => ({ value: t.id, label: t.name }))
    : productionTypeOptions; // fallback to prop if API fails
    
  const genreOptions = lookupData.productionGenres.map(g => ({ value: g.id, label: g.name }));
  
  const languageOptions = lookupData.languages.map(l => ({ value: l.id, label: l.name }));

  // Load existing coupe parts when editing
  useEffect(() => {
    if (formData.id && formData.production_type === 'spectacol_coupe') {
      loadCoupeParts(formData.id);
    }
  }, [formData.id, formData.production_type]);

  // Load coupe parts for existing production
  const loadCoupeParts = async (productionId) => {
    if (!productionId) return;
    setLoadingParts(true);
    try {
      const response = await apiAdapter.get(`/productions/${productionId}/coupe-parts`);
      if (response?.data?.success && Array.isArray(response.data.parts)) {
        setCoupeParts(response.data.parts);
      } else if (Array.isArray(response?.data)) {
        setCoupeParts(response.data);
      }
    } catch (error) {
      console.error('Error loading coupe parts:', error);
    } finally {
      setLoadingParts(false);
    }
  };

  // Search for productions to add as coupe parts
  const searchProductions = async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const response = await apiAdapter.get(`/productions/search?q=${encodeURIComponent(query)}&limit=10`);
      let results = [];
      if (response?.data?.success && Array.isArray(response.data.data)) {
        results = response.data.data;
      } else if (Array.isArray(response?.data)) {
        results = response.data;
      }
      // Filter out current production and already added parts
      const existingIds = coupeParts.map(p => p.id);
      if (formData.id) existingIds.push(formData.id);
      setSearchResults(results.filter(p => !existingIds.includes(p.id)));
    } catch (error) {
      console.error('Error searching productions:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Add a production as coupe part
  const handleAddCoupePart = (production) => {
    if (!production || coupeParts.some(p => p.id === production.id)) return;
    setCoupeParts(prev => [...prev, production]);
    setSearchQuery('');
    setSearchResults([]);
    // Update formData with coupe_part_ids for submission
    setFormData(prev => ({
      ...prev,
      coupe_part_ids: [...(prev.coupe_part_ids || []), production.id]
    }));
  };

  // Remove a coupe part
  const handleRemoveCoupePart = (productionId) => {
    setCoupeParts(prev => prev.filter(p => p.id !== productionId));
    setFormData(prev => ({
      ...prev,
      coupe_part_ids: (prev.coupe_part_ids || []).filter(id => id !== productionId)
    }));
  };// No forced re-renders needed - React will handle updates naturally  // OPTIMIZED: Memoized handler to prevent component re-mounting and focus loss
  const onChange = useCallback((e) => {
    const { name, value } = e.target;
    
    // FIX #15: Auto-extract year from premiere_date
    if (name === 'premiere_date' && value) {
      // Try to extract year from various date formats
      const yearMatch = value.match(/^(\d{4})/); // Match year at start (YYYY or YYYY-MM-DD)
      if (yearMatch) {
        const year = parseInt(yearMatch[1], 10);
        // Validate year is reasonable (1800-2100)
        if (year >= 1800 && year <= 2100) {
          // Also update premiere_year
          if (handleChange) {
            handleChange({ target: { name: 'premiere_year', value: year } });
          } else {
            setFormData(prev => ({ ...prev, premiere_year: year }));
          }
        }
      }
    }
    
    if (handleChange) {
      handleChange(e);
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }  }, [handleChange, setFormData]);return (
    <div className="h-full">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        <h3 className="text-base font-medium text-gray-700 flex items-start gap-2">
          Informații de bază
        </h3>
        
        {/* Two-column layout for title fields */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {/* 1. Titlul principal */}
            <FormInput
              label="Titlu principal"
              name="title"
              value={formData.title || ''}
              onChange={onChange}
              required={true}
              error={errors.title}
              placeholder="ex: Hamlet..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            {/* 2. Limbă spectacol */}
            <VocabularyRequestDropdown
              label="Limba spectacolului"
              name="language"
              value={formData.language || ''}
              onChange={onChange}
              options={languageOptions}
              error={errors.language}
              entityType="production"
              requestType="language"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            {/* 3. Titlul în limba română */}
            <FormInput
              label="Titlu în limba română"
              name="title_ro"
              value={formData.title_ro || ''}
              onChange={onChange}
              error={errors.title_ro}
              placeholder="ex: Hamlet..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
          
          <div className="space-y-4">
            {/* 4. Tip producție */}
            <VocabularyRequestDropdown
              label="Tip"
              name="production_type"
              value={formData.production_type}
              onChange={onChange}
              options={typeOptions}
              error={errors.production_type}
              entityType="production"
              requestType="production_type"
              required
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            {/* 5. Gen spectacol */}
            <VocabularyRequestDropdown
              label="Gen"
              name="genre"
              value={formData.genre}
              onChange={onChange}
              options={genreOptions}
              error={errors.genre}
              entityType="production"
              requestType="genre"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
        </div>

        {/* 6. Institution - full width */}
        <div className="grid grid-cols-1 gap-3">
          <SearchableSelect
            label="Instituție"
            name="institution_id"
            value={formData.institution_id || ''}
            onChange={onChange}
            options={availableInstitutions.map(inst => ({
              value: inst.id,
              label: inst.name
            }))}
            placeholder={loadingInstitutions ? 'Se încarcă...' : 'Selectează instituția...'}
            emptyMessage="Nicio instituție disponibilă"
            className="text-xs"
            icon={isLoading || loadingInstitutions || (userRole === 'editor' && availableInstitutions.length === 1) ? 'fa-lock' : 'fa-building'}
          />
          {errors.institution_id && (
            <p className="mt-1 text-xs text-red-600">{errors.institution_id}</p>
          )}
        </div>

        {/* 7. Works Selection - full width */}
        <div className="grid grid-cols-1 gap-3">
          <WorksDropdown
            label="Lucrări asociate"
            name="works"
            value={formData.works || []}
            onChange={onChange}
            placeholder="Caută și selectează lucrări..."
            error={errors.works}
            compact={true}
            maxSelections={10}
          />
        </div>

        {/* 8. Production structure details - 3 columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormInput
            label="Acte"
            name="acts"
            type="number"
            value={formData.acts || ''}
            onChange={onChange}
            error={errors.acts}
            min="0"
            max="10"
            placeholder="ex: 3"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          <FormInput
            label="Tablouri"
            name="tableaux"
            type="number"
            value={formData.tableaux || ''}
            onChange={onChange}
            error={errors.tableaux}
            min="0"
            max="50"
            placeholder="ex: 5"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          <FormInput
            label="Număr reprezentații"
            name="performances_count"
            type="number"
            value={formData.performances_count || ''}
            onChange={onChange}
            error={errors.performances_count}
            min="0"
            placeholder="ex: 25"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* 9. Premiere dates - 2 columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormInput
            label="Data premierei"
            name="premiere_date"
            type="text"
            value={formData.premiere_date || ''}
            onChange={onChange}
            error={errors.premiere_date}
            placeholder="YYYY sau YYYY-MM-DD"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
            required={true}
          />
          <FormInput
            label="Data închiderii"
            name="closing_date"
            type="text"
            value={formData.closing_date || ''}
            onChange={onChange}
            error={errors.closing_date}
            placeholder="YYYY sau YYYY-MM-DD"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* 10. Premiere venue - single field */}
        <div className="grid grid-cols-1 gap-3">
          <FormInput
            label="Sala premieră"
            name="premiere_hall"
            value={formData.premiere_hall || ''}
            onChange={onChange}
            error={errors.premiere_hall}
            placeholder="ex: Sala Mare"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>        {/* Active status */}
        <div className="flex items-center">
          <input
            id="isActive"
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={e => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
            disabled={isLoading}
            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className="ml-1.5 block text-xs text-gray-700">
            Producție activă în baza de date
          </label>
        </div>

        {/* SPECTACOL COUPÉ - Parts Management Section */}
        {formData.production_type === 'spectacol_coupe' && (
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <h4 className="text-sm font-semibold text-amber-800 mb-3 flex items-center">
              <i className="fas fa-layer-group mr-2"></i>
              Spectacole componente (Coupé)
            </h4>
            <p className="text-xs text-amber-700 mb-4">
              Un spectacol coupé este format din mai multe spectacole mici prezentate împreună. 
              Căutați și adăugați spectacolele care fac parte din acest ansamblu.
            </p>
            
            {/* Search for productions */}
            <div className="mb-4">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    searchProductions(e.target.value);
                  }}
                  placeholder="Caută spectacole pentru a le adăuga..."
                  className="w-full px-3 py-2 pl-9 border border-amber-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500"
                />
                <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-amber-400"></i>
                {isSearching && (
                  <i className="fas fa-spinner fa-spin absolute right-3 top-1/2 transform -translate-y-1/2 text-amber-400"></i>
                )}
              </div>
              
              {/* Search results dropdown */}
              {searchResults.length > 0 && (
                <div className="mt-1 bg-white border border-amber-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                  {searchResults.map(production => (
                    <button
                      key={production.id}
                      type="button"
                      onClick={() => handleAddCoupePart(production)}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-amber-50 flex items-center justify-between border-b border-amber-100 last:border-b-0"
                    >
                      <span>
                        <span className="font-medium">{production.title}</span>
                        {production.premiere_date && (
                          <span className="text-gray-500 ml-2">({production.premiere_date})</span>
                        )}
                      </span>
                      <i className="fas fa-plus text-amber-600"></i>
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {/* Current coupe parts */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-amber-800">
                Spectacole adăugate ({coupeParts.length}):
              </label>
              
              {loadingParts ? (
                <div className="text-center py-4">
                  <i className="fas fa-spinner fa-spin text-amber-500 mr-2"></i>
                  <span className="text-sm text-amber-600">Se încarcă...</span>
                </div>
              ) : coupeParts.length === 0 ? (
                <div className="text-center py-4 bg-white rounded border border-dashed border-amber-300">
                  <i className="fas fa-puzzle-piece text-amber-300 text-2xl mb-2"></i>
                  <p className="text-sm text-amber-600">
                    Niciun spectacol adăugat încă. Căutați și adăugați spectacolele componente.
                  </p>
                </div>
              ) : (
                <ul className="bg-white rounded border border-amber-200 divide-y divide-amber-100">
                  {coupeParts.map((part, index) => (
                    <li key={part.id} className="px-3 py-2 flex items-center justify-between">
                      <span className="flex items-center text-sm">
                        <span className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-xs font-bold text-amber-700 mr-2">
                          {index + 1}
                        </span>
                        <span className="font-medium">{part.title}</span>
                        {part.premiere_date && (
                          <span className="text-gray-500 ml-2 text-xs">({part.premiere_date})</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCoupePart(part.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Elimină din coupé"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BasicInfoTab;
