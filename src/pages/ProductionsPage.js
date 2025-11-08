import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useContentAccess } from '../hooks/useContentAccess';
import ProductionForm from '../components/productions/ProductionForm';
import ProfileModal from '../components/productions/ProfileModal';
import externalImageService from '../services/externalImageService';
import Select from 'react-select';

import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
import { useContentApproval } from '../services/contentApprovalService';
import { 
  StandardCard, 
  StandardButton,
  StandardAlert
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const ProductionsPage = () => {
  console.log('ProductionsPage component loaded successfully');
  
  const navigate = useNavigate();
  const { user, getUserInstitution } = useAuth();
  const { canManageContent, canEditContent } = useContentAccess();
  const { handleFormSubmission } = useContentApproval();
  
  // Helper function to normalize text for search (remove diacritics)
  const normalizeText = (text) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
      .replace(/ă/g, 'a')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/ș/g, 's')
      .replace(/ț/g, 't');
  };
  
  // State for productions and filters
  const [productions, setProductions] = useState([]);
  const [genres, setGenres] = useState([]);
  const [types, setTypes] = useState([]);
  const [cities, setCities] = useState([]);  const [institutions, setInstitutions] = useState([]);
  const [sort, setSort] = useState('titleAsc');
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
    institution: '',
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
        console.log('🔍 API RESPONSE: Production filter options response:', filterOptionsResponse);
          if (filterOptionsResponse.success && filterOptionsResponse.data) {
          const { genres, types, cities, institutions, years } = filterOptionsResponse.data;
          
          console.log('🔍 Raw filter options received:', filterOptionsResponse.data);
          console.log('🔍 Individual arrays:', { genres, types, cities, institutions, years });
            setGenres(genres || []);
          setTypes(types || []);
          setCities(cities || []);
          setInstitutions(institutions || []);
            console.log('✅ Production filter options loaded from dedicated endpoint:', {
            genres: genres?.length || 0,
            types: types?.length || 0,
            cities: cities?.length || 0,
            institutions: institutions?.length || 0,
            years: years?.length || 0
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
          setGenres(['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet']);
          setTypes(['Spectacol teatral', 'Operă', 'Balet', 'Concert', 'Recital']);
          setCities(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
          setInstitutions(['Teatrul Național', 'Opera Națională', 'Teatrul Bulandra']);
            console.log('⚠️ Using fallback production filter options');
        }
      } catch (error) {
        console.error('❌ Error loading production filter options:', error);
          // Fallback options
        setGenres(['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet']);
        setTypes(['Spectacol teatral', 'Operă', 'Balet', 'Concert', 'Recital']);
        setCities(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
        setInstitutions(['Teatrul Național', 'Opera Națională', 'Teatrul Bulandra']);        } finally {
        // Note: setHasInitialized is now handled by the settings preload useEffect
      }
    };    fetchOptions();
  }, []); // Run once on mount

  // Debug: Monitor state changes
  useEffect(() => {
    console.log('🔍 State updated - genres:', genres?.length || 0, genres?.slice(0, 3));
    console.log('🔍 State updated - types:', types?.length || 0, types?.slice(0, 3));
    console.log('🔍 State updated - cities:', cities?.length || 0, cities?.slice(0, 3));
    console.log('🔍 State updated - institutions:', institutions?.length || 0, institutions?.slice(0, 3));
  }, [genres, types, cities, institutions]);
    // Load productions
  const loadProductions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Loading productions...', { filters, sort, currentPage, itemsPerPage });
      
      // Check if user is editor and get their institution
      const userInstitution = getUserInstitution();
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
      }      console.log('📡 API call parameters:', apiParams);      // When hasImages is active, fetch ALL records for client-side filtering
      if (filters.hasImages) {
        apiParams.limit = 25000; // Fetch all productions (database has 22,727)
        apiParams.page = 1;
        delete apiParams.hasImages; // Filter client-side instead
        console.log('🖼️ hasImages active: Fetching all productions for client-side filtering');
      }
        const response = await apiAdapter.getProductions(apiParams);
      
      if (response.success) {
        let filteredProductions = [...response.data];
          console.log(`📊 Received ${filteredProductions.length} productions from API`);
        
        // ⚠️ CRITICAL: Filter out productions with invalid IDs IMMEDIATELY
        const beforeFilterCount = filteredProductions.length;
        filteredProductions = filteredProductions.filter(p => {
          const hasValidId = p.id && typeof p.id === 'number';
          if (!hasValidId) {
            console.error('🚫 Filtering out production with invalid ID:', {
              id: p.id,
              type: typeof p.id,
              title: p.title || p.title_ro || 'no title',
              production: p
            });
          }
          return hasValidId;
        });
        
        if (beforeFilterCount !== filteredProductions.length) {
          console.warn(`⚠️ Filtered out ${beforeFilterCount - filteredProductions.length} productions with invalid IDs`);
          console.log(`✅ Remaining valid productions: ${filteredProductions.length}`);
        }
        
        // Debug: Check first 3 valid productions
        if (filteredProductions.length > 0) {
          console.log('🔍 Sample VALID productions (first 3):', 
            filteredProductions.slice(0, 3).map(p => ({ 
              id: p.id, 
              title: p.title, 
              hasId: !!p.id,
              idType: typeof p.id 
            }))
          );
        }
        
        // Apply client-side filtering for search with diacritics (if search term exists)
        if (filters.search && filters.search.trim()) {
          const searchTerm = normalizeText(filters.search.trim());
          console.log('🔍 Applying client-side search filter:', searchTerm);
          
          filteredProductions = filteredProductions.filter(production => {
            const title = normalizeText(production.title || '');
            const description = normalizeText(production.description || '');
            const institution = normalizeText(production.institution_name || '');
            const director = normalizeText(production.director || '');
            
            return title.includes(searchTerm) || 
                   description.includes(searchTerm) || 
                   institution.includes(searchTerm) ||
                   director.includes(searchTerm);
          });
          
          console.log(`🔍 After search filtering: ${filteredProductions.length} productions`);
        }
          // Apply additional client-side filters
        if (filters.genre && filters.genre.trim()) {
          filteredProductions = filteredProductions.filter(production => 
            (production.genre || production.genre_name)?.toLowerCase().includes(filters.genre.toLowerCase())
          );
          console.log(`🎭 After genre filtering: ${filteredProductions.length} productions`);
        }
        
        if (filters.type && filters.type.trim()) {
          filteredProductions = filteredProductions.filter(production => 
            (production.production_type_display || production.type_name || production.production_type)?.toLowerCase().includes(filters.type.toLowerCase())
          );
          console.log(`🎪 After type filtering: ${filteredProductions.length} productions`);
        }
        
        if (filters.city && filters.city.trim()) {
          filteredProductions = filteredProductions.filter(production => 
            (production.institution_city || production.venue)?.toLowerCase().includes(filters.city.toLowerCase())
          );
          console.log(`🏙️ After city filtering: ${filteredProductions.length} productions`);
        }
        
        if (filters.year && filters.year.trim()) {
          filteredProductions = filteredProductions.filter(production => {
            const premiereYear = production.premiere_date ? new Date(production.premiere_date).getFullYear() : null;
            return premiereYear && premiereYear.toString() === filters.year;
          });
          console.log(`📅 After year filtering: ${filteredProductions.length} productions`);
        }
          if (filters.institution && filters.institution.trim()) {
          filteredProductions = filteredProductions.filter(production => 
            production.institution_name?.toLowerCase().includes(filters.institution.toLowerCase())
          );
          console.log(`🏛️ After institution filtering: ${filteredProductions.length} productions`);
        }        // 🚀 OPTIMIZED: Show productions immediately, load images progressively in batches
        console.log('🖼️ Starting progressive image loading for productions...');        // 🚀 OPTIMIZED: Progressive image loading - INSTANT display, background verification
        if (filters.hasImages) {
          console.log('🖼️ hasImages filter active - using progressive approach...');
          
          // First: Clear display and show loading state INSTANTLY
          setProductions([]);
          setTotal(0);
          setLoading(false); // UI appears instantly with "no items" state!
          
          // Second: Load images progressively and filter as we go
          const productionsWithImages = [];
          const batchSize = 15; // Check 15 productions at once
          
          for (let i = 0; i < filteredProductions.length; i += batchSize) {
            const batch = filteredProductions.slice(i, i + batchSize);
            
            const batchPromises = batch.map(async (production) => {
              const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('timeout')), 8000)
              );
              
              const imagePromise = apiClient.get(`/images/gallery/production/${production.id}`)
                .then(galleryResponse => {
                  if (galleryResponse.data.success && 
                      galleryResponse.data.images && 
                      galleryResponse.data.images.length > 0) {
                    const gallery = galleryResponse.data.images;
                    return {
                      ...production,
                      image: gallery[0].url,
                      image_url: gallery[0].url,
                      images: gallery.map(img => ({ url: img.url })),
                      gallery: gallery,
                      hasImages: true
                    };
                  }
                  return { ...production, hasImages: false };
                })
                .catch(() => ({ ...production, hasImages: false }));
              
              try {
                return await Promise.race([imagePromise, timeoutPromise]);
              } catch (error) {
                return { ...production, hasImages: false };
              }
            });
            
            const batchResults = await Promise.allSettled(batchPromises);
            const batchProductionsWithImages = batchResults
              .filter(result => result.status === 'fulfilled')
              .map(result => result.value)
              .filter(production => production.hasImages);
            
            productionsWithImages.push(...batchProductionsWithImages);
            
            // Update display progressively
            const displayProductions = productionsWithImages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
            setProductions(displayProductions);
            setTotal(productionsWithImages.length);
            
            console.log(`🖼️ Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(filteredProductions.length / batchSize)} complete. Found ${batchProductionsWithImages.length} productions with images. Total so far: ${productionsWithImages.length}`);
            
            await new Promise(resolve => setTimeout(resolve, 100));
          }
          
          // Final update
          const finalProductions = productionsWithImages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
          setProductions(finalProductions);
          setTotal(productionsWithImages.length);
          console.log(`✅ hasImages filter complete: ${productionsWithImages.length} productions with images found`);
            } else {
          // Normal mode: show productions immediately, load images in background
          setTotal(response.pagination?.total || response.total || filteredProductions.length);
            // ✅ FIX: Backend already paginated! Don't paginate again!
          // filteredProductions already contains ONLY the current page items
          // NO NEED to slice again - that causes double pagination!
          
          // Validate IDs before setting state
          const validatedProductions = filteredProductions.map(p => {
            if (!p.id || typeof p.id !== 'number') {
              console.error('⚠️ Production with invalid ID detected:', p);
              return { ...p, id: null, _invalidId: true }; // Mark as invalid
            }
            return p;
          }).filter(p => !p._invalidId); // Remove invalid productions
          
          if (validatedProductions.length !== filteredProductions.length) {
            console.warn(`⚠️ Filtered out ${filteredProductions.length - validatedProductions.length} productions with invalid IDs`);
          }
          
          console.log(`✅ Setting ${validatedProductions.length} productions for page ${currentPage}`);
          
          // Set productions immediately (without images)
          setProductions(validatedProductions);
          setLoading(false);// Load images in background WITHOUT updating state progressively
          // This prevents ID loss during state updates
          console.log('🖼️ Loading images in background (non-blocking)...');
          
          // Load images asynchronously but don't update state until all are loaded
          const imageLoadPromises = validatedProductions.map(async (production) => {
            // Skip if ID is invalid
            if (!production.id || typeof production.id !== 'number') {
              console.warn('⚠️ Skipping image load for production with invalid ID:', production);
              return production;
            }
            
            try {
              const galleryResponse = await apiClient.get(`/images/gallery/production/${production.id}`);
              if (galleryResponse.data.success && galleryResponse.data.images && galleryResponse.data.images.length > 0) {
                const gallery = galleryResponse.data.images;
                // Return production with images added
                return {
                  ...production, // Keep ALL original data including ID
                  image: gallery[0].url,
                  image_url: gallery[0].url,
                  images: gallery.map(img => ({ url: img.url })),
                  gallery: gallery
                };
              }
            } catch (imageError) {
              // Silently fail - don't log 404s for missing images
              if (imageError.response?.status !== 404) {
                console.warn('⚠️ Image load error for production:', production.id, imageError.message);
              }
            }
            return production; // Return unchanged if no images or error
          });
          
          // Wait for all images to load, then update state ONCE
          Promise.all(imageLoadPromises).then(productionsWithImages => {
            console.log('✅ Background image loading complete');
            
            // Verify all IDs are still present
            const missingIds = productionsWithImages.filter(p => !p.id || typeof p.id !== 'number');
            if (missingIds.length > 0) {
              console.error('❌ CRITICAL: IDs were lost during image loading!', missingIds);
            } else {
              console.log('✅ All IDs preserved during image loading');
            }
            
            // Update state once with all images loaded
            setProductions(productionsWithImages);
            
            const productionsWithImagesCount = productionsWithImages.filter(prod => prod.image || prod.image_url);
            console.log(`📊 PRODUCTIONS WITH IMAGES on this page: ${productionsWithImagesCount.length}/${productionsWithImages.length}`);
          });
        }
      } else {
        console.error('❌ API response not successful:', response);
        setProductions([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error loading productions:', err);
      setError(err.message || 'Eroare la încărcarea spectacolelor');
      setProductions([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, sort, filters, user, getUserInstitution]);
  
  // Initial load and reload when dependencies change
  useEffect(() => {
    loadProductions();
  }, [loadProductions]);
  // Handle filter changes
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1); // Reset to first page when filters change
  };
  
  // Handle react-select filter changes
  const handleSelectFilterChange = (selectedOption, actionMeta) => {
    const value = selectedOption ? selectedOption.value : '';
    setFilters({ ...filters, [actionMeta.name]: value });
    setCurrentPage(1); // Reset to first page when filters change
  };
  
  // Handle reset filters
  const handleResetFilters = () => {
    setFilters({
      search: '',
      genre: '',
      type: '',
      city: '',
      year: '',
      institution: '',
      hasImages: false
    });
    setCurrentPage(1);
  };
  
const handleViewProduction = useCallback((production, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    console.log('🎯 [ProductionsPage] handleViewProduction called with:', {
      productionId: production.id,
      productionTitle: production.title,
      currentPath: window.location.pathname,
      targetUrl: `/spectacole/${production.id}`
    });
    
    // Validate production ID
    if (!production.id) {
      console.error('❌ Production ID is missing:', production);
      return;
    }
    
    try {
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
            entity_name: editProduction.title
          }
        });
        
        if (response.status === 'pending_approval') {
          setSuccess('Modificările la spectacol au fost trimise pentru aprobare. Veți fi notificat când vor fi aprobate.');
        } else {
          setSuccess('Spectacol actualizat cu succes');
        }
      } else {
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
      }    } catch (err) {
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
  return (<StandardPageLayout      backgroundColor="bg-gradient-to-b from-primary-50 via-sky-50 to-white"
      title="Spectacole"
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
    >      {/* Centered Add Button */}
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
          </StandardButton>
        </div>
      )}      <div className="pb-6">
        {/* Subtitle above search */}
        <div className="mb-3 text-center">
          <p className="text-sm text-gray-600">Explorează spectacolele din baza de date</p>
        </div>        {/* Compact search bar */}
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
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Better positioned Filters Sidebar - reduced width */}
            <div className={`${!showFilters && 'hidden'} transition-all duration-300 lg:w-64 flex-shrink-0`}>              <div className="sticky top-4">                <StandardCard className="shadow-sm border border-gray-200 rounded-lg bg-white overflow-hidden">
                  <div className="-mx-4 -mt-4 px-4 py-3 mb-4 rounded-t-lg bg-gray-50 border-b border-gray-200">
                    <h3 className="text-base font-semibold text-gray-700 flex items-start gap-2">
                      <i className="fas fa-sliders-h text-gray-500 text-sm"></i>
                      <span>Filtre avansate</span>
                    </h3>
                  </div>
                    {/* Manual compact filters implementation */}
                  <div className="space-y-3">
                    {/* Genre Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-masks-theater mr-1 text-gray-500"></i>
                        Gen
                      </label>
                      <Select
                        name="genre"
                        value={filters.genre ? { value: filters.genre, label: filters.genre } : null}
                        onChange={handleSelectFilterChange}
                        options={genres.map(genre => ({ value: genre, label: genre }))}
                        isClearable
                        placeholder="Toate genurile"
                        className="text-sm"
                        styles={{
                          control: (base) => ({
                            ...base,
                            minHeight: '38px',
                            borderColor: '#d1d5db',
                            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                            '&:hover': { borderColor: '#9ca3af' }
                          }),
                          option: (base) => ({ ...base, fontSize: '0.875rem' }),
                          singleValue: (base) => ({ ...base, fontSize: '0.875rem' }),
                          input: (base) => ({ ...base, fontSize: '0.875rem' })
                        }}
                      />
                    </div>

                    {/* Type Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-theater-masks mr-1 text-gray-500"></i>
                        Tip spectacol
                      </label>
                      <Select
                        name="type"
                        value={filters.type ? { value: filters.type, label: filters.type } : null}
                        onChange={handleSelectFilterChange}
                        options={types.map(type => ({ value: type, label: type }))}
                        isClearable
                        placeholder="Toate tipurile"
                        className="text-sm"
                        styles={{
                          control: (base) => ({
                            ...base,
                            minHeight: '38px',
                            borderColor: '#d1d5db',
                            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                            '&:hover': { borderColor: '#9ca3af' }
                          }),
                          option: (base) => ({ ...base, fontSize: '0.875rem' }),
                          singleValue: (base) => ({ ...base, fontSize: '0.875rem' }),
                          input: (base) => ({ ...base, fontSize: '0.875rem' })
                        }}
                      />
                    </div>

                    {/* City Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-map-marker-alt mr-1 text-gray-500"></i>
                        Oraș
                      </label>
                      <Select
                        name="city"
                        value={filters.city ? { value: filters.city, label: filters.city } : null}
                        onChange={handleSelectFilterChange}
                        options={cities.map(city => ({ value: city, label: city }))}
                        isClearable
                        placeholder="Toate orașele"
                        className="text-sm"
                        styles={{
                          control: (base) => ({
                            ...base,
                            minHeight: '38px',
                            borderColor: '#d1d5db',
                            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                            '&:hover': { borderColor: '#9ca3af' }
                          }),
                          option: (base) => ({ ...base, fontSize: '0.875rem' }),
                          singleValue: (base) => ({ ...base, fontSize: '0.875rem' }),
                          input: (base) => ({ ...base, fontSize: '0.875rem' })
                        }}
                      />
                    </div>

                    {/* Institution Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-building mr-1 text-gray-500"></i>
                        Instituție
                      </label>
                      <Select
                        name="institution"
                        value={filters.institution ? { value: filters.institution, label: filters.institution } : null}
                        onChange={handleSelectFilterChange}
                        options={institutions.map(institution => ({ value: institution, label: institution }))}
                        isClearable
                        placeholder="Toate instituțiile"
                        className="text-sm"
                        styles={{
                          control: (base) => ({
                            ...base,
                            minHeight: '38px',
                            borderColor: '#d1d5db',
                            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                            '&:hover': { borderColor: '#9ca3af' }
                          }),
                          option: (base) => ({ ...base, fontSize: '0.875rem' }),
                          singleValue: (base) => ({ ...base, fontSize: '0.875rem' }),
                          input: (base) => ({ ...base, fontSize: '0.875rem' })
                        }}
                      />
                    </div>                    {/* Year Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar mr-1 text-gray-500"></i>
                        An
                      </label>
                      <input
                        type="number"
                        name="year"
                        value={filters.year}
                        onChange={handleFilterChange}
                        placeholder="ex: 2023"                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white shadow-sm focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      />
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
            </div>            {/* Main Content */}
            <div className="flex-1 min-w-0">              {/* Ultra Compact Status Bar */}
              <StandardCard className="mb-3 shadow-sm border border-gray-200 rounded-lg bg-white">
                <div className="p-2 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">                  <div className="flex items-center gap-3">                    {/* Filter toggle button */}
                    <div className="flex border border-gray-300 rounded-md overflow-hidden shadow-sm">
                      <StandardButton
                        onClick={() => setShowFilters(!showFilters)}
                        size="sm"
                        variant={showFilters ? 'primary' : 'secondary'}
                        className="rounded-none border-0"
                      >
                        <i className="fas fa-filter mr-1"></i>
                        Filtre
                      </StandardButton>
                    </div>
                    
                    {/* Results count */}
                    {total > 0 && (
                      <div className="text-sm text-gray-700 font-medium">
                        <i className="fas fa-theater-masks mr-2 text-primary-600"></i>
                        {(() => {
                          const startIndex = (currentPage - 1) * itemsPerPage + 1;
                          const endIndex = Math.min(currentPage * itemsPerPage, total);
                          return `${startIndex} - ${endIndex} din ${total.toLocaleString()}`;
                        })()}
                      </div>
                    )}
                  </div>
                    <div className="flex flex-row items-center gap-3 w-full md:w-auto flex-wrap">                    {/* View Mode Toggle */}
                    <div className="flex items-center">
                      <div className="flex border border-gray-300 rounded-md overflow-hidden shadow-sm">
                        <StandardButton
                          onClick={() => setViewMode('cards')}
                          size="sm"
                          variant={viewMode === 'cards' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-th mr-1"></i>
                          Cards
                        </StandardButton>
                        <StandardButton
                          onClick={() => setViewMode('list')}
                          size="sm"
                          variant={viewMode === 'list' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-list mr-1"></i>
                          Listă
                        </StandardButton>
                      </div>
                    </div>{/* Sorting - styled like view toggle with Recently added option */}
                    <div className="flex items-center">
                      <div className="flex border border-gray-300 rounded-md overflow-hidden shadow-sm">
                        <StandardButton
                          onClick={() => setSort('titleAsc')}
                          size="sm"
                          variant={sort === 'titleAsc' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-sort-alpha-down mr-1"></i>
                          A-Z
                        </StandardButton>
                        <StandardButton
                          onClick={() => setSort('titleDesc')}
                          size="sm"
                          variant={sort === 'titleDesc' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-sort-alpha-up mr-1"></i>
                          Z-A
                        </StandardButton>
                        <StandardButton
                          onClick={() => setSort('recentlyAdded')}
                          size="sm"
                          variant={sort === 'recentlyAdded' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-clock mr-1"></i>
                          Recent
                        </StandardButton>
                      </div>
                    </div>
                  </div>
                </div>
              </StandardCard>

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
                  {error}
                </StandardAlert>
              )}

              <StandardCard className="mb-8">
                {loading ? (
                  <div className="text-center text-gray-400 text-base font-medium py-8 animate-pulse">
                    Încărcăm conținutul...
                  </div>
                ) : productions.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Nu există spectacole disponibile.
                  </div>
                ) : (
                  <>                    {/* Productions Display */}                    {viewMode === 'cards' ? (
                      <div className={`grid gap-2 sm:gap-3 p-2 sm:p-3 ${showFilters 
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      }`}>
                        {productions.map((production) => (
                          <StandardCard
                            key={production.id}
                            className="overflow-hidden h-full cursor-pointer"
                            hoverable
                            noPadding
                            onClick={(e) => handleViewProduction(production, e)}                          >                            <div className="relative h-20 sm:h-24 bg-gradient-to-br from-gray-50 to-sky-50">
                              {(() => {
                                const imageUrl = (production.images && production.images[0]?.url) 
                                  || production.image_url 
                                  || (production.gallery && production.gallery.length > 0 && production.gallery[0]?.url);
                                
                                return imageUrl ? (
                                  <img
                                    src={imageUrl}
                                    alt={production.title}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      console.error('🖼️ Card image load error for production:', production.id, imageUrl);
                                      e.target.src = externalImageService.getFallbackImage('production');
                                    }}
                                  />
                                ) : (
                                  <div className="flex justify-center items-center h-full text-gray-300">
                                    <i className="fas fa-theater-masks text-4xl"></i>
                                  </div>
                                );
                              })()}                              {canEditContent() && (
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
                            </div>
                            <div className="p-2">
                              <h3 className="text-sm font-semibold text-gray-900 leading-tight hover:text-primary-600 line-clamp-2">
                                {production.title}
                              </h3>
                              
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
                                {production.year && (
                                  <p><i className="fas fa-calendar mr-1"></i>An: {production.year}</p>
                                )}
                                {production.institution_name && (
                                  <p className="line-clamp-1"><i className="fas fa-building mr-1"></i>{production.institution_name}</p>
                                )}
                                {production.city && (
                                  <p><i className="fas fa-map-marker-alt mr-1"></i>{production.city}</p>
                                )}
                              </div>
                            </div>
                          </StandardCard>
                        ))}
                      </div>) : (                      // List View - Mobile optimized
                      <div className="p-2 sm:p-3 space-y-1">                        {productions.map((production) => (
                          <div 
                            key={production.id} 
                            className="border border-gray-300 rounded-lg p-2 sm:p-3 hover:bg-gray-50 hover:border-primary-400 transition-all cursor-pointer max-w-full overflow-hidden shadow-sm"
                            onClick={(e) => handleViewProduction(production, e)}
                          >
                            <div className="flex items-start justify-between gap-2 sm:gap-3">                              <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">                                {/* Image/Logo - Responsive sizing */}                                <div className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 rounded-md overflow-hidden bg-gray-100">
                                  {(() => {
                                    const imageUrl = (production.images && production.images[0]?.url) 
                                      || production.image_url 
                                      || (production.gallery && production.gallery.length > 0 && production.gallery[0]?.url);
                                    
                                    return imageUrl ? (
                                      <img
                                        src={imageUrl}
                                        alt={production.title}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          console.error('🖼️ List image load error for production:', production.id, imageUrl);
                                          e.target.src = externalImageService.getFallbackImage('production');
                                        }}
                                      />
                                    ) : (
                                      <div className="flex justify-center items-center h-full text-gray-300">
                                        <i className="fas fa-theater-masks text-lg sm:text-xl"></i>
                                      </div>
                                    );
                                  })()}
                                </div>
                                
                                {/* Content - Responsive text and spacing */}
                                <div className="flex-1 min-w-0 space-y-0.5">                                  <h3 className="text-sm font-semibold text-gray-900 hover:text-primary-600 truncate">
                                    {production.title}
                                  </h3>
                                  <div className="space-y-0.5">
                                    {production.genre && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Gen:</span> {production.genre}
                                      </p>
                                    )}
                                    {production.type && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Tip:</span> {production.type}
                                      </p>
                                    )}
                                    {production.year && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">An:</span> {production.year}
                                      </p>
                                    )}
                                    {production.institution_name && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Instituție:</span> {production.institution_name}
                                      </p>
                                    )}
                                    {production.city && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Oraș:</span> {production.city}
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
                    )}

                    {/* Pagination */}
                    {total > itemsPerPage && (
                      <div className="flex justify-center items-center mt-6 space-x-2">                        <StandardButton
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