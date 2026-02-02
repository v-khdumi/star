import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useDesignSettings } from '../hooks/useDesignSettings';
import InstitutionForm from '../components/institutions/InstitutionForm'
import ProfileModal from '../components/institutions/ProfileModal'; 
import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
import StandardCard from '../components/common/StandardCard';
import StandardAlert from '../components/common/StandardAlert';
import StandardButton from '../components/common/StandardButton';
import StandardPageLayout from '../components/layout/StandardPageLayout';

// Toolbar Component - Simple and clean layout (like ProductionsToolbar)
const InstitutionsToolbar = React.memo(({ 
  showFilters, 
  setShowFilters, 
  resultsText,
  viewMode, 
  setViewMode, 
  sort, 
  setSort 
}) => {
  return (
    <div className="mb-3 bg-white rounded-lg shadow-sm border border-gray-200 px-4 py-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        {/* Left side - Filter button + Count */}
        <div className="flex items-center gap-3">
          <StandardButton
            onClick={() => setShowFilters(!showFilters)}
            size="sm"
            variant={showFilters ? 'primary' : 'secondary'}
          >
            <i className="fas fa-filter mr-2"></i>
            Filtre
          </StandardButton>
          
          {resultsText && (
            <div className="text-sm font-medium text-gray-700">
              <i className="fas fa-building mr-2 text-primary-600"></i>
              {resultsText}
            </div>
          )}
        </div>
        
        {/* Right side - View mode + Sort */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-md overflow-hidden">
            <StandardButton
              onClick={() => setViewMode('cards')}
              size="sm"
              variant={viewMode === 'cards' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
            >
              <i className="fas fa-th mr-2"></i>
              <span className="hidden sm:inline">Cards</span>
            </StandardButton>
            <StandardButton
              onClick={() => setViewMode('list')}
              size="sm"
              variant={viewMode === 'list' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
            >
              <i className="fas fa-list mr-2"></i>
              <span className="hidden sm:inline">Lista</span>
            </StandardButton>
          </div>
          
          {/* Sorting */}
          <div className="flex border border-gray-300 rounded-md overflow-hidden">
            <StandardButton
              onClick={() => setSort('nameAsc')}
              size="sm"
              variant={sort === 'nameAsc' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title="A-Z"
            >
              <i className="fas fa-sort-alpha-down"></i>
              <span className="ml-2 hidden md:inline">A-Z</span>
            </StandardButton>
            <StandardButton
              onClick={() => setSort('nameDesc')}
              size="sm"
              variant={sort === 'nameDesc' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title="Z-A"
            >
              <i className="fas fa-sort-alpha-up"></i>
              <span className="ml-2 hidden md:inline">Z-A</span>
            </StandardButton>
            <StandardButton
              onClick={() => setSort('recentlyAdded')}
              size="sm"
              variant={sort === 'recentlyAdded' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title="Recent"
            >
              <i className="fas fa-clock"></i>
              <span className="ml-2 hidden md:inline">Recent</span>
            </StandardButton>
          </div>
        </div>
      </div>
    </div>
  );
});

InstitutionsToolbar.displayName = 'InstitutionsToolbar';

// Helper function to normalize text for search (removes diacritics)
const normalizeText = (text) => {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // Remove diacritics
};

// Helper function to get properly formatted image URL
const getImageUrl = (institution) => {
  // Priority: image -> image_url -> images[0] -> gallery[0]
  let imageUrl = institution.image 
    || institution.image_url 
    || (institution.images && institution.images.length > 0 && institution.images[0]?.url)
    || (institution.gallery && institution.gallery.length > 0 && institution.gallery[0]?.url);
  
  if (!imageUrl) {
    console.log(`⚠️ No image URL found for institution ${institution.id}`);
    return null;
  }
  
  // If the URL is already absolute (http/https), use it as-is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    console.log(`✅ Absolute URL for institution ${institution.id}: ${imageUrl}`);
    return imageUrl;
  }
  
  // Convert relative URLs to use the backend API URL
  // In development, backend is on localhost:3002
  const backendBaseUrl = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';
  
  // If it's a relative URL but doesn't start with /api, prepend /api
  if (!imageUrl.startsWith('/api/')) {
    imageUrl = `/api/${imageUrl.replace(/^\//, '')}`;
  }
  
  // Convert to absolute URL using backend base
  const fullUrl = `${backendBaseUrl}${imageUrl.replace('/api', '')}`;
  console.log(`✅ Full image URL for institution ${institution.id}: ${fullUrl}`);
  
  return fullUrl;
};

const InstitutionsPage = () => {
  console.log('InstitutionsPage component loaded successfully');
    const navigate = useNavigate();
  const { user, canManageContent, canEditContent, isAdmin } = useAuth();
  const { useSeparatePages } = useDesignSettings();

  console.log('🔧 InstitutionsPage: useSeparatePages value:', useSeparatePages);
  // State for institutions and filters
  const [institutions, setInstitutions] = useState([]);
  const [institutionTypes, setInstitutionTypes] = useState([]);
  const [cities, setCities] = useState([]);
  const [entityTypes, setEntityTypes] = useState([]);  // FIX #10: For filtering institutions vs organizations
  const [filters, setFilters] = useState({ name: '', type: [], city: [], organizationType: [], entityType: '' });
  const [sort, setSort] = useState('nameAsc');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // 'cards' or 'list'
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editInstitution, setEditInstitution] = useState(null);  // Profile modal state
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  
  // Pre-load functionality no longer needed - using direct API calls
  // useEffect for settings pre-load removed

  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        console.log('🔍 STARTING: Setting up institution filter options...');
        console.log('🔍 API CALL: Calling apiAdapter.getInstitutionFilterOptions()...');
        
        // Use the new dedicated filter options endpoint
        const filterOptionsResponse = await apiAdapter.getInstitutionFilterOptions();
        console.log('🔍 API RESPONSE: Institution filter options response:', filterOptionsResponse);
        
        if (filterOptionsResponse.success && filterOptionsResponse.data) {
          const { types, cities, entityTypes: apiEntityTypes } = filterOptionsResponse.data;
          
          console.log('🔍 EXTRACTED DATA: Individual filter arrays:', {
            types: types,
            cities: cities,
            entityTypes: apiEntityTypes
          });
          
          // Transform types to {value, label} format if they are strings
          const formattedTypes = (types || []).map(t => 
            typeof t === 'string' ? { value: t, label: t } : t
          );
          
          // Transform cities to {value, label} format if they are strings
          const formattedCities = (cities || []).map(c => 
            typeof c === 'string' ? { value: c, label: c } : c
          );
          
          setInstitutionTypes(formattedTypes);
          setCities(formattedCities);
          setEntityTypes(apiEntityTypes || [
            { value: '', label: 'Toate' },
            { value: 'institution', label: 'Instituții' },
            { value: 'organization', label: 'Organizații' }
          ]);
          
          console.log('✅ SUCCESS: Institution filter options loaded from dedicated endpoint:', {
            types: types?.length || 0,
            cities: cities?.length || 0,
            entityTypes: apiEntityTypes?.length || 0
          });
          
          // Debug: Log actual array contents
          console.log('🔍 ACTUAL ARRAYS SET:');
          console.log('  - Types:', types);
          console.log('  - Cities:', cities);
          console.log('  - Entity Types:', apiEntityTypes);
        } else {
          console.warn('⚠️ FALLBACK: API response was not successful, using fallback options');
          console.log('🔍 FAILED RESPONSE:', filterOptionsResponse);
          
          // Fallback if endpoint fails - use {value, label} format
          setInstitutionTypes([
            { value: 'Teatru', label: 'Teatru' },
            { value: 'Operă', label: 'Operă' },
            { value: 'Filarmonică', label: 'Filarmonică' },
            { value: 'Universitate', label: 'Universitate' },
            { value: 'Școală', label: 'Școală' }
          ]);
          setCities([
            { value: 'București', label: 'București' },
            { value: 'Cluj-Napoca', label: 'Cluj-Napoca' },
            { value: 'Iași', label: 'Iași' },
            { value: 'Timișoara', label: 'Timișoara' },
            { value: 'Constanța', label: 'Constanța' }
          ]);
          
          console.log('⚠️ Using fallback institution filter options');
        }
      } catch (error) {
        console.error('❌ ERROR: Error loading institution filter options:', error);
        console.error('❌ ERROR DETAILS:', error.message, error.stack);
        
        // Fallback options - use {value, label} format
        setInstitutionTypes([
          { value: 'Teatru', label: 'Teatru' },
          { value: 'Operă', label: 'Operă' },
          { value: 'Filarmonică', label: 'Filarmonică' },
          { value: 'Universitate', label: 'Universitate' },
          { value: 'Școală', label: 'Școală' }
        ]);
        setCities([
          { value: 'București', label: 'București' },
          { value: 'Cluj-Napoca', label: 'Cluj-Napoca' },
          { value: 'Iași', label: 'Iași' },
          { value: 'Timișoara', label: 'Timișoara' },
          { value: 'Constanța', label: 'Constanța' }
        ]);
        
        console.log('❌ Using fallback options due to error');
      }
    };
    fetchOptions();
  }, []); // Run once on mount  // Load institutions
  const fetchInstitutions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Loading institutions...', { filters, sort, currentPage, itemsPerPage });
        // Check if user is editor and get their institution
      const userInstitution = user?.institution_id;
      const iseditor = user && (user.role === 'editor' || user.role === 'editor') && userInstitution;
      
      if (iseditor) {
        console.log('🔒 User is editor for institution:', userInstitution);
      }
      
      // Prepare API parameters
      const apiParams = {
        page: currentPage,
        limit: itemsPerPage,
        sort,
        ...filters
      };
      
      // Add editor institution filtering at API level
      if (iseditor) {
        apiParams.institution_id = userInstitution;
      }
        console.log('📡 API call parameters:', apiParams);
      
      // 🚨 WORKAROUND: When hasImages filter is active, we need ALL institutions to filter client-side
      // So we temporarily increase the limit to get all data
      if (filters.hasImages) {
        apiParams.limit = 10000; // Get all institutions
        apiParams.page = 1; // Always get from first page
        console.log('🖼️ hasImages active: Fetching ALL institutions for client-side filtering');
      }
        const response = await apiAdapter.getInstitutions(apiParams);
      
      if (response.success) {
        // Store the original total from API for pagination
        const apiTotal = response.pagination?.total || response.total || response.data.length;
        
        let filteredInstitutions = [...response.data];
        
        console.log(`📊 Received ${filteredInstitutions.length} institutions from API, total in DB: ${apiTotal}`);
        
        // Apply editor filtering - editors can only see their own institution
        if (iseditor) {
          filteredInstitutions = filteredInstitutions.filter(institution => 
            institution.id === userInstitution
          );
          console.log(`🔒 Editor filtering applied: ${filteredInstitutions.length} institutions (user institution: ${userInstitution})`);
        }
        
        // Apply client-side filtering for search with diacritics (if search term exists)
        if (filters.name && filters.name.trim()) {
          const searchTerm = normalizeText(filters.name.trim());
          console.log('🔍 Applying client-side search filter:', searchTerm);
          
          filteredInstitutions = filteredInstitutions.filter(institution => {
            const name = normalizeText(institution.name || '');
            const description = normalizeText(institution.description || '');
            const city = normalizeText(institution.city || '');
            
            return name.includes(searchTerm) || 
                   description.includes(searchTerm) || 
                   city.includes(searchTerm);
          });
          
          console.log(`🔍 After search filtering: ${filteredInstitutions.length} institutions`);
        }
        
        // FIX: Apply additional client-side filters with EXACT MATCH
        // Changed from partial includes() to exact match for correct filtering
        if (filters.type && Array.isArray(filters.type) && filters.type.length > 0) {
          filteredInstitutions = filteredInstitutions.filter(institution => {
            const institutionType = (institution.type || institution.type_name)?.toLowerCase().trim();
            // Use exact match (case-insensitive)
            return filters.type.some(filterType => 
              institutionType === filterType.toLowerCase().trim()
            );
          });
          console.log(`🎭 After type filtering (exact match): ${filteredInstitutions.length} institutions`);
        }
        
        // FIX: City filter with EXACT MATCH
        if (filters.city && Array.isArray(filters.city) && filters.city.length > 0) {
          filteredInstitutions = filteredInstitutions.filter(institution => {
            const institutionCity = institution.city?.toLowerCase().trim();
            // Use exact match (case-insensitive)
            return filters.city.some(filterCity => 
              institutionCity === filterCity.toLowerCase().trim()
            );
          });
          console.log(`🏙️ After city filtering (exact match): ${filteredInstitutions.length} institutions`);
        }
        
        // FIX: Country filter with EXACT MATCH
        if (filters.country && Array.isArray(filters.country) && filters.country.length > 0) {
          filteredInstitutions = filteredInstitutions.filter(institution => {
            const institutionCountry = institution.country?.toLowerCase().trim();
            // Use exact match (case-insensitive)
            return filters.country.some(filterCountry => 
              institutionCountry === filterCountry.toLowerCase().trim()
            );
          });
          console.log(`🌍 After country filtering (exact match): ${filteredInstitutions.length} institutions`);
        }
        
        // Filter by organization type (Stat/Independent)
        if (filters.organizationType && Array.isArray(filters.organizationType) && filters.organizationType.length > 0) {
          filteredInstitutions = filteredInstitutions.filter(institution => {
            return filters.organizationType.some(orgType => {
              if (orgType === 'public') {
                return institution.is_public === true || institution.is_public === 'true';
              } else if (orgType === 'private') {
                return institution.is_public === false || institution.is_public === 'false';
              }
              return false;
            });
          });
          console.log(`🏛️ After organization type filtering: ${filteredInstitutions.length} institutions`);
        }
        
        // 🚀 OPTIMIZED: Show institutions immediately, load images progressively in batches
        console.log('🖼️ Starting progressive image loading for institutions...');
        
        let institutionsWithImages = [...filteredInstitutions];
        
        // Apply "Has Images" filter logic        // 🚀 OPTIMIZED: Progressive loading for hasImages filter
        let finalInstitutions = institutionsWithImages;
          if (filters.hasImages) {
          console.log('🖼️ hasImages filter active - using progressive approach...');
          
          // First: Show institutions immediately with loading indicator
          const paginatedInstitutions = finalInstitutions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
          setInstitutions(paginatedInstitutions.map(inst => ({ ...inst, imageLoading: true })));
          setTotal(filteredInstitutions.length);
          setLoading(false);
          
          // Second: Load images progressively and filter as we go
          const institutionsWithImages = [];
          const batchSize = 15;
          
          for (let i = 0; i < filteredInstitutions.length; i += batchSize) {
            const batch = filteredInstitutions.slice(i, i + batchSize);
            
            const batchPromises = batch.map(async (institution) => {
              const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('timeout')), 8000)
              );
              
              const imagePromise = apiClient.get(`/images/gallery/institution/${institution.id}`)
                .then(galleryResponse => {
                  if (galleryResponse.data.success && galleryResponse.data.images && galleryResponse.data.images.length > 0) {
                    const gallery = galleryResponse.data.images;
                    return {
                      ...institution,
                      image: gallery[0].url,
                      image_url: gallery[0].url,
                      gallery: gallery,
                      hasImages: true
                    };
                  }
                  return { ...institution, hasImages: false };
                })
                .catch(() => ({ ...institution, hasImages: false }));
              
              try {
                return await Promise.race([imagePromise, timeoutPromise]);
              } catch (error) {
                return { ...institution, hasImages: false };
              }
            });
            
            const batchResults = await Promise.allSettled(batchPromises);
            const batchInstitutionsWithImages = batchResults
              .filter(result => result.status === 'fulfilled')
              .map(result => result.value)
              .filter(institution => institution.hasImages);
              institutionsWithImages.push(...batchInstitutionsWithImages);
            
            // Update display progressively
            const displayInstitutions = institutionsWithImages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
            setInstitutions(displayInstitutions);
            setTotal(institutionsWithImages.length);
            
            console.log(`🖼️ Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(filteredInstitutions.length / batchSize)} complete. Found ${batchInstitutionsWithImages.length} institutions with images. Total so far: ${institutionsWithImages.length}`);
            
            await new Promise(resolve => setTimeout(resolve, 100));
          }
          
          // Final update
          finalInstitutions = institutionsWithImages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
          setInstitutions(finalInstitutions);
          setTotal(institutionsWithImages.length);
          console.log(`✅ hasImages filter complete: ${institutionsWithImages.length} institutions with images found`);        } else {
          // Normal mode: show institutions immediately, load images in background
          // ✅ FIX: Backend already paginated! Don't paginate again!
          finalInstitutions = institutionsWithImages; // Already contains ONLY current page items
          setTotal(response.pagination?.total || response.total || filteredInstitutions.length);
          
          console.log(`✅ Setting ${finalInstitutions.length} institutions for page ${currentPage}`);          // ✅ IMPORTANT: Set institutions with backend images FIRST
          setInstitutions(finalInstitutions);
          setLoading(false);
          
          // Load images from gallery ONLY for institutions WITHOUT images from backend
          // Backend already filters TIFF and returns best format (JPG/PNG/WebP)
          const institutionsNeedingImages = finalInstitutions.filter(inst => !inst.image && !inst.image_url);
          
          if (institutionsNeedingImages.length > 0) {
            console.log(`🖼️ Loading images for ${institutionsNeedingImages.length} institutions without backend images...`);
            
            const batchSize = 5;
            for (let i = 0; i < institutionsNeedingImages.length; i += batchSize) {
              const batch = institutionsNeedingImages.slice(i, i + batchSize);
              await Promise.all(batch.map(async (institution) => {
                try {
                  const galleryResponse = await apiClient.get(`/images/gallery/institution/${institution.id}`);
                  if (galleryResponse.data.success && galleryResponse.data.images && galleryResponse.data.images.length > 0) {
                    const gallery = galleryResponse.data.images;
                    
                    // 🔥 FIX: Create NEW object instead of mutating original
                    const updatedInstitution = {
                      ...institution,
                      image: gallery[0].url,
                      image_url: gallery[0].url,
                      gallery: gallery
                    };
                    
                    console.log(`✅ Loaded gallery for institution ${institution.id}: ${gallery.length} images`);
                    
                    // Update state progressively with NEW object
                    setInstitutions(prevInstitutions => {
                      const updated = [...prevInstitutions];
                      const instIndex = updated.findIndex(p => p.id === institution.id);
                      if (instIndex !== -1) {
                        updated[instIndex] = updatedInstitution;
                      }
                      return updated;
                    });
                  }
                } catch (imageError) {
                  console.warn(`⚠️ Failed to load images for institution ${institution.id}:`, imageError.message);
                }
              }));
            }
          }
          console.log('✅ Progressive image loading complete');
            // Extract unique filter values from the actual institutions data (after loading images)
          const uniqueTypes = [...new Set(institutionsWithImages.map(inst => inst.type).filter(Boolean))].sort();
          const uniqueCities = [...new Set(institutionsWithImages.map(inst => inst.city).filter(Boolean))].sort();
            // Update filter dropdowns with actual data
          if (uniqueTypes.length > 0) setInstitutionTypes(uniqueTypes);
          if (uniqueCities.length > 0) setCities(uniqueCities);
            return; // Exit early since we already set state
        }
        
        // Count institutions with images on this page
        const institutionsWithImagesCount = finalInstitutions.filter(inst => inst.image || inst.image_url);
        console.log(`📊 INSTITUTIONS WITH IMAGES on this page: ${institutionsWithImagesCount.length}/${finalInstitutions.length}`);
        
        setInstitutions(finalInstitutions);

        // Extract unique filter values from the actual institutions data
        const uniqueTypes = [...new Set(institutionsWithImages.map(inst => inst.type).filter(Boolean))].sort();
        const uniqueCities = [...new Set(institutionsWithImages.map(inst => inst.city).filter(Boolean))].sort();
        
        // Update filter dropdowns with actual data
        if (uniqueTypes.length > 0) setInstitutionTypes(uniqueTypes);
        if (uniqueCities.length > 0) setCities(uniqueCities);

        console.log(`✅ Final result: ${finalInstitutions.length} institutions displayed, total: ${finalInstitutions.length}`);
      } else {
        console.error('❌ API response not successful:', response);
        setInstitutions([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error loading institutions:', err);
      setError(err.message || 'Eroare la încărcarea instituțiilor');
      setInstitutions([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, sort, filters, user]);
  // Initial load and reload when dependencies change
  useEffect(() => {
    fetchInstitutions();
  }, [fetchInstitutions]);  // Handlers
  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    let newFilters;
    
    // Handle checkbox arrays (type, city, organizationType)
    if (type === 'checkbox') {
      const currentArray = filters[name] || [];
      newFilters = {
        ...filters,
        [name]: checked 
          ? [...currentArray, value]  // Add to array
          : currentArray.filter(item => item !== value)  // Remove from array
      };
    } 
    // Handle text input (name)
    else {
      newFilters = { ...filters, [name]: value };
    }
    
    setFilters(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
    
    // 🔧 Update URL with filter parameters for shareable links
    updateURLWithFilters(newFilters);
  };
  
  // 🔧 Function to update URL with current filters
  const updateURLWithFilters = (currentFilters) => {
    const params = new URLSearchParams();
    
    if (currentFilters.name) params.set('name', currentFilters.name);
    
    // Multi-select filters as comma-separated values
    if (currentFilters.type && currentFilters.type.length > 0) {
      params.set('type', currentFilters.type.join(','));
    }
    if (currentFilters.city && currentFilters.city.length > 0) {
      params.set('city', currentFilters.city.join(','));
    }
    if (currentFilters.organizationType && currentFilters.organizationType.length > 0) {
      params.set('organizationType', currentFilters.organizationType.join(','));
    }
    
    const queryString = params.toString();
    const newUrl = queryString ? `/institutii?${queryString}` : '/institutii';
    
    // Update URL without reloading page
    window.history.replaceState({}, '', newUrl);
    
    console.log('🔗 URL updated with filters:', newUrl);
  };
  
  // 🔧 Load filters from URL on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlFilters = {
      name: params.get('name') || '',
      type: params.get('type') || '',
      city: params.get('city') || '',
      country: params.get('country') || '',
      organizationType: params.get('organizationType') || ''
    };
    
    // Only update if URL has filters
    if (Object.values(urlFilters).some(v => v)) {
      console.log('🔗 Loading filters from URL:', urlFilters);
      setFilters(urlFilters);
      setShowFilters(true); // Show filters panel if URL has filters
      setCurrentPage(1); // ✅ Force trigger reload
    }
  }, []); // Run once on mount
    const handleResetFilters = () => {
    const resetFilters = { name: '', type: [], city: [], organizationType: [] };
    setFilters(resetFilters);
    setCurrentPage(1); // Reset to first page when filters are reset
    
    // 🔧 Clear URL parameters when resetting
    window.history.replaceState({}, '', '/institutii');
    console.log('🔗 URL cleared (filters reset)');
  };
  // Admin functionality handlers
  const handleAdd = () => {
    console.log('🔧 InstitutionsPage handleAdd - useSeparatePages:', useSeparatePages);
    
    if (useSeparatePages) {
      console.log('✅ InstitutionsPage - Navigating to separate page');
      navigate('/institutii/nou');
      return;
    }
    
    console.log('📱 InstitutionsPage - Showing modal form');
    setEditInstitution(null);
    setShowForm(true);
  };
  
  const handleEdit = (institution) => {
    // FIX #10: Handle organization editing differently
    if (institution.entity_type === 'organization' || institution.id < 0) {
      console.log('🔍 handleEdit called for organization:', Math.abs(institution.id));
      // For organizations, navigate to organization edit (using positive ID)
      navigate(`/institutii/organizatie/${Math.abs(institution.id)}/edit`);
    } else {
      console.log('🔍 handleEdit called - navigating to inline edit page for institution:', institution.id);
      navigate(`/institutii/${institution.id}/edit`);
    }
  };
    const handleViewInstitution = (institution, e) => {
    e.preventDefault();
    
    console.log('🏛️ [InstitutionsPage] handleViewInstitution called for:', institution.id, 'entity_type:', institution.entity_type);
    console.log('🔧 [InstitutionsPage] useSeparatePages value:', useSeparatePages);
    
    // 🔧 FILTER PERSISTENCE: Save current filters to sessionStorage before navigating
    const currentSearch = window.location.search;
    if (currentSearch) {
      sessionStorage.setItem('institutionsFilters', currentSearch);
      console.log('💾 Saved institutions filters to sessionStorage:', currentSearch);
    } else {
      sessionStorage.removeItem('institutionsFilters');
    }
    
    // FIX #10: Handle organization view differently
    if (institution.entity_type === 'organization' || institution.id < 0) {
      console.log('✅ [InstitutionsPage] This is an organization, navigating to organization detail...');
      // Organizations use positive IDs in their own table, so we need absolute value
      navigate(`/institutii/organizatie/${Math.abs(institution.id)}`);
      return;
    }
    
    if (useSeparatePages) {
      console.log('✅ [InstitutionsPage] Navigating to detail page...');
      navigate(`/institutii/${institution.id}`);
      return;
    }
    
    // Show modal if separate pages are disabled
    console.log('📱 [InstitutionsPage] Showing modal...');
    setSelectedInstitution(institution);
    setShowProfileModal(true);
  };

  const handleDelete = async (id) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sigur vrei să ștergi această instituție?')) return;
    try {
      console.log(' Deleting institution:', id);
      await apiAdapter.deleteInstitution(id);
      setSuccess('Instituția a fost ștearsă cu succes.');
      
      setCurrentPage(1);
      fetchInstitutions(); // Refresh the list
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error(' Error deleting institution:', error);
      setError(error.response?.data?.message || 'Eroare la ștergere.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };

  const handleFormSubmit = async (data) => {
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Form submitted:', data);
      
      if (editInstitution) {
        // Update existing institution - call API directly (no approval flow)
        await apiAdapter.updateInstitution(editInstitution.id, data);
        setSuccess('Instituția a fost actualizată cu succes.');
      } else {
        // Create new institution - call API directly (no approval flow)
        await apiAdapter.createInstitution(data);
        setSuccess('Instituția a fost adăugată cu succes.');
      }
      
      setShowForm(false);
      setEditInstitution(null); // Reset edit state
      setCurrentPage(1);
      fetchInstitutions(); // Refresh the list
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('❌ Error saving institution:', error);
      
      // Don't show error message for duplicate detection (409 status)
      // Let the form handle it with the duplicate modal
      if (error.response?.status !== 409) {
        setError(error.response?.data?.message || error.error || 'Eroare la salvare.');
        
        setTimeout(() => {
          setError(null);
        }, 3000);
      }
      
      // Re-throw error for InstitutionForm to handle
      throw error;
    }
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Instituții', to: '/institutii' },
  ];

  // Calculate results text ONCE in parent, outside toolbar (like ProductionsPage)
  const resultsText = React.useMemo(() => {
    if (total === 0) return '';
    const startIndex = (currentPage - 1) * itemsPerPage + 1;
    const endIndex = Math.min(currentPage * itemsPerPage, total);
    return `${startIndex}-${endIndex} / ${total}`;
  }, [total, currentPage, itemsPerPage]);

  return (
    <StandardPageLayout 
      backgroundColor="bg-gradient-to-b from-primary-50 via-sky-50 to-white"
      title="Instituții"
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      hideTitle={true}
    >{/* Centered Add Button - For Admins and Editors */}
      {canManageContent() && (
        <div className="flex justify-center mb-6">
          <StandardButton
            variant="primary"
            onClick={handleAdd}
            icon="fas fa-plus"
            size="lg"
            className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-6 rounded-md text-base"
          >
            Adaugă instituție
          </StandardButton>
        </div>
      )}

      <div className="pb-6">
        {/* Modern page intro */}
        <div className="mb-4 px-4 xl:px-12 2xl:px-16">
          <div className="flex items-center justify-center gap-3 py-3">
            <div className="hidden sm:block h-px bg-gradient-to-r from-transparent via-primary-300 to-transparent flex-1 max-w-[100px]"></div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <i className="fas fa-building text-primary-500"></i>
              <span className="font-medium">Instituții teatrale din România</span>
              <span className="text-gray-400">•</span>
              <span className="text-primary-600 font-semibold">{total}</span>
              <span className="text-gray-500">înregistrări</span>
            </div>
            <div className="hidden sm:block h-px bg-gradient-to-r from-transparent via-primary-300 to-transparent flex-1 max-w-[100px]"></div>
          </div>
        </div>

        {/* Compact search bar */}
        <div className="mb-1 px-4 xl:px-12 2xl:px-16">
          <StandardCard className="shadow-sm border border-gray-200 rounded-lg bg-white" noPadding>
            <div className="p-2">
              <div className="relative">
                <input
                  type="text"
                  name="search"
                  value={filters.search}
                  onChange={handleFilterChange}
                  placeholder="Caută instituții..."
                  className="w-full h-[32px] px-8 text-sm leading-5 rounded-md border border-gray-300 bg-white shadow-sm text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
                />
                <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                  <i className="fas fa-search text-xs"></i>
                </div>
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => setFilters({ ...filters, search: '' })}
                    className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <i className="fas fa-times text-xs"></i>
                  </button>
                )}
              </div>
            </div>
          </StandardCard>
        </div>

        {/* Content wrapper with better centering and responsive max-width */}
        <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16">
          
          <div className="flex flex-col lg:flex-row gap-6">            {/* Better positioned Filters Sidebar - reduced width */}            <div className={`${!showFilters && 'hidden'} transition-all duration-300 lg:w-64 flex-shrink-0`}>              <div className="sticky top-4">                <StandardCard className="shadow-sm border border-gray-200 rounded-lg bg-white overflow-hidden" noPadding>
                  <div className="filter-header-padding bg-gray-50 border-b border-gray-200">
                    <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                      <i className="fas fa-sliders-h text-gray-500 text-xs"></i>
                      <span>Filtre avansate</span>
                    </h3>
                  </div>                  {/* Manual compact filters implementation with Checkboxes */}
                  <div className="filter-body-padding space-y-4">
                    
                    {/* Type Filter - Checkboxes */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-2">
                        <i className="fas fa-theater-masks mr-1 text-gray-500"></i>
                        Tip instituție
                        {filters.type.length > 0 && (
                          <span className="ml-1 text-blue-600">({filters.type.length})</span>
                        )}
                      </label>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {institutionTypes.map(type => (
                          <label key={type.value} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded">
                            <input
                              type="checkbox"
                              name="type"
                              value={type.value}
                              checked={filters.type.includes(type.value)}
                              onChange={handleFilterChange}
                              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <span className="text-xs text-gray-700">{type.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* City Filter - Checkboxes */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-2">
                        <i className="fas fa-map-marker-alt mr-1 text-gray-500"></i>
                        Oraș
                        {filters.city.length > 0 && (
                          <span className="ml-1 text-blue-600">({filters.city.length})</span>
                        )}
                      </label>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {cities.map(city => (
                          <label key={city.value} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded">
                            <input
                              type="checkbox"
                              name="city"
                              value={city.value}
                              checked={filters.city.includes(city.value)}
                              onChange={handleFilterChange}
                              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <span className="text-xs text-gray-700">{city.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* FIX #10: Entity Type Filter - Institution vs Organization */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-2">
                        <i className="fas fa-layer-group mr-1 text-gray-500"></i>
                        Categorie
                      </label>
                      <div className="space-y-1.5">
                        {entityTypes.map(entityType => (
                          <label key={entityType.value} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded">
                            <input
                              type="radio"
                              name="entityType"
                              value={entityType.value}
                              checked={filters.entityType === entityType.value}
                              onChange={handleFilterChange}
                              className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                            <span className="text-xs text-gray-700">{entityType.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Organization Type Filter - Checkboxes (Independent/State) */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-2">
                        <i className="fas fa-building mr-1 text-gray-500"></i>
                        Tip organizație
                        {filters.organizationType.length > 0 && (
                          <span className="ml-1 text-blue-600">({filters.organizationType.length})</span>
                        )}
                      </label>
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded">
                          <input
                            type="checkbox"
                            name="organizationType"
                            value="public"
                            checked={filters.organizationType.includes('public')}
                            onChange={handleFilterChange}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-xs text-gray-700">Stat (Publică)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded">
                          <input
                            type="checkbox"
                            name="organizationType"
                            value="private"
                            checked={filters.organizationType.includes('private')}
                            onChange={handleFilterChange}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-xs text-gray-700">Independent (Privată)</span>
                        </label>
                      </div>
                    </div>

                    {/* Reset Button */}
                    <button
                      onClick={handleResetFilters}
                      className="w-full text-white font-medium mt-4 py-2 rounded-md transition-colors duration-300 text-sm hover:opacity-90"
                      style={{ background: 'rgb(44, 82, 130)' }}
                    >
                      <i className="fas fa-eraser mr-1"></i>
                      Resetează filtrele
                    </button>
                  </div>
                </StandardCard>
              </div>
            </div>            {/* Compact Main Content */}
            <div className="flex-1 min-w-0">              {/* Toolbar - Consistent with ProductionsPage */}
              <InstitutionsToolbar
                showFilters={showFilters}
                setShowFilters={setShowFilters}
                resultsText={resultsText}
                viewMode={viewMode}
                setViewMode={setViewMode}
                sort={sort}
                setSort={setSort}
              />

              {/* Success and error messages */}
              {success && (
                <StandardAlert 
                  type="success" 
                  dismissible 
                  onDismiss={() => setSuccess('')}
                  className="mb-3"
                >
                  {success}
                </StandardAlert>
              )}
              {error && (
                <StandardAlert 
                  type="error" 
                  dismissible 
                  onDismiss={() => setError(null)}
                  className="mb-3"
                >
                  {error}
                </StandardAlert>              )}
              <StandardCard className="mb-3" noPadding>
                {loading ? (
                  <div className="text-center text-gray-400 text-base font-medium py-8 animate-pulse">
                    Încărcăm conținutul...
                  </div>
                ) : institutions.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Nu există instituții disponibile.
                  </div>
                ) : (
                  <>
                    {/* Institutions Display */}
                    {viewMode === 'cards' ? (                      <div className={`grid gap-2 sm:gap-3 p-1.5 sm:p-2 ${showFilters
                        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      }`}>                        {institutions.map(institution => (
                          <StandardCard
                            key={institution.id}
                            className="overflow-hidden cursor-pointer"
                            hoverable
                            noPadding                            onClick={(e) => handleViewInstitution(institution, e)}                          >                            <div className="relative h-10 sm:h-12 bg-gradient-to-br from-gray-50 to-sky-50" style={{ overflow: 'hidden' }}>
                              {(() => {
                                const imageUrl = getImageUrl(institution);
                                  return imageUrl ? (
                                  <img 
                                    src={imageUrl} 
                                    alt={institution.name} 
                                    className="w-full h-full object-cover"
                                    style={{
                                      objectFit: 'cover',
                                      objectPosition: 'center',
                                      display: 'block'
                                    }}
                                    onError={(e) => {
                                      console.log(`❌ Image failed to load for institution ${institution.id}: ${imageUrl}`);
                                      e.target.style.display = 'none';
                                      e.target.nextSibling.style.display = 'flex';
                                    }}
                                    onLoad={() => {
                                      console.log(`✅ Image loaded successfully for institution ${institution.id}: ${imageUrl}`);
                                    }}
                                  />
                                ) : null;                              })()}
                              <div 
                                className="flex justify-center items-center h-10 sm:h-12 text-gray-300 absolute inset-0"
                                style={{ display: 'none' }}
                              >
                                <i className="fas fa-building text-2xl"></i>
                              </div>{canEditContent(institution.id) && (
                                <div className="absolute top-2 right-2 flex space-x-1">                                  <StandardButton
                                    onClick={(e) => { e.stopPropagation(); handleEdit(institution); }}
                                    variant="ghost"
                                    size="sm"
                                    className="bg-white bg-opacity-90 rounded-full min-h-[32px] min-w-[32px] flex items-center justify-center p-1"
                                    icon="fas fa-edit"
                                  >                                    Editează
                                  </StandardButton>
                                  {isAdmin() && (
                                    <StandardButton
                                      onClick={(e) => { e.stopPropagation(); handleDelete(institution.id); }}
                                      variant="ghost"
                                      size="sm"
                                      className="bg-white bg-opacity-90 rounded-full hover:text-red-600 min-h-[32px] min-w-[32px] flex items-center justify-center p-1"
                                      icon="fas fa-trash-alt"
                                    >
                                      Șterge
                                    </StandardButton>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="p-4">
                              <h3 className="text-sm font-semibold text-gray-900 leading-tight hover:text-primary-600">
                                {institution.name}
                              </h3>
                              
                              <div className="mt-2 flex flex-wrap gap-1">
                                {/* FIX #10: Show entity type badge for organizations */}
                                {institution.entity_type === 'organization' && (
                                  <span className="inline-block px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded-full font-medium">
                                    <i className="fas fa-users mr-1"></i>Organizație
                                  </span>
                                )}
                                {institution.type_name && (
                                  <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {institution.type_name}
                                  </span>
                                )}
                                {institution.type && !institution.type_name && (
                                  <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {institution.type}
                                  </span>
                                )}
                              </div>
                                <div className="text-xs text-gray-600 mt-2 space-y-1">
                                {institution.city && (
                                  <p><i className="fas fa-map-marker-alt mr-1"></i>{institution.city}</p>
                                )}
                                {institution.country && (
                                  <p><i className="fas fa-flag mr-1"></i>{institution.country}</p>
                                )}
                                {institution.address && (
                                  <p><i className="fas fa-location-dot mr-1"></i>{institution.address}</p>
                                )}
                                {institution.founded_year && (
                                  <p><i className="fas fa-calendar mr-1"></i>Înființată: {institution.founded_year}</p>
                                )}
                              </div>
                              
                              {(institution.website || institution.phone) && (
                                <div className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-100">
                                  {institution.website && (
                                    <p className="truncate"><i className="fas fa-globe mr-1"></i>{institution.website}</p>
                                  )}
                                  {institution.phone && (
                                    <p><i className="fas fa-phone mr-1"></i>{institution.phone}</p>
                                  )}
                                </div>
                              )}
                            </div>
                          </StandardCard>
                        ))}                      </div>                    ) : (                      <div className="p-1.5 sm:p-2 space-y-1">
                        {institutions.map(institution => {
                          return (                            <div 
                              key={institution.id} 
                              className="border border-gray-300 rounded-lg p-1.5 sm:p-2 hover:bg-gray-50 hover:border-primary-400 transition-all cursor-pointer max-w-full overflow-hidden shadow-sm"
                              onClick={(e) => handleViewInstitution(institution, e)}
                            >
                              <div className="flex items-start justify-between gap-3">                                {/* ✅ LIST VIEW SIMPLIFIED - No photo, no city, no country */}
                                <div className="flex items-start gap-0 flex-1 min-w-0">
                                  {/* Content - Simplified list view (no photo, no city) */}
                                  <div className="flex-1 min-w-0 space-y-0.5">
                                  <h3 className="text-sm font-semibold text-gray-900 hover:text-primary-600 truncate">
                                    {institution.name}
                                    {/* FIX #10: Show organization badge inline in list view */}
                                    {institution.entity_type === 'organization' && (
                                      <span className="ml-2 inline-block px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded-full font-medium">
                                        <i className="fas fa-users mr-1"></i>Org
                                      </span>
                                    )}
                                  </h3>
                                  <div className="space-y-0.5">
                                    {(institution.type_name || institution.type) && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Tip:</span> {institution.type_name || institution.type}
                                      </p>
                                    )}
                                    {institution.website && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Website:</span>{' '}
                                        <a 
                                          href={institution.website.startsWith('http') ? institution.website : `https://${institution.website}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-blue-600 hover:text-blue-800 hover:underline"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <i className="fas fa-external-link-alt mr-1"></i>
                                          {institution.website}
                                        </a>
                                      </p>
                                    )}
                                    {institution.address && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Adresă:</span> {institution.address}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Action Buttons - Compact vertical stack for mobile */}
                              {canEditContent(institution.id) && (
                                <div className="flex flex-col gap-1 flex-shrink-0">                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleEdit(institution); }}
                                    className="px-2 py-1 flex items-center justify-start text-gray-400 hover:text-blue-600 transition-colors rounded text-xs whitespace-nowrap"
                                    title="Editează"
                                  >                                    <i className="fas fa-edit text-xs mr-1"></i>
                                    Editează
                                  </button>
                                  {isAdmin() && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleDelete(institution.id); }}
                                      className="px-2 py-1 flex items-center justify-start text-gray-400 hover:text-red-600 transition-colors rounded text-xs whitespace-nowrap"
                                      title="Șterge"
                                    >
                                      <i className="fas fa-trash-alt text-xs mr-1"></i>
                                      Șterge
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          );
                        })}
                      </div>                    )}                    {/* Pagination - Visible for all users when there are multiple pages */}
                    {total > itemsPerPage && (
                      <div className="flex justify-center items-center mt-3 space-x-2">
                        <StandardButton
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          variant="ghost"
                          size="sm"
                          className="text-primary-600 disabled:text-gray-400"
                        >
                          <i className="fas fa-chevron-left mr-1"></i>
                          Anterior
                        </StandardButton>
                        
                        <div className="flex space-x-1">
                          {(() => {
                            const totalPages = Math.ceil(total / itemsPerPage);
                            const pages = [];
                            
                            if (totalPages <= 7) {
                              for (let i = 1; i <= totalPages; i++) {
                                pages.push(i);
                              }
                            } else {
                              if (currentPage <= 4) {
                                pages.push(1, 2, 3, 4, 5, '...', totalPages);
                              } else if (currentPage >= totalPages - 3) {
                                pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
                              } else {
                                pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
                              }
                            }
                            
                            return pages.map((page, index) => (
                              page === '...' ? (
                                <span key={`ellipsis-${index}`} className="px-3 py-1 text-gray-500">...</span>
                              ) : (
                                <button
                                  key={`page-${index}-${page}`}
                                  onClick={() => setCurrentPage(page)}
                                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                                    currentPage === page
                                      ? 'bg-primary-600 text-white'
                                      : 'text-primary-600 hover:bg-primary-50'
                                  }`}
                                >
                                  {page}
                                </button>
                              )
                            ));
                          })()}
                        </div>
                        
                        <StandardButton
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(total / itemsPerPage)))}
                          disabled={currentPage === Math.ceil(total / itemsPerPage)}
                          variant="ghost"
                          size="sm"
                          className="text-primary-600 disabled:text-gray-400"
                        >
                          Urmator
                          <i className="fas fa-chevron-right ml-1"></i>
                        </StandardButton>
                      </div>
                    )}
                  </>
                )}
              </StandardCard>
            </div>
          </div>
        </div>
      </div>      {/* 80% Width Form Modal to match admin layout */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Header similar to AdminLayout */}
              <div className="bg-white border-b border-gray-200 px-4 lg:px-6 xl:px-8 py-4 rounded-t-lg flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                      {editInstitution ? "Editează instituția" : "Adaugă instituție nouă"}
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      {editInstitution ? 'Modifică informațiile despre instituție' : 'Completează formularul pentru a adăuga o instituție nouă'}
                    </p>
                  </div>
                  <StandardButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowForm(false)}
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
                    aria-label="Închide formularul"
                  >
                    <i className="fas fa-times" aria-hidden="true"></i>
                    <span className="sr-only">Închide</span>
                  </StandardButton>
                </div>
              </div>
              
              {/* Content area */}
              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
                <InstitutionForm 
                  institution={editInstitution} 
                  onSubmit={handleFormSubmit} 
                  onCancel={() => setShowForm(false)}
                  buttonText={editInstitution ? 'Salvează modificările' : 'Adaugă'} 
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Institution Profile Modal */}
      {showProfileModal && (
        <ProfileModal
          institution={selectedInstitution}
          open={showProfileModal}
          onClose={() => setShowProfileModal(false)}
        />
      )}
    </StandardPageLayout>
  );
};

export default InstitutionsPage;
