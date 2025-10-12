import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useDesignSettings } from '../hooks/useDesignSettings';
import WorkForm from '../components/works/WorkForm';
import ProfileModal from '../components/works/ProfileModal';
import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
import settingsService from '../services/settingsService';
import { useContentApproval } from '../services/contentApprovalService';
import { 
  StandardCard, 
  StandardButton,
  StandardAlert
} from '../components/common';
import SafeImage from '../components/common/SafeImage';
import externalImageService from '../services/externalImageService';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const WorksPage = () => {
  console.log('WorksPage component loaded successfully');
    const navigate = useNavigate();
  const { user, canManageContent, canEditContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();
  const { handleFormSubmission } = useContentApproval();
  
  console.log('🔧 WorksPage: useSeparatePages value:', useSeparatePages);
  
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
  // State for works and filters
  const [works, setWorks] = useState([]);
  const [authors, setAuthors] = useState([]);  const [categories, setCategories] = useState([]);
  const [genres, setGenres] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [publicationPlaces, setPublicationPlaces] = useState([]);  const [filters, setFilters] = useState({ 
    title: '', 
    authorId: '', 
    category: '', 
    genre: '', 
    language: '',
    publicationPlace: '',
    hasImages: false
  });
  const [sort, setSort] = useState('titleAsc');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');  const [showFilters, setShowFilters] = useState(false); // State for filter visibility on mobile
  const [viewMode, setViewMode] = useState('list'); // 'cards' or 'list'
  const [imageFilterProgress, setImageFilterProgress] = useState({ loading: false, processed: 0, total: 0 });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editWork, setEditWork] = useState(null);  // Profile modal state
  const [selectedWork, setSelectedWork] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  
  // Pre-load settings to avoid modal flash
  useEffect(() => {
    const preloadSettings = async () => {
      try {
        await settingsService.getSettings();
        console.log('✅ [WorksPage] Settings pre-loaded successfully');
      } catch (error) {
        console.warn('⚠️ [WorksPage] Could not pre-load settings:', error);
      }
    };
    
    preloadSettings();
  }, []); // Run once on mount

  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {        console.log('🔍 Setting up work filter options...');
        
        // Use the new dedicated filter options endpoint
        const filterOptionsResponse = await apiAdapter.getWorkFilterOptions();
        console.log('📊 Raw filter options response:', filterOptionsResponse);
        console.log('📊 Response success:', filterOptionsResponse.success);
        console.log('📊 Response data:', filterOptionsResponse.data);
        
        if (filterOptionsResponse.success && filterOptionsResponse.data) {
          const { categories, genres, languages, publicationPlaces, authors, years } = filterOptionsResponse.data;
            setCategories(categories || []);
          setGenres(genres || []);
          setLanguages(languages || []);
          setPublicationPlaces(publicationPlaces || []);
          setAuthors(authors || []);
          
          console.log('✅ Work filter options loaded from dedicated endpoint:', {
            categories: categories?.length || 0,
            genres: genres?.length || 0,
            languages: languages?.length || 0,
            publicationPlaces: publicationPlaces?.length || 0,
            authors: authors?.length || 0,
            years: years?.length || 0
          });        } else {
          // Fallback if endpoint fails
          setCategories(['Roman', 'Poezie', 'Teatru', 'Nuvelă', 'Eseu']);
          setGenres(['Realism', 'Modernism', 'Clasicism', 'Romantism', 'Postmodernism']);
          setLanguages(['Română', 'Franceză', 'Germană', 'Engleză', 'Italiană']);
          setPublicationPlaces(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
          setAuthors([]);
          
          console.log('⚠️ Using fallback work filter options');
        }      } catch (error) {
        console.error('❌ Error loading work filter options:', error);
        
        // Fallback options
        setCategories(['Roman', 'Poezie', 'Teatru', 'Nuvelă', 'Eseu']);
        setGenres(['Realism', 'Modernism', 'Clasicism', 'Romantism', 'Postmodernism']);
        setLanguages(['Română', 'Franceză', 'Germană', 'Engleză', 'Italiană']);
        setPublicationPlaces(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
        setAuthors([]);
      }
    };
    fetchOptions();
  }, []);  // Load works
  const fetchWorks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Loading works...', { filters, sort, currentPage, itemsPerPage });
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
      
      // 🚨 WORKAROUND: When hasImages filter is active, we need ALL works to filter client-side
      if (filters.hasImages) {
        apiParams.limit = 10000; // Get all works
        apiParams.page = 1; // Always get from first page
        console.log('🖼️ hasImages active: Fetching ALL works for client-side filtering');
      }
      
      const response = await apiAdapter.getWorks(apiParams);
      
      if (response.success) {
        let filteredWorks = [...response.data];
        
        console.log(`📊 Received ${filteredWorks.length} works from API`);
        
        // Apply client-side filtering for search with diacritics (if search term exists)
        if (filters.title && filters.title.trim()) {
          const searchTerm = normalizeText(filters.title.trim());
          console.log('🔍 Applying client-side search filter:', searchTerm);
          
          filteredWorks = filteredWorks.filter(work => {
            const title = normalizeText(work.title || work.name_ro || '');
            const description = normalizeText(work.description || '');
            const author = normalizeText(work.authors_names || '');
            
            return title.includes(searchTerm) || 
                   description.includes(searchTerm) || 
                   author.includes(searchTerm);
          });
          
          console.log(`🔍 After search filtering: ${filteredWorks.length} works`);
        }
        
        // Apply additional client-side filters
        if (filters.category && filters.category.trim()) {
          filteredWorks = filteredWorks.filter(work => 
            (work.category || work.category_name)?.toLowerCase().includes(filters.category.toLowerCase())
          );
          console.log(`📚 After category filtering: ${filteredWorks.length} works`);
        }
        
        if (filters.genre && filters.genre.trim()) {
          filteredWorks = filteredWorks.filter(work => 
            (work.genre || work.genre_name)?.toLowerCase().includes(filters.genre.toLowerCase())
          );
          console.log(`🎭 After genre filtering: ${filteredWorks.length} works`);
        }
        
        if (filters.language && filters.language.trim()) {
          filteredWorks = filteredWorks.filter(work => 
            (work.language || work.original_language)?.toLowerCase().includes(filters.language.toLowerCase())
          );
          console.log(`🌍 After language filtering: ${filteredWorks.length} works`);
        }
        
        if (filters.publicationPlace && filters.publicationPlace.trim()) {
          filteredWorks = filteredWorks.filter(work => 
            (work.publication_place)?.toLowerCase().includes(filters.publicationPlace.toLowerCase())
          );
          console.log(`📍 After publication place filtering: ${filteredWorks.length} works`);
        }
          if (filters.authorId && filters.authorId.toString().trim()) {
          filteredWorks = filteredWorks.filter(work => 
            work.authors_names?.toLowerCase().includes(filters.authorId.toLowerCase())
          );
          console.log(`👤 After author filtering: ${filteredWorks.length} works`);
        }        
        // 🚀 OPTIMIZED: Show works immediately, load images progressively in batches
        console.log('🖼️ Starting progressive image loading for works...');
        
        let worksWithImages = [...filteredWorks];
          // 🚀 OPTIMIZED: Apply "Has Images" filter with progressive loading
        let finalWorks = worksWithImages;
        if (filters.hasImages) {
          console.log('🖼️ hasImages filter active - using progressive approach...');
          console.log(`🔍 Will check images for ${filteredWorks.length} works (after other filters)`);
          
          // Initialize progress tracking
          setImageFilterProgress({ loading: true, processed: 0, total: filteredWorks.length });
          
          // First: Show loading state but with works list
          const paginatedWorks = finalWorks.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
          setWorks(paginatedWorks.map(w => ({ ...w, imageLoading: true })));
          setTotal(filteredWorks.length); // Temporary total
          setLoading(false); // Show the list immediately
          
          // Second: Load images progressively and filter as we go
          const worksWithImages = [];
          const batchSize = 15; // Larger batches but with timeout protection
          
          for (let i = 0; i < filteredWorks.length; i += batchSize) {
            const batch = filteredWorks.slice(i, i + batchSize);
            
            // Add timeout protection for each batch
            const batchPromises = batch.map(async (work) => {
              const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('timeout')), 8000)
              );
              
              const imagePromise = apiClient.get(`/images/gallery/work/${work.id}`)
                .then(galleryResponse => {
                  if (galleryResponse.data.success && galleryResponse.data.images && galleryResponse.data.images.length > 0) {
                    const gallery = galleryResponse.data.images;
                    return {
                      ...work,
                      image: gallery[0].url,
                      image_url: gallery[0].url,
                      gallery: gallery,
                      hasImages: true
                    };
                  }
                  return { ...work, hasImages: false };
                })
                .catch(() => ({ ...work, hasImages: false }));
              
              try {
                return await Promise.race([imagePromise, timeoutPromise]);
              } catch (error) {
                return { ...work, hasImages: false };
              }
            });
            
            const batchResults = await Promise.allSettled(batchPromises);
            const batchWorksWithImages = batchResults
              .filter(result => result.status === 'fulfilled')
              .map(result => result.value)
              .filter(work => work.hasImages);
            
            worksWithImages.push(...batchWorksWithImages);
            
            // Update progress
            const processed = Math.min(i + batchSize, filteredWorks.length);
            setImageFilterProgress({ loading: true, processed, total: filteredWorks.length });
            
            // Update display progressively every batch
            const displayWorks = worksWithImages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
            setWorks(displayWorks);
            setTotal(worksWithImages.length);
            
            console.log(`🖼️ Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(filteredWorks.length / batchSize)} complete. Found ${batchWorksWithImages.length} works with images. Total so far: ${worksWithImages.length}`);
            
            // Small delay to prevent overwhelming the server
            await new Promise(resolve => setTimeout(resolve, 100));
          }
          
          // Final update
          const finalDisplayWorks = worksWithImages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
          setWorks(finalDisplayWorks);
          setTotal(worksWithImages.length);
          setImageFilterProgress({ loading: false, processed: filteredWorks.length, total: filteredWorks.length });
          console.log(`✅ hasImages filter complete: ${worksWithImages.length} works with images found`);
          
        } else {
          // Normal mode: show works immediately, load images in background
          finalWorks = worksWithImages;
          setTotal(response.pagination?.total || response.total || filteredWorks.length);
          
          // Set works immediately (without images)
          setWorks(finalWorks);
          setLoading(false);
          
          // Load images progressively in batches of 5
          console.log('🖼️ Loading images progressively in background...');
          const batchSize = 5;
          for (let i = 0; i < finalWorks.length; i += batchSize) {
            const batch = finalWorks.slice(i, i + batchSize);
            await Promise.all(
              batch.map(async (work) => {
                try {
                  const galleryResponse = await apiClient.get(`/images/gallery/work/${work.id}`);
                  if (galleryResponse.data.success && galleryResponse.data.images && galleryResponse.data.images.length > 0) {
                    const gallery = galleryResponse.data.images;
                    work.image = gallery[0].url;
                    work.image_url = gallery[0].url;
                    work.gallery = gallery;
                    
                    // Update state progressively
                    setWorks(prevWorks => {
                      const updated = [...prevWorks];
                      const workIndex = updated.findIndex(p => p.id === work.id);
                      if (workIndex !== -1) {
                        updated[workIndex] = { ...work };
                      }
                      return updated;
                    });
                  }
                } catch (imageError) {
                  // Silently fail
                }
              })
            );
          }          console.log('✅ Progressive image loading complete');
          return; // Exit early since we already set state
        }
        
        setWorks(finalWorks);
        console.log(`✅ Final result: ${finalWorks.length} works displayed`);
      } else {
        console.error('❌ API response not successful:', response);
        setWorks([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error loading works:', err);
      setError(err.message || 'Eroare la încărcarea lucrărilor');
      setWorks([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, sort, filters, user]);  // Initial load and reload when dependencies change
  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);  // Handlers
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1); // Reset to first page when filters change
    setImageFilterProgress({ loading: false, processed: 0, total: 0 }); // Reset progress
  };
    const handleResetFilters = () => {    
    setFilters({ 
      title: '', 
      authorId: '', 
      category: '', 
      genre: '', 
      language: '',
      publicationPlace: '',
      hasImages: false    });
    setCurrentPage(1); // Reset to first page when filters are reset
    setImageFilterProgress({ loading: false, processed: 0, total: 0 }); // Reset progress
  };
  // Admin functionality handlers
  const handleAdd = () => {
    console.log('🔧 WorksPage handleAdd - useSeparatePages:', useSeparatePages);
    
    if (useSeparatePages) {
      console.log('✅ WorksPage - Navigating to separate page');
      navigate('/lucrari/nou');
      return;
    }
    
    console.log('📱 WorksPage - Showing modal form');
    setEditWork(null);
    setShowForm(true);
  };
  
  const handleEdit = (work) => {
    console.log('🔍 handleEdit called - navigating to inline edit page for work:', work.id);
    // Navigate to inline edit page instead of showing modal
    navigate(`/lucrari/${work.id}/edit`);
  };
  const handleViewWork = (work, e) => {
    e.preventDefault();
    
    console.log('📚 [WorksPage] handleViewWork called for:', work.id);
    console.log('🔧 [WorksPage] useSeparatePages value:', useSeparatePages);
    
    if (useSeparatePages) {
      console.log('✅ [WorksPage] Navigating to detail page...');
      navigate(`/lucrari/${work.id}`);
      return;
    }
    
    // Show modal if separate pages are disabled
    console.log('📱 [WorksPage] Showing modal...');
    setSelectedWork(work);
    setShowProfileModal(true);
  };
  const handleDelete = async (id) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sigur vrei să ștergi această lucrare?')) return;
    try {
      console.log('🗑️ Deleting work:', id);
      
      await apiAdapter.deleteWork(id);
      setSuccess('Lucrarea a fost ștearsă cu succes.');
      
      setCurrentPage(1);
      fetchWorks(); // Refresh the list
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('❌ Error deleting work:', error);
      setError(error.response?.data?.message || 'Eroare la ștergere.');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };  const handleFormSubmit = async (data) => {
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Form submitted:', data);
      
      if (editWork) {
        // Update existing work - handle through approval service
        const result = await handleFormSubmission('work', data, async (formData) => {
          return await apiAdapter.updateWork(editWork.id, formData);
        }, {
          metadata: { 
            action: 'update',
            entity_id: editWork.id,
            entity_name: editWork.name_ro || editWork.title
          }
        });
        
        if (result.status === 'pending_approval') {
          setSuccess('Modificările la lucrare au fost trimise pentru aprobare. Veți fi notificat când vor fi aprobate.');
        } else {
          setSuccess('Lucrarea a fost actualizată cu succes.');
        }
      } else {
        // Create new work - handle through approval service
        const result = await handleFormSubmission('work', data, async (formData) => {
          return await apiAdapter.createWork(formData);
        }, {
          metadata: { 
            action: 'create',
            entity_name: data.name_ro || data.title
          }
        });
        
        if (result.status === 'pending_approval') {
          setSuccess('Lucrarea a fost trimisă pentru aprobare. Veți fi notificat când va fi aprobată.');
        } else {
          setSuccess('Lucrarea a fost adăugată cu succes.');
        }
      }
      
      setShowForm(false);
      setCurrentPage(1);
      fetchWorks(); // Refresh the list
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('❌ Error saving work:', error);
      setError(error.response?.data?.message || error.error || 'Eroare la salvare.');
        // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări', to: '/works' }  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-gradient-to-b from-primary-50 via-sky-50 to-white"
      title="Lucrări"
      subtitle="Descoperă lucrările și textele din literatura română"
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
    >
      {/* Centered Add Button */}
      {canManageContent() && (
        <div className="flex justify-center mb-6">
          <StandardButton
            variant="primary"
            onClick={handleAdd}
            icon="fas fa-plus"
            size="lg"            className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-6 rounded-md text-base"
          >
            Adaugă lucrare
          </StandardButton>
        </div>
      )}

      <div className="pb-6">
        {/* Ultra compact search bar */}
        <div className="mb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Search input - ultra compact */}
            <div className="flex-1 relative">
              <input
                type="text"
                name="title"
                value={filters.title}
                onChange={handleFilterChange}
                placeholder="Caută lucrări..."
                className="w-full py-2 pl-8 pr-8 text-sm rounded-md border border-gray-300 bg-white shadow-sm text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
              />
              <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                <i className="fas fa-search text-xs"></i>
              </div>
              {filters.title && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, title: '' })}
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
                    {/* Author Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-user mr-1 text-gray-500"></i>
                        Autor
                      </label>
                      <select
                        name="authorId"
                        value={filters.authorId}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toți autorii</option>
                        {authors.map(author => (
                          <option key={author.id} value={author.id}>{author.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Category Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-tags mr-1 text-gray-500"></i>
                        Categorie
                      </label>
                      <select
                        name="category"
                        value={filters.category}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate categoriile</option>
                        {categories.map(category => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </div>

                    {/* Genre Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-bookmark mr-1 text-gray-500"></i>
                        Gen literar
                      </label>
                      <select
                        name="genre"
                        value={filters.genre}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate genurile</option>
                        {genres.map(genre => (
                          <option key={genre} value={genre}>{genre}</option>
                        ))}                      </select>
                    </div>

                    {/* Language Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-globe mr-1 text-gray-500"></i>
                        Limba
                      </label>
                      <select
                        name="language"
                        value={filters.language}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate limbile</option>
                        {languages.map(language => (
                          <option key={language} value={language}>{language}</option>
                        ))}
                      </select>
                    </div>

                    {/* Publication Place Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-map-marker-alt mr-1 text-gray-500"></i>
                        Loc publicare
                      </label>                      <select
                        name="publicationPlace"
                        value={filters.publicationPlace}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate locurile</option>
                        {publicationPlaces.map(place => (
                          <option key={place} value={place}>{place}</option>
                        ))}
                      </select>                    </div>

                    {/* Has Images Filter */}
                    <div className="flex items-center">                      <input
                        type="checkbox"
                        id="hasImages"
                        name="hasImages"
                        checked={filters.hasImages}
                        onChange={(e) => {
                          setFilters({ ...filters, hasImages: e.target.checked });
                          setImageFilterProgress({ loading: false, processed: 0, total: 0 });
                          setCurrentPage(1);
                        }}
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
                      Resetează filtrele
                    </button>
                  </div>
                </StandardCard>
              </div>
            </div>

            {/* Main Content */}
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
                        <i className="fas fa-book mr-2 text-primary-600"></i>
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
                          Listă
                        </StandardButton>
                      </div>
                    </div>

                    {/* Sorting - styled like view toggle with Recently added option */}
                    <div className="flex items-center">
                      <div className="flex border border-primary-300 rounded-md overflow-hidden">                        <StandardButton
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
              )}
                {error && (
                <StandardAlert 
                  variant="error" 
                  dismissible 
                  onDismiss={() => setError(null)}
                  className="mb-3"
                >
                  {error}
                </StandardAlert>
              )}

              {/* Image Filter Progress Indicator */}
              {filters.hasImages && imageFilterProgress.loading && (
                <StandardCard className="mb-4 p-4 bg-blue-50 border-blue-200">
                  <div className="flex items-center space-x-3">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-800">
                        Căutăm lucrări cu imagini...
                      </p>
                      <div className="mt-2 bg-blue-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{
                            width: `${imageFilterProgress.total > 0 ? (imageFilterProgress.processed / imageFilterProgress.total) * 100 : 0}%`
                          }}
                        ></div>
                      </div>
                      <p className="text-xs text-blue-600 mt-1">
                        {imageFilterProgress.processed} din {imageFilterProgress.total} verificate
                      </p>
                    </div>
                  </div>
                </StandardCard>
              )}

              <StandardCard className="mb-8">
                {loading ? (
                  <div className="text-center text-gray-400 text-base font-medium py-8 animate-pulse">
                    Încărcăm conținutul...
                  </div>
                ) : works.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Nu există lucrări disponibile.
                  </div>
                ) : (
                  <>                    {/* Paginated Works Display */}                    {viewMode === 'cards' ? (
                      <div className={`grid gap-2 sm:gap-3 p-2 sm:p-3 ${showFilters 
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      }`}>
                        {works.map((work) => (
                            <StandardCard
                              key={work.id}
                              className="overflow-hidden h-full cursor-pointer"
                              hoverable
                              noPadding
                              onClick={(e) => handleViewWork(work, e)}
                            >                              <div className="relative h-16 sm:h-20 bg-gradient-to-br from-gray-50 to-sky-50">
                                {(work.image_url || work.image || (work.gallery && work.gallery.length > 0 && work.gallery[0]?.url)) ? (
                                  <SafeImage 
                                    src={work.image_url || work.image || (work.gallery && work.gallery.length > 0 && work.gallery[0]?.url)} 
                                    alt={work.title} 
                                    className="w-full h-full object-cover"
                                    fallbackSrc={externalImageService.getFallbackImage('work')}
                                    fallbackIcon={externalImageService.getFallbackIcon('work')}
                                    onError={(e) => {
                                      externalImageService.handleImageError(
                                        work.image || work.image_url, 
                                        'work', 
                                        `WorksPage card for ${work.title}`
                                      );
                                    }}                                  />
                                ) : (
                                  <div className="flex justify-center items-center h-full text-gray-300">
                                    <i className="fas fa-book text-2xl sm:text-3xl"></i>
                                  </div>
                                )}{canEditContent(work.institution_id) && (
                                  <div className="absolute top-1 right-1 flex space-x-1">                                    <StandardButton
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEdit(work);
                                      }}
                                      variant="ghost"
                                      size="sm"
                                      className="bg-white bg-opacity-90 rounded-full min-h-[28px] min-w-[28px] flex items-center justify-center p-1"
                                      icon="fas fa-edit"
                                    >
                                      Editează
                                    </StandardButton>
                                    <StandardButton
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(work.id);
                                      }}
                                      variant="ghost"
                                      size="sm"
                                      className="bg-white bg-opacity-90 rounded-full hover:text-red-600 min-h-[28px] min-w-[28px] flex items-center justify-center p-1"
                                      icon="fas fa-trash-alt"
                                    >
                                      Șterge
                                    </StandardButton>
                                  </div>
                                )}</div>
                              <div className="p-2">
                                <h3 className="text-sm font-semibold text-gray-900 leading-tight line-clamp-2">
                                  {work.title}
                                </h3>
                                
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {work.category && (
                                    <span className="inline-block px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                      {work.category}
                                    </span>
                                  )}
                                  {work.genre && (
                                    <span className="inline-block px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                      {work.genre}
                                    </span>
                                  )}
                                </div>
                                
                                <div className="text-xs text-gray-600 mt-1 space-y-0.5">
                                  {work.author && (
                                    <p className="line-clamp-1">Autor: {work.author.name}</p>
                                  )}
                                  {work.publicationDate && (
                                    <p>Publicat: {work.publicationDate}</p>
                                  )}
                                </div>
                              </div>                            </StandardCard>
                          ))}
                      </div>) : (                      <div className="p-2 sm:p-3 space-y-1">
                        {works.map((work) => (<div key={work.id} className="border border-gray-200 rounded-lg p-2 sm:p-3 hover:bg-gray-50 transition-colors cursor-pointer"
                               onClick={(e) => handleViewWork(work, e)}>                              <div className="flex items-start gap-2 sm:gap-3">
                                {/* Image/Logo - Smaller on mobile */}                                <div className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 rounded-md overflow-hidden bg-gray-100">
                                  {(work.image_url || work.image || (work.gallery && work.gallery.length > 0 && work.gallery[0]?.url)) ? (
                                    <SafeImage 
                                      src={work.image_url || work.image || (work.gallery && work.gallery.length > 0 && work.gallery[0]?.url)} 
                                      alt={work.title}
                                      className="w-full h-full object-cover"
                                      fallbackSrc={externalImageService.getFallbackImage('work')}
                                      fallbackIcon={externalImageService.getFallbackIcon('work')}
                                      onError={(e) => {
                                        externalImageService.handleImageError(
                                          work.image || work.image_url, 
                                          'work', 
                                          `WorksPage list for ${work.title}`
                                        );
                                      }}
                                    />
                                  ) : (
                                    <div className="flex justify-center items-center h-full text-gray-300">
                                      <i className="fas fa-book text-lg sm:text-xl"></i>
                                    </div>
                                  )}
                                </div>
                                
                                {/* Content - Flexible width */}
                                <div className="flex-1 min-w-0">
                                  <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 leading-tight">
                                    {work.title}
                                  </h3>
                                  <div className="mt-1 space-y-0.5">
                                    {work.author && (
                                      <div className="text-xs text-gray-600 truncate">
                                        Autor: {work.author.name}
                                      </div>
                                    )}
                                    {work.category && (
                                      <div className="text-xs text-gray-600 truncate">
                                        Categorie: {work.category}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                
                                {/* Action Buttons - Compact vertical stack */}
                                {canEditContent(work.institution_id) && (
                                  <div className="flex flex-col gap-0.5 flex-shrink-0">                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEdit(work);
                                      }}
                                      className="px-2 py-1 flex items-center justify-start text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors text-xs whitespace-nowrap"
                                      title="Editează"
                                    >
                                      <i className="fas fa-edit text-xs mr-1"></i>
                                      Editează
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(work.id);
                                      }}
                                      className="px-2 py-1 flex items-center justify-start text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors text-xs whitespace-nowrap"
                                      title="Șterge"
                                    >
                                      <i className="fas fa-trash-alt text-xs mr-1"></i>
                                      Șterge
                                    </button>
                                  </div>
                                )}
                              </div>                            </div>
                          ))}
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
                      {editWork ? 'Editează lucrarea' : 'Adaugă lucrare nouă'}
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      {editWork ? 'Modifică informațiile despre lucrare' : 'Completează formularul pentru a adăuga o lucrare nouă'}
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
              
              {/* Content area */}              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
                <WorkForm 
                  work={editWork} 
                  onSubmit={handleFormSubmit} 
                  onCancel={() => setShowForm(false)}
                  buttonText={editWork ? 'Salvează modificările' : 'Adaugă'} 
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Work Profile Modal */}<ProfileModal 
        work={selectedWork}
        open={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
      />
    </StandardPageLayout>
  );
};

export default WorksPage;
