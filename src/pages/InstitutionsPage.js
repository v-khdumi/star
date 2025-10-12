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
  
  // If it's a relative URL but doesn't start with /api, prepend /api
  if (!imageUrl.startsWith('/api/')) {
    imageUrl = `/api/${imageUrl.replace(/^\//, '')}`;
    console.log(`🔧 Fixed relative URL for institution ${institution.id}: ${imageUrl}`);
  } else {
    console.log(`✅ API URL for institution ${institution.id}: ${imageUrl}`);
  }
  
  return imageUrl;
};

const InstitutionsPage = () => {
  console.log('InstitutionsPage component loaded successfully');
    const navigate = useNavigate();
  const { user, canManageContent, canEditContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();

  console.log('🔧 InstitutionsPage: useSeparatePages value:', useSeparatePages);

  // State for institutions and filters
  const [institutions, setInstitutions] = useState([]);
  const [institutionTypes, setInstitutionTypes] = useState([]);
  const [cities, setCities] = useState([]);
  const [countries, setCountries] = useState([]);
  const [filters, setFilters] = useState({ name: '', type: '', city: '', country: '', hasImages: false });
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
          const { types, cities, countries } = filterOptionsResponse.data;
          
          console.log('🔍 EXTRACTED DATA: Individual filter arrays:', {
            types: types,
            cities: cities,
            countries: countries
          });
          
          setInstitutionTypes(types || []);
          setCities(cities || []);
          setCountries(countries || []);
          
          console.log('✅ SUCCESS: Institution filter options loaded from dedicated endpoint:', {
            types: types?.length || 0,
            cities: cities?.length || 0,
            countries: countries?.length || 0
          });
          
          // Debug: Log actual array contents          console.log('🔍 ACTUAL ARRAYS SET:');
          console.log('  - Types:', types);
          console.log('  - Cities:', cities);
          console.log('  - Countries:', countries);
            } else {
          console.warn('⚠️ FALLBACK: API response was not successful, using fallback options');
          console.log('🔍 FAILED RESPONSE:', filterOptionsResponse);
          
          // Fallback if endpoint fails
          setInstitutionTypes(['Teatru', 'Operă', 'Filarmonică', 'Universitate', 'Școală']);
          setCities(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
          setCountries(['România', 'Germania', 'Franța', 'Italia', 'Austria']);
          
          console.log('⚠️ Using fallback institution filter options');
        }
      } catch (error) {
        console.error('❌ ERROR: Error loading institution filter options:', error);
        console.error('❌ ERROR DETAILS:', error.message, error.stack);
        
        // Fallback options        setInstitutionTypes(['Teatru', 'Operă', 'Filarmonică', 'Universitate', 'Școală']);
        setCities(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
        setCountries(['România', 'Germania', 'Franța', 'Italia', 'Austria']);
        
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
        
        // Apply additional client-side filters
        if (filters.type && filters.type.trim()) {
          filteredInstitutions = filteredInstitutions.filter(institution => 
            (institution.type || institution.type_name)?.toLowerCase().includes(filters.type.toLowerCase())
          );
          console.log(`🎭 After type filtering: ${filteredInstitutions.length} institutions`);
        }
        
        if (filters.city && filters.city.trim()) {
          filteredInstitutions = filteredInstitutions.filter(institution => 
            (institution.city)?.toLowerCase().includes(filters.city.toLowerCase())
          );
          console.log(`🏙️ After city filtering: ${filteredInstitutions.length} institutions`);
        }
        
        if (filters.country && filters.country.trim()) {
          filteredInstitutions = filteredInstitutions.filter(institution => 
            (institution.country)?.toLowerCase().includes(filters.country.toLowerCase())
          );
          console.log(`🌍 After country filtering: ${filteredInstitutions.length} institutions`);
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
          console.log(`✅ hasImages filter complete: ${institutionsWithImages.length} institutions with images found`);
          
        } else {
          // Normal mode: show institutions immediately, load images in background
          finalInstitutions = institutionsWithImages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
          setTotal(response.pagination?.total || response.total || filteredInstitutions.length);
          
          // Set institutions immediately (without images)
          setInstitutions(finalInstitutions);
          setLoading(false);
          
          // Load images progressively in batches of 5
          console.log('🖼️ Loading images progressively in background...');
          const batchSize = 5;
          for (let i = 0; i < finalInstitutions.length; i += batchSize) {
            const batch = finalInstitutions.slice(i, i + batchSize);
            await Promise.all(
              batch.map(async (institution) => {
                try {
                  const galleryResponse = await apiClient.get(`/images/gallery/institution/${institution.id}`);
                  if (galleryResponse.data.success && galleryResponse.data.images && galleryResponse.data.images.length > 0) {
                    const gallery = galleryResponse.data.images;
                    institution.image = gallery[0].url;
                    institution.image_url = gallery[0].url;
                    institution.gallery = gallery;
                    
                    // Update state progressively
                    setInstitutions(prevInstitutions => {
                      const updated = [...prevInstitutions];
                      const instIndex = updated.findIndex(p => p.id === institution.id);
                      if (instIndex !== -1) {
                        updated[instIndex] = { ...institution };
                      }
                      return updated;
                    });
                  }
                } catch (imageError) {
                  // Silently fail
                }
              })
            );
          }
          console.log('✅ Progressive image loading complete');
          
          // Extract unique filter values from the actual institutions data (after loading images)
          const uniqueTypes = [...new Set(institutionsWithImages.map(inst => inst.type).filter(Boolean))].sort();
          const uniqueCities = [...new Set(institutionsWithImages.map(inst => inst.city).filter(Boolean))].sort();
          const uniqueCountries = [...new Set(institutionsWithImages.map(inst => inst.country || inst.country_name).filter(Boolean))].sort();
          
          // Update filter dropdowns with actual data
          if (uniqueTypes.length > 0) setInstitutionTypes(uniqueTypes);
          if (uniqueCities.length > 0) setCities(uniqueCities);
          if (uniqueCountries.length > 0) setCountries(uniqueCountries);
            return; // Exit early since we already set state
        }
        
        // Count institutions with images on this page
        const institutionsWithImagesCount = finalInstitutions.filter(inst => inst.image || inst.image_url);
        console.log(`📊 INSTITUTIONS WITH IMAGES on this page: ${institutionsWithImagesCount.length}/${finalInstitutions.length}`);
        
        setInstitutions(finalInstitutions);

        // Extract unique filter values from the actual institutions data
        const uniqueTypes = [...new Set(institutionsWithImages.map(inst => inst.type).filter(Boolean))].sort();
        const uniqueCities = [...new Set(institutionsWithImages.map(inst => inst.city).filter(Boolean))].sort();
        const uniqueCountries = [...new Set(institutionsWithImages.map(inst => inst.country || inst.country_name).filter(Boolean))].sort();
        
        // Update filter dropdowns with actual data
        if (uniqueTypes.length > 0) setInstitutionTypes(uniqueTypes);
        if (uniqueCities.length > 0) setCities(uniqueCities);
        if (uniqueCountries.length > 0) setCountries(uniqueCountries);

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
  }, [fetchInstitutions]);

  // Handlers
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1); // Reset to first page when filters change
  };
    const handleResetFilters = () => {
    setFilters({ name: '', type: '', city: '', country: '' });
    setCurrentPage(1); // Reset to first page when filters are reset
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
    console.log('🔍 handleEdit called - navigating to inline edit page for institution:', institution.id);
    // Navigate to inline edit page instead of showing modal
    navigate(`/institutii/${institution.id}/edit`);
  };    const handleViewInstitution = (institution, e) => {
    e.preventDefault();
    
    console.log('🏛️ [InstitutionsPage] handleViewInstitution called for:', institution.id);
    console.log('🔧 [InstitutionsPage] useSeparatePages value:', useSeparatePages);
    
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
  return (
    <StandardPageLayout 
      backgroundColor="bg-gradient-to-b from-primary-50 via-sky-50 to-white"
      title="Instituții"
      subtitle="Descoperă teatrele, operele și alte instituții de artă din România"
      icon="fas fa-building"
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
            Adaugă instituție
          </StandardButton>
        </div>
      )}

      <div className="pb-6">{/* Ultra compact search bar */}
        <div className="mb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Search input - ultra compact */}
            <div className="flex-1 relative">
              <input
                type="text"
                name="name"
                value={filters.name}
                onChange={handleFilterChange}
                placeholder="Caută instituții..."
                className="w-full py-2 pl-8 pr-8 text-sm rounded-md border border-gray-300 bg-white shadow-sm text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
              />
              <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                <i className="fas fa-search text-xs"></i>
              </div>
              {filters.name && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, name: '' })}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <i className="fas fa-times text-xs"></i>
                </button>
              )}
            </div>
          </div>
        </div>        {/* Content wrapper with better centering and responsive max-width */}
        <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16">
          
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Better positioned Filters Sidebar - reduced width */}
            <div className={`${!showFilters && 'hidden'} transition-all duration-300 lg:w-64 flex-shrink-0`}>
              <div className="sticky top-4">
                <StandardCard className="shadow-lg border border-primary-200 rounded-lg bg-white overflow-hidden">
                  <div className="bg-primary-50 -mx-4 -mt-4 px-4 py-3 mb-4 border-b border-primary-100">
                    <h3 className="text-base font-semibold text-primary-800 flex items-start gap-2">
                      <i className="fas fa-sliders-h text-primary-600 text-sm"></i>
                      <span>Filtre avansate</span>
                    </h3>
                  </div>
                  
                  {/* Manual compact filters implementation */}
                  <div className="space-y-3">
                    {/* Type Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-theater-masks mr-1 text-gray-500"></i>
                        Tip instituție
                      </label>
                      <select
                        name="type"
                        value={filters.type}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate tipurile</option>
                        {institutionTypes.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>

                    {/* City Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-map-marker-alt mr-1 text-gray-500"></i>
                        Oraș
                      </label>
                      <select
                        name="city"
                        value={filters.city}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate orașele</option>
                        {cities.map(city => (
                          <option key={city} value={city}>{city}</option>
                        ))}
                      </select>
                    </div>

                    {/* Country Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-flag mr-1 text-gray-500"></i>
                        Țara
                      </label>                      <select
                        name="country"
                        value={filters.country}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate țările</option>
                        {countries.map(country => (
                          <option key={country} value={country}>{country}</option>
                        ))}
                      </select>
                    </div>

                    {/* Has Images Filter */}
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="hasImages"
                        name="hasImages"
                        checked={filters.hasImages}
                        onChange={(e) => setFilters({ ...filters, hasImages: e.target.checked })}
                        className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                      <label htmlFor="hasImages" className="ml-2 text-xs font-medium text-gray-700">
                        <i className="fas fa-image mr-1 text-gray-500"></i>
                        Doar cu imagini
                      </label>
                    </div>

                    {/* Reset Button */}
                    <button
                      onClick={handleResetFilters}
                      className="w-full bg-primary-50 hover:bg-primary-100 text-primary-700 font-medium mt-4 py-2 rounded-md transition-colors duration-300 border border-primary-200 text-sm"
                    >
                      <i className="fas fa-eraser mr-1"></i>
                      Reseteaza filtrele
                    </button>
                  </div>
                </StandardCard>
              </div>
            </div>

            {/* Compact Main Content */}
            <div className="flex-1 min-w-0">
              {/* Compact Status Bar */}
              <StandardCard className="mb-4 p-4 shadow-md border border-primary-200 rounded-lg bg-white">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div className="flex items-center gap-3">
                    {/* Filter toggle button */}
                    <div className="flex border border-primary-300 rounded-md overflow-hidden">                      <StandardButton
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
                        <i className="fas fa-building mr-2 text-primary-600"></i>
                        {(() => {
                          const startIndex = (currentPage - 1) * itemsPerPage + 1;
                          const endIndex = Math.min(currentPage * itemsPerPage, total);
                          return `${startIndex} - ${endIndex} din ${total.toLocaleString()}`;
                        })()}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-row items-center gap-3 w-full md:w-auto flex-wrap">
                    {/* View Mode Toggle */}
                    <div className="flex items-center">
                      <div className="flex border border-primary-300 rounded-md overflow-hidden">                        <StandardButton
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
                          Lista
                        </StandardButton>
                      </div>
                    </div>

                    {/* Sorting - styled like view toggle with Recently added option */}
                    <div className="flex items-center">
                      <div className="flex border border-primary-300 rounded-md overflow-hidden">                        <StandardButton
                          onClick={() => setSort('nameAsc')}
                          size="sm"
                          variant={sort === 'nameAsc' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-sort-alpha-down mr-1"></i>
                          A-Z
                        </StandardButton>
                        <StandardButton
                          onClick={() => setSort('nameDesc')}
                          size="sm"
                          variant={sort === 'nameDesc' ? 'primary' : 'secondary'}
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
                </StandardAlert>
              )}
              <StandardCard className="mb-8">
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
                    {viewMode === 'cards' ? (                      <div className={`grid gap-3 sm:gap-4 md:gap-6 p-3 sm:p-4 ${showFilters 
                        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      }`}>
                        {institutions.map(institution => (
                          <StandardCard
                            key={institution.id}
                            className="overflow-hidden h-full cursor-pointer"
                            hoverable
                            noPadding
                            onClick={(e) => handleViewInstitution(institution, e)}
                          >                            <div className="relative h-40 bg-gradient-to-br from-gray-50 to-sky-50">
                              {(() => {
                                const imageUrl = getImageUrl(institution);
                                  return imageUrl ? (
                                  <img 
                                    src={imageUrl} 
                                    alt={institution.name} 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      console.log(`❌ Image failed to load for institution ${institution.id}: ${imageUrl}`);
                                      e.target.style.display = 'none';
                                      e.target.nextSibling.style.display = 'flex';
                                    }}
                                    onLoad={() => {
                                      console.log(`✅ Image loaded successfully for institution ${institution.id}: ${imageUrl}`);
                                    }}
                                  />
                                ) : null;
                              })()}
                              <div 
                                className="flex justify-center items-center h-full text-gray-300 absolute inset-0"
                                style={{ display: 'none' }}
                              >
                                <i className="fas fa-building text-4xl"></i>
                              </div>{canEditContent(institution.id) && (
                                <div className="absolute top-2 right-2 flex space-x-1">                                  <StandardButton
                                    onClick={(e) => { e.stopPropagation(); handleEdit(institution); }}
                                    variant="ghost"
                                    size="sm"
                                    className="bg-white bg-opacity-90 rounded-full min-h-[32px] min-w-[32px] flex items-center justify-center p-1"
                                    icon="fas fa-edit"
                                  >
                                    Editează
                                  </StandardButton>
                                  <StandardButton
                                    onClick={(e) => { e.stopPropagation(); handleDelete(institution.id); }}
                                    variant="ghost"
                                    size="sm"
                                    className="bg-white bg-opacity-90 rounded-full hover:text-red-600 min-h-[32px] min-w-[32px] flex items-center justify-center p-1"
                                    icon="fas fa-trash-alt"
                                  >
                                    Șterge
                                  </StandardButton>
                                </div>
                              )}
                            </div>
                            <div className="p-4">
                              <h3 className="text-sm font-semibold text-gray-900 leading-tight hover:text-primary-600">
                                {institution.name}
                              </h3>
                              
                              <div className="mt-2 flex flex-wrap gap-1">
                                {institution.type && (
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
                                {institution.founded_year && (
                                  <p><i className="fas fa-calendar mr-1"></i>Înființată: {institution.founded_year}</p>
                                )}
                              </div>
                              
                              {(institution.website || institution.phone) && (
                                <div className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-100">
                                  {institution.website && (
                                    <p><i className="fas fa-globe mr-1"></i>{institution.website}</p>
                                  )}
                                  {institution.phone && (
                                    <p><i className="fas fa-phone mr-1"></i>{institution.phone}</p>
                                  )}
                                </div>
                              )}
                            </div>
                          </StandardCard>
                        ))}
                      </div>                    ) : (                      <div className="p-2 sm:p-3 space-y-1">
                        {institutions.map(institution => {
                          const imageUrl = getImageUrl(institution);
                          
                          // Debug logging for first institution only
                          if (institution.id === institutions[0]?.id) {
                            console.log('🖼️ LIST VIEW - First institution render details:', {
                              id: institution.id,
                              name: institution.name,
                              calculatedImageUrl: imageUrl
                            });
                          }
                          
                          return (
                            <div 
                              key={institution.id} 
                              className="border border-gray-200 rounded-lg p-2 sm:p-3 hover:bg-gray-50 transition-colors cursor-pointer max-w-full overflow-hidden"
                              onClick={(e) => handleViewInstitution(institution, e)}
                            >
                              <div className="flex items-start justify-between gap-3">                                <div className="flex items-start gap-3 flex-1 min-w-0">
                                  {/* Image/Logo - More compact sizing */}                                  <div className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 rounded-md overflow-hidden bg-gray-100 relative">
                                    {imageUrl ? (
                                      <>
                                        <img 
                                          src={imageUrl} 
                                          alt={institution.name}
                                          className="w-full h-full object-cover"
                                          onError={(e) => { 
                                            console.error(`❌ Image load error for institution ${institution.id}: ${imageUrl}`);
                                            e.target.style.display = 'none';
                                            e.target.nextSibling.style.display = 'flex';
                                          }}
                                          onLoad={() => {
                                            console.log(`✅ Image loaded successfully for institution ${institution.id}: ${imageUrl}`);
                                          }}
                                        />
                                        <div 
                                          className="flex justify-center items-center h-full text-gray-300 absolute inset-0"
                                          style={{ display: 'none' }}
                                        >
                                          <i className="fas fa-building text-lg sm:text-xl"></i>
                                        </div>
                                      </>
                                    ) : (
                                      <div className="flex justify-center items-center h-full text-gray-300">
                                        <i className="fas fa-building text-lg sm:text-xl"></i>
                                      </div>
                                    )}
                                  </div>
                                
                                {/* Content - More compact text and spacing */}
                                <div className="flex-1 min-w-0 space-y-0.5">
                                  <h3 className="text-sm font-semibold text-gray-900 hover:text-primary-600 truncate">
                                    {institution.name}
                                  </h3>
                                  <div className="space-y-0.5">
                                    {institution.type && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Tip:</span> {institution.type}
                                      </p>
                                    )}
                                    {institution.city && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Oraș:</span> {institution.city}
                                      </p>
                                    )}
                                    {institution.country && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Țara:</span> {institution.country}
                                      </p>
                                    )}
                                    {institution.founded_year && (
                                      <p className="text-xs text-gray-600 truncate">
                                        <span className="font-medium">Înființată:</span> {institution.founded_year}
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
                                  >
                                    <i className="fas fa-edit text-xs mr-1"></i>
                                    Editează
                                  </button>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleDelete(institution.id); }}
                                    className="px-2 py-1 flex items-center justify-start text-gray-400 hover:text-red-600 transition-colors rounded text-xs whitespace-nowrap"
                                    title="Șterge"
                                  >
                                    <i className="fas fa-trash-alt text-xs mr-1"></i>
                                    Șterge                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Pagination */}
                    {total > itemsPerPage && (
                      <div className="flex justify-center items-center mt-6 space-x-2">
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
