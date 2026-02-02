import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContentAccess } from '../hooks/useContentAccess';
import ProductionForm from '../components/productions/ProductionForm';
import ProfileModal from '../components/productions/ProfileModal';
import SearchableSelect from '../components/common/SearchableSelect';

import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
import { useContentApproval } from '../services/contentApprovalService';
import { 
  StandardCard, 
  StandardButton,
  StandardAlert
} from '../components/common';
import FlexibleDateInput from '../components/common/FlexibleDateInput';
import StandardPageLayout from '../components/layout/StandardPageLayout';

// Toolbar Component - Simple and clean layout
const ProductionsToolbar = React.memo(({ 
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
              <i className="fas fa-theater-masks mr-2 text-primary-600"></i>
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
              onClick={() => {
                // Toggle între premiereDesc și premiereAsc
                if (sort === 'premiereDesc') {
                  setSort('premiereAsc');
                } else {
                  setSort('premiereDesc');
                }
              }}
              size="sm"
              variant={sort === 'premiereDesc' || sort === 'premiereAsc' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title={sort === 'premiereAsc' ? "Cele mai vechi primele" : "Cele mai noi primele"}
            >
              <i className={`fas ${sort === 'premiereAsc' ? 'fa-sort-numeric-up' : 'fa-sort-numeric-down'}`}></i>
              <span className="ml-2 hidden md:inline">Premieră</span>
              {(sort === 'premiereDesc' || sort === 'premiereAsc') && (
                <i className={`fas ${sort === 'premiereAsc' ? 'fa-arrow-up' : 'fa-arrow-down'} ml-1 text-xs`}></i>
              )}
            </StandardButton>
            <StandardButton
              onClick={() => setSort('titleAsc')}
              size="sm"
              variant={sort === 'titleAsc' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title="A-Z"
            >
              <i className="fas fa-sort-alpha-down"></i>
              <span className="ml-2 hidden md:inline">A-Z</span>
            </StandardButton>
            <StandardButton
              onClick={() => setSort('titleDesc')}
              size="sm"
              variant={sort === 'titleDesc' ? 'primary' : 'secondary'}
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
              title="Adăugate recent"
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

ProductionsToolbar.displayName = 'ProductionsToolbar';

const ProductionsPage = () => {
  console.log('ProductionsPage component loaded successfully');
    const navigate = useNavigate();
  const { canManageContent, canEditContent } = useContentAccess();
  const { handleFormSubmission } = useContentApproval();
    // State for productions and filters
  const [productions, setProductions] = useState([]);  const [genres, setGenres] = useState([]);
  const [types, setTypes] = useState([]);
  const [cities, setCities] = useState([]);  const [institutions, setInstitutions] = useState([]);
  const [years, setYears] = useState([]);
  const [seasons, setSeasons] = useState([]); // NEW: Seasons dropdown options
  const [performanceTypes, setPerformanceTypes] = useState([]); // FIX #12: Performance types filter
  const [sort, setSort] = useState('premiereDesc'); // 🔧 DEFAULT CRONOLOGIC: Cele mai recente primele (cerință utilizator)
  const [total, setTotal] = useState(0);const [loading, setLoading] = useState(true);  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');  const [showFilters, setShowFilters] = useState(false); // Filters collapsed by default
  const [viewMode, setViewMode] = useState('list'); // 'cards' or 'list'
  // Updated filters state to match search field name
  const [filters, setFilters] = useState({
    search: '',
    genre: '',
    type: '',
    city: '',
    year: '',
    season: '',
    premiereDate: '',
    premiereDateFrom: '', // NEW: Time interval filter - from
    premiereDateTo: '', // NEW: Time interval filter - to
    institution: '',
    performanceType: '', // FIX #12: Performance type filter
    hasImages: false
  });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
    // Admin functionality states
  const [editProduction, setEditProduction] = useState(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    // Profile modal state
  const [selectedProduction, setSelectedProduction] = useState(null);  const [showProfileModal, setShowProfileModal] = useState(false);
    // Pre-load functionality no longer needed - using direct API calls
  // useEffect for settings pre-load removed
    // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        console.log('🔍 STARTING: Setting up production filter options...');
        console.log('🔍 API CALL: Calling apiAdapter.getProductionFilterOptions()...');
        
        // Use the new dedicated filter options endpoint
        const filterOptionsResponse = await apiAdapter.getProductionFilterOptions();
        console.log('🔍 API RESPONSE: Production filter options response:', filterOptionsResponse);        if (filterOptionsResponse.success && filterOptionsResponse.data) {
          const { genres, types, cities, institutions, years, performanceTypes, seasons } = filterOptionsResponse.data;
          
          console.log('🔍 Raw filter options received:', filterOptionsResponse.data);
          console.log('🔍 Individual arrays:', { genres, types, cities, institutions, years, performanceTypes, seasons });          setGenres(genres || []);
          setTypes(types || []);
          setCities(cities || []);
          setInstitutions(institutions || []);
          setYears(years || []);
          setSeasons(seasons || []); // NEW: Set seasons
          setPerformanceTypes(performanceTypes || []); // FIX #12
            console.log('✅ Production filter options loaded from dedicated endpoint:', {
            genres: genres?.length || 0,
            types: types?.length || 0,
            cities: cities?.length || 0,
            institutions: institutions?.length || 0,
            years: years?.length || 0,
            seasons: seasons?.length || 0, // NEW
            performanceTypes: performanceTypes?.length || 0 // FIX #12
          });
          
          // Debug: check actual array contents
          console.log('🔍 Genres array:', genres);
          console.log('🔍 Types array:', types);
          console.log('🔍 Cities array:', cities);
          console.log('🔍 Institutions array:', institutions?.slice(0, 5), '...');
          
          // Debug: check if state was actually set
          setTimeout(() => {
            console.log('🔍 State check after setting - this should show the current state');
          }, 100);
        } else {
          // Fallback if endpoint fails
          setGenres(['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet']);          setTypes(['Spectacol teatral', 'Operă', 'Balet', 'Concert', 'Recital']);          setCities(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);          setInstitutions(['Teatrul Național', 'Opera Națională', 'Teatrul Bulandra']);
            console.log('⚠️ Using fallback production filter options');
        }
      } catch (error) {
        console.error('❌ Error loading production filter options:', error);
          // Fallback options
        setGenres(['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet']);
        setTypes(['Spectacol teatral', 'Operă', 'Balet', 'Concert', 'Recital']);
        setCities(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
        setInstitutions(['Teatrul Național', 'Opera Națională', 'Teatrul Bulandra']);
      }
    };
    
    fetchOptions();
  }, []); // Run once on mount
  // Debug: Monitor state changes
  useEffect(() => {
    console.log('🔍 State updated - genres:', genres?.length || 0, genres?.slice(0, 3));
    console.log('🔍 State updated - types:', types?.length || 0, types?.slice(0, 3));
    console.log('🔍 State updated - cities:', cities?.length || 0, cities?.slice(0, 3));
    console.log('🔍 State updated - institutions:', institutions?.length || 0, institutions?.slice(0, 3));
  }, [genres, types, cities, institutions]);
  
  // Load productions - FIXED: Removed user/getUserInstitution from dependencies to prevent race conditions
  const loadProductions = useCallback(async () => {
    const startTime = Date.now();
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Loading productions...', { filters, sort, currentPage, itemsPerPage, startTime });
      console.log('🔍 PAGINATION - Current Page:', currentPage, 'Items Per Page:', itemsPerPage);
      console.log('🔍 PAGINATION - Offset will be:', (currentPage - 1) * itemsPerPage);
        // Prepare API parameters
      const apiParams = {
        page: currentPage,
        limit: itemsPerPage,
        sort,
        search: filters.search || undefined,
        genre: filters.genre || undefined,
        type: filters.type || undefined,
        city: filters.city || undefined,
        year: filters.year || undefined,
        season: filters.season || undefined,
        premiereDate: filters.premiereDate || undefined,
        premiereDateFrom: filters.premiereDateFrom || undefined, // NEW: Time interval
        premiereDateTo: filters.premiereDateTo || undefined, // NEW: Time interval
        institution: filters.institution || undefined,
        performanceType: filters.performanceType || undefined
      };
        console.log('🌐 Making API call with params:', apiParams);
      console.log('🔍 [ProductionsPage] SORT VALUE BEING SENT:', sort);
      console.log('🔍 [ProductionsPage] apiParams.sort:', apiParams.sort);
      
      const response = await apiAdapter.getAllProductions(apiParams);
      
      console.log('📦 API Response for page', currentPage, ':', {
        success: response.success,
        dataLength: response.data?.length || 0,
        total: response.pagination?.total || 0,
        currentPage: response.pagination?.page || 0,
        totalPages: response.pagination?.totalPages || 0
      });

      if (response.success) {
        let validatedProductions = [...response.data];
        console.log(`📊 Received ${validatedProductions.length} productions from API for page ${currentPage}`);
        
        // Filter out productions with invalid IDs ONLY
        validatedProductions = validatedProductions.filter(p => {
          const hasValidId = p.id && typeof p.id === 'number';
          if (!hasValidId) {
            console.error('🚫 Invalid ID:', p.id, 'for production:', p.title);
          }
          return hasValidId;
        });
          console.log(`✅ Setting ${validatedProductions.length} valid productions for page ${currentPage}`);
        console.log(`🔍 First 3 productions:`, validatedProductions.slice(0, 3).map(p => ({ id: p.id, title: p.title })));
        
        // Set total from pagination
        setTotal(response.pagination?.total || response.total || validatedProductions.length);
          // Set productions immediately - UI shows instantly
        setProductions(validatedProductions);
        console.log(`✅ Productions state updated with ${validatedProductions.length} items for page ${currentPage}`);
        setLoading(false);
        
        // 🚀 PERFORMANCE FIX: Fire-and-forget background image loading (non-blocking)
        const loadImagesInBackground = async () => {
          const batchSize = 10;
          for (let i = 0; i < validatedProductions.length; i += batchSize) {
            const batch = validatedProductions.slice(i, i + batchSize);
            
            // Fire all requests in parallel, don't wait for results
            Promise.all(batch.map(async (production) => {
              if (!production.id || typeof production.id !== 'number') return;
              
              try {
                const galleryResponse = await apiClient.get(`/images/gallery/production/${production.id}`);
                if (galleryResponse.data.success && galleryResponse.data.images?.length > 0) {
                  const gallery = galleryResponse.data.images;
                  
                  // Update state individually when each image loads
                  setProductions(prevProductions => 
                    prevProductions.map(p => 
                      p.id === production.id 
                        ? {
                            ...p,
                            image: gallery[0].url,
                            image_url: gallery[0].url,
                            images: gallery.map(img => ({ url: img.url })),
                            gallery: gallery
                          }
                        : p
                    )
                  );
                }
              } catch (imageError) {
                // Silently ignore 404s
                if (imageError.response?.status !== 404) {
                  console.warn('⚠️ Image load error for production:', production.id);
                }
              }
            })).catch(() => {}); // Ignore batch errors
            
            // Small delay between batches to avoid overwhelming the server
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          console.log('✅ Background image loading completed for page', currentPage);
        };
        
        // Start loading images in background WITHOUT awaiting
        loadImagesInBackground();
      } else {
        console.error('❌ API response not successful:', response);
        setProductions([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error loading productions:', err);
      console.error('❌ Error details:', {
        message: err.message,
        code: err.code,
        response: err.response?.status,
        responseData: err.response?.data,
        isTimeout: err.code === 'ECONNABORTED'
      });
      
      // Check for different error types
      let errorMessage = 'Eroare la încărcarea spectacolelor';
      let isTimeoutError = false;
      
      if (err.code === 'ECONNABORTED') {
        // Client-side timeout
        errorMessage = 'Timeout - încărcarea durează prea mult. Încercați din nou sau navigați la o pagină mai apropiată de început.';
        isTimeoutError = true;
      } else if (err.response?.status === 504 || err.response?.data?.code === 'QUERY_TIMEOUT') {
        // Server-side query timeout
        errorMessage = err.response?.data?.message || 'Interogarea a durat prea mult. Încercați să navigați la o pagină mai apropiată de început sau aplicați filtre.';
        isTimeoutError = true;
      } else if (err.response?.status >= 500) {
        errorMessage = 'Eroare de server. Încercați din nou mai târziu.';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      
      // For timeout errors on high page numbers, suggest going to first page
      if (isTimeoutError && currentPage > 100) {
        console.log('⚠️ Timeout on high page number. Consider offering navigation to first page.');
      }
      
      setProductions([]);
      setTotal(0);
    } finally {
      console.log('🏁 loadProductions finished, setting loading to false');
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, sort, filters]);
  
  // Trigger reload when dependencies change
  // loadProductions already includes all dependencies in its useCallback
  useEffect(() => {
    console.log('🔄 useEffect triggered - Page:', currentPage, 'Sort:', sort, 'Filters:', Object.keys(filters).filter(k => filters[k]).length);
    loadProductions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadProductions]);  // Handle filter changes
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    
    // 🔧 BUG FIX: Validate year input to prevent NaN errors
    if (name === 'year') {
      // Only allow empty string or valid 4-digit years
      if (value !== '' && (!/^\d{1,4}$/.test(value) || value.length > 4)) {
        return; // Ignore invalid input
      }
    }
    
    const newFilters = { ...filters, [name]: value };
    setFilters(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
    
    // 🔧 BUG FIX #5: Update URL with filter parameters for shareable links
    updateURLWithFilters(newFilters);
  };

  // 🔧 BUG FIX #5: Function to update URL with current filters
  const updateURLWithFilters = (currentFilters) => {
    const params = new URLSearchParams();
    
    if (currentFilters.search) params.set('search', currentFilters.search);
    if (currentFilters.genre) params.set('genre', currentFilters.genre);
    if (currentFilters.type) params.set('type', currentFilters.type);
    if (currentFilters.city) params.set('city', currentFilters.city);
    // 🔧 BUG FIX: Only add year to URL if it's a valid number
    if (currentFilters.year && !isNaN(parseInt(currentFilters.year))) {
      params.set('year', currentFilters.year);
    }
    if (currentFilters.season) params.set('season', currentFilters.season);
    if (currentFilters.premiereDate) params.set('premiereDate', currentFilters.premiereDate);
    if (currentFilters.institution) params.set('institution', currentFilters.institution);
    if (currentFilters.performanceType) params.set('performanceType', currentFilters.performanceType); // FIX #12
    if (currentFilters.hasImages) params.set('hasImages', 'true');
    
    const queryString = params.toString();
    const newUrl = queryString ? `/spectacole?${queryString}` : '/spectacole';
    
    // Update URL without reloading page
    window.history.replaceState({}, '', newUrl);
    
    console.log('🔗 URL updated with filters:', newUrl);
  };  // 🔧 BUG FIX #5: Load filters from URL on mount AND on browser back/forward
  useEffect(() => {
    const loadFiltersFromURL = () => {
      const params = new URLSearchParams(window.location.search);
      
      // 🔧 BUG FIX: Validate year parameter from URL
      const yearParam = params.get('year');
      const validYear = yearParam && !isNaN(parseInt(yearParam)) ? yearParam : '';
        const urlFilters = {
        search: params.get('search') || '',
        genre: params.get('genre') || '',
        type: params.get('type') || '',
        city: params.get('city') || '',
        year: validYear,
        season: params.get('season') || '',
        premiereDate: params.get('premiereDate') || '',
        institution: params.get('institution') || '',
        performanceType: params.get('performanceType') || '', // FIX #12
        hasImages: params.get('hasImages') === 'true'
      };
        // Only update if URL has filters
      if (Object.values(urlFilters).some(v => v)) {
        console.log('🔗 Loading filters from URL:', urlFilters);
        setFilters(urlFilters);
        setShowFilters(true); // Show filters panel if URL has filters
        // ✅ FIX: Reset to page 1 when loading from URL to trigger loadProductions
        setCurrentPage(1);
        // 🔧 NEW FIX: Force reload after setting filters from URL
        setTimeout(() => {
          console.log('🔄 Force reloading productions after URL filter load');
          loadProductions();
        }, 100);
      }
    };
    
    // Load on mount
    loadFiltersFromURL();
    
    // 🔧 NEW: Listen for browser back/forward navigation
    const handlePopState = () => {
      console.log('🔙 Browser navigation detected, reloading filters from URL');
      loadFiltersFromURL();
    };
      window.addEventListener('popstate', handlePopState);
    
    // Cleanup listener on unmount
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount - loadProductions will be called automatically when filters change
    // Handle reset filters
  const handleResetFilters = () => {
    const resetFilters = {
      search: '',
      genre: '',
      type: '',
      city: '',
      year: '',
      season: '',
      premiereDate: '',
      institution: '',
      hasImages: false
    };
    setFilters(resetFilters);
    setCurrentPage(1);
    
    // 🔧 BUG FIX #5: Clear URL parameters when resetting
    window.history.replaceState({}, '', '/spectacole');
    console.log('🔗 URL cleared (filters reset)');
  };
  const handleViewProduction = useCallback((production, e) => {
    e.preventDefault();
    e.stopPropagation();
      console.log('🎯 [ProductionsPage] handleViewProduction called with:', {
      productionId: production.id,
      productionTitle: production.display_title || production.title_ro || production.title,
      currentPath: window.location.pathname,
      targetUrl: `/spectacole/${production.id}`
    });
    
    // Validate production ID
    if (!production.id) {
      console.error('❌ Production ID is missing:', production);
      return;
    }
    
    try {
      // 🔧 FILTER PERSISTENCE: Save current filters to sessionStorage before navigating
      const currentSearch = window.location.search;
      if (currentSearch) {
        sessionStorage.setItem('productionsFilters', currentSearch);
        console.log('💾 Saved filters to sessionStorage:', currentSearch);
      } else {
        sessionStorage.removeItem('productionsFilters');
      }
      
      console.log('✅ [ProductionsPage] Navigating directly to detail page:', production.id);
      navigate(`/spectacole/${production.id}`, { replace: false });
    } catch (error) {
      console.error('❌ Navigation error:', error);
    }
  }, [navigate]);
  // Handle add production
  const handleAdd = async () => {
    try {
      // Check if separate pages are enabled using apiAdapter
      console.log('🔍 Checking homepage settings for use_separate_pages...');
      const settingsResponse = await apiAdapter.getHomepageSettings();
      
      if (settingsResponse.success) {
        const useSeparatePages = settingsResponse.data?.use_separate_pages === true;
        console.log('✅ Homepage settings retrieved:', { use_separate_pages: useSeparatePages });
        
        if (useSeparatePages) {
          // Navigate to add page instead of modal
          console.log('🚀 Navigating to separate add page: /spectacole/nou');
          navigate('/spectacole/nou');
          return;
        } else {
          console.log('📝 Opening modal form (use_separate_pages is false)');
        }
      } else {
        console.warn('⚠️ Settings response not successful, defaulting to modal');
      }
    } catch (error) {
      console.error('❌ Error checking settings:', error);
      // Continue to show modal on error
    }
    
    // Show modal if separate pages are disabled or error occurred
    setEditProduction(null);
    setIsFormModalOpen(true);
  };
    // Handle edit production
  const handleEdit = (production) => {
    console.log('🔍 handleEdit called - navigating to inline edit page for production:', production.id);
    // Navigate to inline edit page instead of showing modal
    navigate(`/spectacole/${production.id}/edit`);
  };
  // Handle delete production
  const handleDelete = async (id) => {
    if (!canManageContent()) return;
    
    // Validate production ID before proceeding
    if (!id || id === 'undefined' || id === 'null' || typeof id !== 'number') {
      console.error('❌ Cannot delete production: Invalid ID provided', { 
        id, 
        type: typeof id,
        isNumber: typeof id === 'number',
        isNull: id === null,
        isUndefined: id === undefined
      });
      setError('Eroare: ID spectacol invalid. Acest spectacol a fost probabil deja șters. Vă rugăm să reîncărcați pagina (F5).');
      setTimeout(() => setError(''), 8000);
      // Force reload productions to clear stale data
      setTimeout(() => loadProductions(), 1000);
      return;
    }
    
    console.log('🗑️ Delete requested for production ID:', id, 'Type:', typeof id);
    
    // Check if production still exists in current state
    const productionExists = productions.find(p => p.id === id);
    if (!productionExists) {
      console.error('❌ Production not found in current state:', id);
      setError('Spectacolul nu a fost găsit în lista curentă. Se reîncarcă lista...');
      setTimeout(() => setError(''), 5000);
      loadProductions();
      return;
    }
    
    if (!window.confirm(`Sigur doriți să ștergeți spectacolul "${productionExists.title_ro || productionExists.title || 'fără titlu'}"?`)) {
      console.log('❌ Delete cancelled by user');
      return;
    }
    
    try {
      console.log('🗑️ Deleting production:', id, '- Title:', productionExists.title_ro || productionExists.title);
      const response = await apiAdapter.deleteProduction(id);
      if (response.success) {
        setSuccess('Spectacol șters cu succes');
        
        // Remove from local state immediately to prevent double-click
        setProductions(prevProductions => prevProductions.filter(p => p.id !== id));
        
        // Reload to get fresh data from server
        setTimeout(() => {
          setCurrentPage(1);
          loadProductions();
        }, 500);
        
        // Clear success message after 5 seconds
        setTimeout(() => {
          setSuccess('');
        }, 5000);
      }
    } catch (err) {
      console.error('❌ Error deleting production:', err);
      setError(err.response?.data?.message || 'Eroare la ștergerea spectacolului');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError('');
      }, 3000);
    }
  };

  // Handle form submit
  const handleFormSubmit = async (formData) => {
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Form submitted:', formData);
      let response;
      
      if (editProduction) {
        // Update existing production - handle through approval service
        response = await handleFormSubmission('production', formData, async (data) => {
          return await apiAdapter.updateProduction(editProduction.id, data);
        }, {
          metadata: { 
            action: 'update',
            entity_id: editProduction.id,
            entity_name: editProduction.display_title || editProduction.title_ro || editProduction.title
          }
        });
        
        if (response.status === 'pending_approval') {
          setSuccess('Modificările la spectacol au fost trimise pentru aprobare. Veți fi notificat când vor fi aprobate.');
        } else {
          setSuccess('Spectacol actualizat cu succes');
        }      } else {
        // Create new production - handle through approval service
        response = await handleFormSubmission('production', formData, async (data) => {
          return await apiAdapter.createProduction(data);
        }, {
          metadata: { 
            action: 'create',
            entity_name: formData.title
          }
        });
        
        if (response.status === 'pending_approval') {
          setSuccess('Spectacolul a fost trimis pentru aprobare. Veți fi notificat când va fi aprobat.');
        } else {
          setSuccess('Spectacol adăugat cu succes');
        }
      }
      
      if (response.success || response.status === 'pending_approval') {
        setIsFormModalOpen(false);
        setEditProduction(null);
        setCurrentPage(1);
        loadProductions();
        
        // Clear success message after 5 seconds
        setTimeout(() => {
          setSuccess('');
        }, 5000);
      }
    } catch (err) {
      console.error('❌ Error saving production:', err);
      
      // Handle duplicate detection (409 status) - let ProductionForm handle this
      if (err.response?.status === 409) {
        throw err; // Re-throw to let ProductionForm handle the duplicate modal
      }
      
      setError(err.response?.data?.message || err.error || 'Eroare la salvare');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError('');
      }, 3000);
      
      throw err;
    }
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole', to: '/spectacole' }
  ];

  // Debug render state
  console.log('🎭 RENDER DEBUG - Filter arrays:', {
    genres: genres.length,
    types: types.length,
    cities: cities.length,
    institutions: institutions.length
  });

  // Calculate results text ONCE in parent, outside toolbar
  const resultsText = React.useMemo(() => {
    if (total === 0) return '';
    const startIndex = (currentPage - 1) * itemsPerPage + 1;
    const endIndex = Math.min(currentPage * itemsPerPage, total);
    return `${startIndex}-${endIndex} / ${total}`;
  }, [total, currentPage, itemsPerPage]);
  
  return (
    <StandardPageLayout
      backgroundColor="bg-gradient-to-b from-primary-50 via-sky-50 to-white"
      title="Spectacole"
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      hideTitle={true}
    >{/* Centered Add Button */}
      {canManageContent() && (
        <div className="flex justify-center mb-6">
          <StandardButton
            variant="primary"
            onClick={handleAdd}
            icon="fas fa-plus"
            size="lg"
            className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-6 rounded-md text-base"
          >
            Adaugă spectacol
          </StandardButton>        </div>
      )}

      {/* Content container - removed pb-6 to use StandardPageLayout's padding */}
      <div>
        {/* Modern page intro */}
        <div className="mb-4 px-4 xl:px-12 2xl:px-16">
          <div className="flex items-center justify-center gap-3 py-3">
            <div className="hidden sm:block h-px bg-gradient-to-r from-transparent via-primary-300 to-transparent flex-1 max-w-[100px]"></div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <i className="fas fa-theater-masks text-primary-500"></i>
              <span className="font-medium">Spectacole din teatrul românesc</span>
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
                  placeholder="Caută spectacole..."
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
        </div>{/* Content wrapper with better centering and responsive max-width */}
        <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16">
          <div className="flex flex-col lg:flex-row gap-6">            {/* Better positioned Filters Sidebar - reduced width */}            <div className={`${!showFilters && 'hidden'} transition-all duration-300 lg:w-64 flex-shrink-0`}>              <div className="sticky top-4">                <StandardCard className="shadow-sm border border-gray-200 rounded-lg bg-white overflow-hidden" noPadding>
                  <div className="filter-header-padding bg-gray-50 border-b border-gray-200">
                    <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                      <i className="fas fa-sliders-h text-gray-500 text-xs"></i>
                      <span>Filtre avansate</span>
                    </h3>
                  </div>                  {/* Manual compact filters implementation with SearchableSelect */}
                  <div className="filter-body-padding space-y-2.5">
                    {/* Genre Filter */}
                    <SearchableSelect
                      name="genre"
                      value={filters.genre}
                      onChange={handleFilterChange}
                      options={genres}
                      label="Gen"
                      icon="fas fa-masks-theater"
                      placeholder="gen"
                      emptyMessage="Toate genurile"
                    />

                    {/* Type Filter */}
                    <SearchableSelect
                      name="type"
                      value={filters.type}
                      onChange={handleFilterChange}
                      options={types}
                      label="Tip spectacol"
                      icon="fas fa-theater-masks"
                      placeholder="tip"
                      emptyMessage="Toate tipurile"
                    />

                    {/* City Filter */}
                    <SearchableSelect
                      name="city"
                      value={filters.city}
                      onChange={handleFilterChange}
                      options={cities}
                      label="Oraș"
                      icon="fas fa-map-marker-alt"
                      placeholder="oraș"
                      emptyMessage="Toate orașele"
                    />

                    {/* Institution Filter with Search - Most Important! */}
                    <SearchableSelect
                      name="institution"
                      value={filters.institution}
                      onChange={handleFilterChange}
                      options={institutions}
                      label="Instituție"
                      icon="fas fa-building"
                      placeholder="instituție"
                      emptyMessage="Toate instituțiile"
                    />                    {/* Year Filter */}                    <SearchableSelect
                      name="year"
                      value={filters.year}
                      onChange={handleFilterChange}
                      options={years}
                      label="An premierei"
                      icon="fas fa-calendar"
                      placeholder="an"
                      emptyMessage="Toți anii"
                    />                    {/* FIX #12: Performance Type Filter (Prestație) */}
                    <SearchableSelect
                      name="performanceType"
                      value={filters.performanceType}
                      onChange={handleFilterChange}
                      options={performanceTypes}
                      label="Prestație"
                      icon="fas fa-user-tie"
                      placeholder="prestație"
                      emptyMessage="Toate prestațiile"
                    />

                    {/* Premiere Date Filter - moved above Season to avoid dropdown cutoff */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar-star mr-1 text-gray-500"></i>
                        Data premierei
                      </label>
                      <FlexibleDateInput
                        name="premiereDate"
                        value={filters.premiereDate || ''}
                        onChange={handleFilterChange}
                        placeholder="An, lună sau dată"
                        minYear={1500}
                      />
                    </div>

                    {/* Time Interval Filter - From/To */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar-range mr-1 text-gray-500"></i>
                        Interval de timp
                      </label>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <FlexibleDateInput
                            name="premiereDateFrom"
                            value={filters.premiereDateFrom || ''}
                            onChange={handleFilterChange}
                            placeholder="De la..."
                            minYear={1500}
                          />
                        </div>
                        <div className="flex-1">
                          <FlexibleDateInput
                            name="premiereDateTo"
                            value={filters.premiereDateTo || ''}
                            onChange={handleFilterChange}
                            placeholder="Până la..."
                            minYear={1500}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Season Filter - Dropdown (moved to bottom) */}
                    <SearchableSelect
                      name="season"
                      value={filters.season}
                      onChange={handleFilterChange}
                      options={seasons}
                      label="Stagiune"
                      icon="fas fa-snowflake"
                      placeholder="stagiune"
                      emptyMessage="Toate stagiunile"
                    />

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
            </div>            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {/* Compact Status Bar */}
              <ProductionsToolbar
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
                  variant="success" 
                  dismissible 
                  onDismiss={() => setSuccess('')}
                  className="mb-3"
                >
                  {success}
                </StandardAlert>
              )}              {error && (
                <StandardAlert 
                  variant="error" 
                  dismissible 
                  onDismiss={() => setError('')}
                  className="mb-3"
                >
                  <div className="flex flex-col gap-2">
                    <span>{error}</span>
                    {currentPage > 10 && error.toLowerCase().includes('timeout') && (
                      <button
                        onClick={() => setCurrentPage(1)}
                        className="inline-flex items-center px-3 py-1 bg-white border border-red-300 rounded text-red-700 hover:bg-red-50 text-sm font-medium self-start"
                      >
                        <i className="fas fa-arrow-left mr-2"></i>
                        Mergi la prima pagină
                      </button>
                    )}
                  </div>
                </StandardAlert>              )}<StandardCard className="mb-3" noPadding>
                {(() => {
                  console.log(`🎨 RENDER - Productions array length: ${productions.length}, Loading: ${loading}, Page: ${currentPage}`);
                  return null;
                })()}
                {loading ? (
                  <div className="text-center text-gray-400 text-base font-medium py-8 animate-pulse">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Încărcăm conținutul... (Pagina {currentPage})
                  </div>
                ) : productions.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    <i className="fas fa-inbox text-4xl mb-4 text-gray-300"></i>
                    <p>Nu există spectacole disponibile{currentPage > 1 ? ` pe pagina ${currentPage}` : ''}.</p>
                    {currentPage > 1 && total > 0 && (
                      <button 
                        onClick={() => setCurrentPage(1)} 
                        className="mt-3 text-primary-600 hover:underline"
                      >
                        <i className="fas fa-arrow-left mr-1"></i>
                        Înapoi la prima pagină
                      </button>
                    )}
                  </div>
                ) : (
                  <>                    {/* Productions Display */}                    {viewMode === 'cards' ? (
                      <div className={`grid gap-2 sm:gap-3 p-1.5 sm:p-2 ${showFilters
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      }`}>                        {productions.map((production) => (
                          <StandardCard
                            key={production.id}                            className="overflow-hidden cursor-pointer"
                            hoverable
                            noPadding
                            onClick={(e) => handleViewProduction(production, e)}                          >                            <div className="relative bg-gradient-to-br from-gray-50 to-sky-50 p-2">
                              {canEditContent() && (
                                <div className="absolute top-1 right-1 flex space-x-1">
                                  <StandardButton
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      console.log('🔍 Edit button clicked for production:', production.id, production);
                                      handleEdit(production); 
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="bg-white bg-opacity-90 rounded-full min-h-[28px] min-w-[28px] flex items-center justify-center p-1"
                                    icon="fas fa-edit"
                                  >
                                    Editează
                                  </StandardButton>                                  <StandardButton
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      console.log('🗑️ Card Delete button clicked for production:', {
                                        id: production.id,
                                        type: typeof production.id,
                                        title: production.title_ro || production.title,
                                        fullObject: production
                                      });
                                      
                                      // Strict validation
                                      if (!production.id || typeof production.id !== 'number') {
                                        console.error('❌ Production ID is missing or invalid!', {
                                          id: production.id,
                                          type: typeof production.id,
                                          production: production
                                        });
                                        alert('Eroare: ID spectacol lipsește sau este invalid. Acest spectacol a fost probabil deja șters.\n\nApăsați F5 pentru a reîncărca pagina.');
                                        return;
                                      }
                                      handleDelete(production.id); 
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="bg-white bg-opacity-90 rounded-full hover:text-red-600 min-h-[28px] min-w-[28px] flex items-center justify-center p-1"
                                    icon="fas fa-trash-alt"
                                  >
                                    Șterge
                                  </StandardButton>
                                </div>
                              )}
                            </div>                            <div className="p-2">
                              <h3 className="text-sm font-semibold text-gray-900 leading-tight hover:text-primary-600 line-clamp-2">
                                {production.display_title || production.title_ro || production.title}
                              </h3>
                              
                              {/* Display work titles for spectacole coupé */}
                              {production.work_title && (
                                <p className="text-xs text-gray-600 italic mt-0.5 line-clamp-2">
                                  {production.work_title}
                                </p>
                              )}
                              
                              <div className="mt-1 flex flex-wrap gap-1">
                                {production.genre && (
                                  <span className="inline-block px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {production.genre}
                                  </span>
                                )}
                                {production.type && (
                                  <span className="inline-block px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {production.type}
                                  </span>
                                )}
                              </div>
                              
                              <div className="text-xs text-gray-600 mt-1 space-y-0.5">
                                {production.premiere_date && (
                                  <p><i className="fas fa-calendar-star mr-1"></i>{production.premiere_date}</p>
                                )}
                                {production.institution_name && (
                                  <p className="line-clamp-1"><i className="fas fa-building mr-1"></i>{production.institution_name}</p>
                                )}
                                {production.author_name && (
                                  <p className="line-clamp-1"><i className="fas fa-pen-fancy mr-1"></i>{production.author_name}</p>
                                )}
                                {production.director_name && (
                                  <p className="line-clamp-1"><i className="fas fa-film mr-1"></i>{production.director_name}</p>
                                )}
                                {production.work_composer && (
                                  <p className="line-clamp-1"><i className="fas fa-music mr-1"></i>{production.work_composer}</p>
                                )}
                              </div>
                            </div>
                          </StandardCard>
                        ))}
                      </div>) : (                      // List View - Mobile optimized
                      <div className="p-1.5 sm:p-2 space-y-1">                        {productions.map((production) => (
                          <div 
                            key={production.id} 
                            className="border border-gray-300 rounded-lg p-1.5 sm:p-2 hover:bg-gray-50 hover:border-primary-400 transition-all cursor-pointer max-w-full overflow-hidden shadow-sm"
                            onClick={(e) => handleViewProduction(production, e)}
                          >                            <div className="flex items-start justify-between gap-2 sm:gap-3">                              <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">                                  {/* Content - Responsive text and spacing */}
                                <div className="flex-1 min-w-0 space-y-0.5"><h3 className="text-sm font-semibold text-gray-900 hover:text-primary-600 truncate">
                                    {production.display_title || production.title_ro || production.title}
                                  </h3>
                                  
                                  {/* Display work titles for spectacole coupé */}                                  {/* FIX #16: Ordinea informațiilor conform cerințelor - identică cu CARDS view */}
                                  <div className="space-y-0.5">
                                    {/* 1. Data premierei */}
                                    {production.premiere_date && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Premiera:</span> {production.premiere_date}
                                      </p>
                                    )}
                                    
                                    {/* 2. Instituție */}
                                    {production.institution_name && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Instituție:</span> {production.institution_name}
                                      </p>
                                    )}
                                    
                                    {/* 3. Lucrare (ADDED) */}
                                    {production.work_title && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Lucrare:</span> {production.work_title}
                                      </p>
                                    )}
                                    
                                    {/* 4. Autor Lucrare */}
                                    {production.author_name && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Autor:</span> {production.author_name}
                                      </p>
                                    )}
                                    
                                    {/* 5. Regie */}
                                    {production.director_name && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Regie:</span> {production.director_name}
                                      </p>
                                    )}
                                    
                                    {/* 6. Muzică */}
                                    {production.work_composer && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Muzică:</span> {production.work_composer}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>                              {/* Action Buttons - Compact vertical stack for mobile */}
                              {canEditContent() && (
                                <div className="flex flex-col gap-0.5 flex-shrink-0"><button
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      console.log('🔍 List Edit button clicked for production:', production.id, production);
                                      handleEdit(production); 
                                    }}
                                    className="px-2 py-1 flex items-center justify-start text-gray-400 hover:text-blue-600 transition-colors rounded text-xs whitespace-nowrap"
                                    title="Editează"
                                  >
                                    <i className="fas fa-edit text-xs mr-1"></i>
                                    Editează
                                  </button>                                  <button
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      console.log('🗑️ List Delete button clicked for production:', {
                                        id: production.id,
                                        type: typeof production.id,
                                        title: production.title_ro || production.title,
                                        fullObject: production
                                      });
                                      
                                      // Strict validation
                                      if (!production.id || typeof production.id !== 'number') {
                                        console.error('❌ Production ID is missing or invalid in list view!', {
                                          id: production.id,
                                          type: typeof production.id,
                                          production: production
                                        });
                                        alert('Eroare: ID spectacol lipsește sau este invalid. Acest spectacol a fost probabil deja șters.\n\nApăsați F5 pentru a reîncărca pagina.');
                                        return;
                                      }
                                      handleDelete(production.id); 
                                    }}
                                    className="px-2 py-1 flex items-center justify-start text-gray-400 hover:text-red-600 transition-colors rounded text-xs whitespace-nowrap"
                                    title="Șterge"
                                  >
                                    <i className="fas fa-trash-alt text-xs mr-1"></i>
                                    Șterge
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}                    {/* Pagination */}
                    {total > itemsPerPage && (
                      <div className="flex justify-center items-center mt-3 space-x-2"><StandardButton
                          onClick={() => setCurrentPage(currentPage - 1)}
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
                          Următor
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
      </div>
        {/* 80% Width Production Form Modal to match admin layout */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Header similar to AdminLayout */}
              <div className="bg-white border-b border-gray-200 px-4 lg:px-6 xl:px-8 py-4 rounded-t-lg flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                      {editProduction ? 'Editează spectacol' : 'Adaugă spectacol nou'}
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      {editProduction ? 'Modifică informațiile despre spectacol' : 'Completează formularul pentru a adăuga un spectacol nou'}
                    </p>
                  </div>
                  <StandardButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsFormModalOpen(false)}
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
                <ProductionForm
                  production={editProduction}
                  onSubmit={handleFormSubmit}
                  onCancel={() => setIsFormModalOpen(false)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Profile Modal */}
      {showProfileModal && selectedProduction && (        <ProfileModal
          production={selectedProduction}
          open={showProfileModal}
          onClose={() => {
            setShowProfileModal(false);
            setSelectedProduction(null);
          }}
        />      )}
    </StandardPageLayout>
  );
};

export default ProductionsPage;