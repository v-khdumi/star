import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDesignSettings } from '../hooks/useDesignSettings';
import ProductionForm from '../components/productions/ProductionForm';
import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert, StandardButton } from '../components/common';
import { cleanText, cleanDescription } from '../utils/htmlUtils';
import SocialShareButtons from '../components/common/SocialShareButtons';
import DynamicFieldsDisplay from '../components/common/DynamicFieldsDisplay';
import { useDynamicFields } from '../hooks/useDynamicFields';
import externalImageService from '../services/externalImageService';

// Import rich text CSS for proper formatting
import '../styles/rich-text-content.css';

// Import new integrated components
import UnifiedGallery from '../components/galleries/UnifiedGallery';

// Helper to normalize external URLs
const normalizeUrl = (u) => (u ? (u.startsWith('http') ? u : `https://${u}`) : '');

const ProductionDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();
  
  // Debug authentication and routing
  console.log('🎭 ProductionDetailPage - component loaded with:', {
    id,
    currentPath: window.location.pathname,
    canManageContent: canManageContent(),
    useSeparatePages,
    paramsId: id,
    isNumericId: !isNaN(id),
    timestamp: new Date().toISOString()
  });
  
  // Check if ID is valid
  if (!id || isNaN(id)) {
    console.error('🚨 ProductionDetailPage - Invalid ID:', id);
  }
  
  // Debug authentication
  console.log(' ProductionDetailPage - canManageContent:', canManageContent());
  console.log(' ProductionDetailPage: useSeparatePages value:', useSeparatePages);
    const [production, setProduction] = useState(null);  
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [gallery, setGallery] = useState([]);
    // Expansion states for showing all items
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllWorks, setShowAllWorks] = useState(false);
  const [showAllInstitutions, setShowAllInstitutions] = useState(false);
  
  // Collapse states for creative team and cast sections
  const [showCreativeTeam, setShowCreativeTeam] = useState(false);
  const [showCast, setShowCast] = useState(false);
  
  // Edit modal state
  const [showEditForm, setShowEditForm] = useState(false);
  
  // Work mapping state for title matching
  const [workTitleMatches, setWorkTitleMatches] = useState({});
  
  // Computed values

    // Drag and drop state for admin users
  const [draggedSection, setDraggedSection] = useState(null);
  const [sectionOrder, setSectionOrder] = useState(['authors', 'directors', 'technical', 'principal-actors', 'cast']);
  
  // Handle drag start
  const handleDragStart = (e, sectionId) => {
    if (!canManageContent()) return;
    setDraggedSection(sectionId);
    e.dataTransfer.effectAllowed = 'move';
  };

  // Handle drag over
  const handleDragOver = (e) => {
    if (!canManageContent() || !draggedSection) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  // Handle drop
  const handleDrop = (e, targetSectionId) => {
    if (!canManageContent() || !draggedSection) return;
    e.preventDefault();
    
    if (draggedSection !== targetSectionId) {
      const newOrder = [...sectionOrder];
      const draggedIndex = newOrder.indexOf(draggedSection);
      const targetIndex = newOrder.indexOf(targetSectionId);
      
      // Remove dragged section and insert at target position
      newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, draggedSection);
          setSectionOrder(newOrder);
    }
    
    setDraggedSection(null);
  };
  
  // Dynamic fields for productions
  const { fields: dynamicFields } = useDynamicFields('production');

  // Stable callbacks for GalleryManager to prevent infinite re-renders
  const handleGalleryUpdate = useCallback((newGallery) => {
    setGallery(newGallery);
  }, []);

  const handleMainImageChange = useCallback((imageData) => {
    setProduction(prev => ({
      ...prev,
      poster_url: imageData.poster_url,
      selectedGalleryImageId: imageData.selectedGalleryImageId
    }));
  }, []);
  const currentMainImage = useMemo(() => {
    return production && production.image_url ? { url: production.image_url } : null;
  }, [production]);

  // Handle content updates from EditableTextSection and EditableDropdownSection (unused but kept for future use)
  // eslint-disable-next-line no-unused-vars
  const handleContentUpdate = (fieldName, newContent) => {
    console.log(' ProductionDetailPage - Content update:', { fieldName, newContent });
    setProduction(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };
  // Function to search for works by title
  const searchWorkByTitle = useCallback(async (title, cacheKey) => {
    if (!title || !title.trim()) return null;
    
    try {
      console.log(` Searching for work with title: "${title}"`);
      const response = await apiClient.get(`/works/search-by-title?title=${encodeURIComponent(title.trim())}`);
      
      if (response.data.success && response.data.data && response.data.data.length > 0) {
        const bestMatch = response.data.data[0]; // First result is best match
        
        // Cache the result
        setWorkTitleMatches(prev => ({
          ...prev,
          [cacheKey]: bestMatch
        }));
        
        return bestMatch;
      } else {
        console.log(` No work found for title: "${title}"`);
        return null;
      }
    } catch (error) {
      console.error(` Error searching for work "${title}":`, error);
      return null;
    }
  }, []);  // Function to search all work titles in production
  const searchAllWorkTitles = useCallback(async (productionData) => {
    if (!productionData || !productionData.title) return;

    const titles = productionData.title.split(';');
    const titleRoParts = productionData.title_ro ? productionData.title_ro.split(';') : [];
    const titleEnParts = productionData.title_en ? productionData.title_en.split(';') : [];

    for (let i = 0; i < titles.length; i++) {
      const originalTitle = titles[i]?.trim();
      const roTitle = titleRoParts[i]?.trim();
      const enTitle = titleEnParts[i]?.trim();

      // Search for original title
      if (originalTitle) {
        await searchWorkByTitle(originalTitle, `original_${i}`);
      }

      // Search for Romanian title if different
      if (roTitle && roTitle !== originalTitle) {
        await searchWorkByTitle(roTitle, `ro_${i}`);
      }

      // Search for English title if exists
      if (enTitle) {
        await searchWorkByTitle(enTitle, `en_${i}`);
      }
    }
  }, [searchWorkByTitle]);
  useEffect(() => {    const fetchProduction = async () => {
      try {        
        console.log('🔍 ProductionDetailPage: Starting to fetch production data for ID:', id);
        console.log('🔍 ProductionDetailPage: Current URL:', window.location.href);
        console.log('🔍 ProductionDetailPage: Current pathname:', window.location.pathname);
        setLoading(true);
        
        // First, fetch the main production data
        console.log('🔍 ProductionDetailPage: Making API call to:', `/productions/${id}`);
        const res = await apiClient.get(`/productions/${id}`);
        console.log('🔍 ProductionDetailPage: API response received:', {
          status: res?.status,
          hasData: !!res?.data,
          dataKeys: res?.data ? Object.keys(res.data) : null
        });
        
        const prod = res?.data?.data || res?.data;        
        
        if (!prod) {
          console.error('🚨 ProductionDetailPage: No production data found in response');
          setError('Spectacolul nu a fost găsit.');
          setLoading(false);
          return;
        }
          // Map additional fields that might come with different names
        if (prod.genre_name && !prod.genre) prod.genre = prod.genre_name;
        if (prod.production_type_name && !prod.production_type) prod.production_type = prod.production_type_name;
        if (prod.language_name && !prod.language) prod.language = prod.language_name;
        if (prod.type_name && !prod.production_type) prod.production_type = prod.type_name;
        if (prod.institution_city && !prod.city) prod.city = prod.institution_city;
        
        console.log('✅ ProductionDetailPage: Main production data loaded');
        setProduction({...prod});

        // Initialize gallery from embedded images if present
        const initialImages = Array.isArray(prod?.images) ? prod.images : [];
        if (initialImages.length > 0) {
          setGallery(initialImages);
        }

        // Now fetch all related data in parallel (non-blocking)
        console.log('🔍 ProductionDetailPage: Fetching related data in parallel...');
        
        const fetchPromises = [          // Fetch related persons
          apiClient.get(`/productions/${id}/persons`)
            .then(response => {
              const payload = response?.data;
              let persons = [];
              if (payload?.success && Array.isArray(payload.persons)) {
                persons = payload.persons;
              } else if (Array.isArray(payload)) {
                persons = payload;
              } else if (Array.isArray(payload?.data)) {
                persons = payload.data;
              }
              
              // Remove duplicates based on person ID
              const uniquePersons = persons.filter((person, index, array) => 
                array.findIndex(p => p.id === person.id) === index
              );
              
              setRelatedPersons(uniquePersons);
              console.log('✅ ProductionDetailPage: Related persons loaded, duplicates removed:', persons.length, '->', uniquePersons.length);
            })
            .catch(error => {
              console.warn('❌ ProductionDetailPage: Could not load related persons:', error);
            }),
            // Fetch related works
          apiClient.get(`/productions/${id}/works`)
            .then(response => {
              const payload = response?.data;
              let works = [];
              if (payload?.success && Array.isArray(payload.works)) {
                works = payload.works;
              } else if (Array.isArray(payload)) {
                works = payload;
              } else if (Array.isArray(payload?.data)) {
                works = payload.data;
              }
              
              // Remove duplicates based on work ID
              const uniqueWorks = works.filter((work, index, array) => 
                array.findIndex(w => w.id === work.id) === index
              );
              
              setRelatedWorks(uniqueWorks);
              console.log('✅ ProductionDetailPage: Related works loaded, duplicates removed:', works.length, '->', uniqueWorks.length);
            })
            .catch(error => {
              console.warn('❌ ProductionDetailPage: Could not load related works:', error);
            }),
          
          // Fetch related institutions
          apiClient.get(`/productions/${id}/institutions`)
            .then(response => {
              const payload = response?.data;
              if (payload?.success && Array.isArray(payload.institutions)) {
                setRelatedInstitutions(payload.institutions);
              } else if (Array.isArray(payload)) {
                setRelatedInstitutions(payload);
              } else if (Array.isArray(payload?.data)) {
                setRelatedInstitutions(payload.data);
              }
              console.log('✅ ProductionDetailPage: Related institutions loaded');
            })
            .catch(error => {
              console.warn('❌ ProductionDetailPage: Could not load related institutions:', error);
            }),
            // Fetch gallery images
          apiClient.get(`/images/gallery/production/${prod?.id || id}`)
            .then(response => {
              const g = response?.data;
              let images = [];
              if (g?.success && Array.isArray(g.images)) {
                images = g.images;
              } else if (Array.isArray(g)) {
                images = g;
              } else if (Array.isArray(g?.data)) {
                images = g.data;
              }
              if (images.length > 0 || initialImages.length > 0) {
                setGallery(prev => [...initialImages, ...images].filter((img, index, self) => self.findIndex(i => i.id === img.id) === index));
              }
              console.log('✅ ProductionDetailPage: Gallery loaded');            })
            .catch(error => {
              console.warn('❌ ProductionDetailPage: Could not load gallery images:', error);
            })
        ];

        // Execute all promises in parallel (don't wait for completion to show page)
        Promise.allSettled(fetchPromises).then(() => {
          console.log('✅ ProductionDetailPage: All related data fetch attempts completed');
        });        // Search for work title matches (also async, non-blocking)
        if (prod && prod.title) {
          setTimeout(() => {
            searchAllWorkTitles(prod);
          }, 100); // Small delay to not block initial render
        }
        
        console.log('✅ ProductionDetailPage: Initial data loaded, page ready to display');
          } catch (err) {
        console.error('❌ ProductionDetailPage: Error loading production:', err);
        console.error('❌ ProductionDetailPage: Error details:', {
          message: err?.message,
          status: err?.response?.status,
          statusText: err?.response?.statusText,
          url: err?.config?.url,
          currentPath: window.location.pathname,
          productionId: id
        });
        
        // Set user-friendly error message
        if (err?.response?.status === 404) {
          setError(`Spectacolul cu ID-ul ${id} nu a fost găsit.`);
        } else {
          setError('Eroare la încărcarea detaliilor spectacolului.');
        }
      } finally {
        setLoading(false);    
      }
    };
    fetchProduction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]); // FIXED: Remove searchAllWorkTitles from dependencies to prevent infinite loop// Edit handlers
  const handleEdit = () => {
    console.log('🔍 handleEdit called - useSeparatePages:', useSeparatePages);
    
    if (useSeparatePages) {
      // Navigate to separate edit page
      navigate(`/spectacole/${id}/edit`);
    } else {
      // Show inline modal form
      setShowEditForm(true);
    }
  };
  const handleFormSubmit = async (data) => {
    console.log('🔥 handleFormSubmit called with data:', data);
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Updating production:', data);
      
      await apiAdapter.updateProduction(production.id, data);
      setSuccess('Spectacolul a fost actualizat cu succes.');
      setShowEditForm(false);
      
      // Refresh production data
      const res = await apiClient.get(`/productions/${id}`);
      const updatedProduction = res?.data?.data || res?.data;
      if (updatedProduction) {
        setProduction(updatedProduction);
      }
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('❌ Error updating production:', error);
      setError(error.response?.data?.message || error.error || 'Eroare la salvare.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
      
      throw error;
    }
  };

  if (loading) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Detalii', to: null },
    ];    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Spectacol" 
        subtitle="Încărcăm informațiile spectacolului..."
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Încărcăm detaliile spectacolului...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
  if (error) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Detalii' },
    ];    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare" 
        subtitle="Nu s-au putut încărca informațiile"
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}      >
        <StandardAlert type="error" dismissible onDismiss={() => setError(null)}>
          {error}
        </StandardAlert>
      </StandardPageLayout>
    );
  }

  if (!production) {
    return null;
  }  
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole', to: '/spectacole' },
    { label: cleanText(production.title_ro || production.title), to: null },
  ];  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Detalii Spectacol" 
      subtitle={cleanText(production.title_ro || production.title)}
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
      headerActions={canManageContent() ? (
        <StandardButton
          onClick={handleEdit}
          className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
        >
          <i className="fas fa-edit mr-1"></i>
          Editează
        </StandardButton>
      ) : null}
    >
      {/* Success/Error Messages */}
      {success && (
        <StandardAlert type="success" message={success} />
      )}
      {error && (
        <StandardAlert type="error" message={error} />
      )}      {/* Beautiful Header Card */}
      <StandardCard>
        <div className="relative">
          {/* Header Background */}
          <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{ 
            background: 'rgb(44, 82, 130)'
          }}>
            <div className="absolute inset-0 opacity-20" style={{ 
              backgroundImage: 'url(/assets/images/pattern.png)',
              backgroundRepeat: 'repeat',
              backgroundSize: '120px',
            }}></div>
            
            {/* Production Poster Image */}
            <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">
              <img 
                src={(production.images && production.images[0]?.url) || production.image_url || externalImageService.getFallbackImage('production')}
                alt={`Afiș pentru ${production.title}`}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = externalImageService.getFallbackImage('production');
                }}
              />
            </div>
              {/* Title and Institution */}
            <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
              <h1 className="text-lg sm:text-xl font-bold break-words">
                {cleanText(production.title_ro || production.title) || 'Spectacol'}
              </h1>
              {production.institution?.name && (
                <p className="text-indigo-100 font-medium text-xs sm:text-sm break-words">{production.institution.name}</p>
              )}
            </div>
          </div>
        </div>
        <div className="mt-20 sm:mt-24"></div>      </StandardCard>      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16 mt-8">        {/* Main Content - All Sections Flow Naturally with Better Auto-sizing and More Space */}
        <div className="grid gap-6 sm:gap-8 grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 auto-rows-min items-start">
          {/* All individual sections/cards - they will flow naturally across available columns with more breathing room */}
            {/* Basic Information - doar dacă există cel puțin un câmp cu date */}
            {(production.production_type || production.genre || production.language || production.duration || 
              production.age_restriction || production.authors || production.director || production.writer ||
              production.crew || production.cast_members || production.team_members || production.country) && (              <StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-6 flex items-center min-w-0">
                  <i className="fas fa-info-circle text-indigo-500 mr-2 flex-shrink-0"></i>                  <span className="break-words">Informații de bază</span>
                </h3>
                  <div className="space-y-1 text-sm">{production.production_type && (
                    <div>
                      <div className="text-gray-500 font-medium">Tip spectacol:</div>
                      <div className="text-gray-900">{cleanText(production.production_type)}</div>
                    </div>
                  )}
                  {production.genre && (
                    <div>
                      <div className="text-gray-500 font-medium">Gen:</div>
                      <div className="text-gray-900">{cleanText(production.genre)}</div>
                    </div>
                  )}
                  {production.language && (
                    <div>
                      <div className="text-gray-500 font-medium">Limba:</div>
                      <div className="text-gray-900">{cleanText(production.language)}</div>
                    </div>
                  )}                  {production.country && (
                    <div>
                      <div className="text-gray-500 font-medium">Țara de origine:</div>
                      <div className="text-gray-900">{cleanText(production.country)}</div>
                    </div>
                  )}
                  {production.duration && (
                    <div>
                      <div className="text-gray-500 font-medium">Durată:</div>
                      <div className="text-gray-900">{cleanText(production.duration)}</div>
                    </div>
                  )}                  {production.age_restriction && (
                    <div>
                      <div className="text-gray-500 font-medium">Restricție vârstă:</div>
                      <div className="text-gray-900">{cleanText(production.age_restriction)}</div>
                    </div>
                  )}
                  {production.season && (
                    <div>
                      <div className="text-gray-500 font-medium">Stagiune:</div>
                      <div className="text-gray-900">{cleanText(production.season)}</div>
                    </div>
                  )}
                  {production.authors && (
                    <div>
                      <div className="text-gray-500 font-medium">Autor/i:</div>
                      <div className="text-gray-900">{cleanText(production.authors)}</div>
                    </div>
                  )}
                  {production.writer && (
                    <div>
                      <div className="text-gray-500 font-medium">Scenarist:</div>
                      <div className="text-gray-900">{cleanText(production.writer)}</div>
                    </div>
                  )}
                  {production.director && (
                    <div>
                      <div className="text-gray-500 font-medium">Regizor:</div>
                      <div className="text-gray-900">{cleanText(production.director)}</div>
                    </div>
                  )}
                  {production.crew && (
                    <div>
                      <div className="text-gray-500 font-medium">Echipa tehnică:</div>                      <div className="prose prose-gray prose-sm max-w-none rich-text-content">
                        <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.crew, true) }} />
                      </div>
                    </div>
                  )}
                  {production.cast_members && (
                    <div>
                      <div className="text-gray-500 font-medium">Distribuția:</div>                      <div className="prose prose-gray prose-sm max-w-none rich-text-content">
                        <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.cast_members, true) }} />
                      </div>
                    </div>
                  )}
                  {production.team_members && (
                    <div>
                      <div className="text-gray-500 font-medium">Membri echipă:</div>                      <div className="prose prose-gray prose-sm max-w-none rich-text-content">
                        <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.team_members, true) }} />
                      </div>
                    </div>
                  )}
              </div>
            </StandardCard>
            )}            
            {/* Premiere Details */}
            {(production.premiere_date || production.premiere_year || production.year || 
              (production.venue_city || production.venueCity || production.city || production.premiere_city || production.orasul || production.institution_city) || 
              production.venue_country || production.venue_name || production.hall_name ||
              production.end_date || production.closing_date || production.premiere_venue || production.premiere_hall) && (              <StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-6 flex items-center min-w-0">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2 flex-shrink-0"></i>                  <span className="break-words">Detalii premieră și reprezentări</span>
                </h3>
                  <div className="space-y-1 text-sm">{production.premiere_date && (
                    <div>
                      <div className="text-gray-500 font-medium">Data premierei:</div>
                      <div className="text-gray-900">
                        {(() => {
                          try {
                            // Handle dates in format "YYYY.MM.DD" or standard formats
                            let dateStr = production.premiere_date.toString();
                            if (dateStr.includes('.')) {
                              dateStr = dateStr.replace(/\./g, '-');
                            }
                            const date = new Date(dateStr);
                            if (isNaN(date.getTime())) {
                              return production.premiere_date; // fallback to original string
                            }
                            return date.toLocaleDateString('ro-RO');
                          } catch (error) {
                            return production.premiere_date; // fallback to original string
                          }
                        })()}
                      </div>
                    </div>
                  )}
                  {!production.premiere_date && (production.premiere_year || production.year) && (
                    <div>
                      <div className="text-gray-500 font-medium">An premieră:</div>
                      <div className="text-gray-900">{production.premiere_year || production.year}</div>
                    </div>
                  )}
                  {production.end_date && (
                    <div>
                      <div className="text-gray-500 font-medium">Data sfârșitului:</div>
                      <div className="text-gray-900">{cleanText(production.end_date)}</div>
                    </div>
                  )}
                  {production.closing_date && (
                    <div>
                      <div className="text-gray-500 font-medium">Data închiderii:</div>
                      <div className="text-gray-900">{cleanText(production.closing_date)}</div>
                    </div>
                  )}
                  {production.premiere_venue && (
                    <div>
                      <div className="text-gray-500 font-medium">Locul premierei:</div>
                      <div className="text-gray-900">{cleanText(production.premiere_venue)}</div>
                    </div>
                  )}
                  {production.premiere_hall && (
                    <div>
                      <div className="text-gray-500 font-medium">Sala premierei:</div>
                      <div className="text-gray-900">{cleanText(production.premiere_hall)}</div>
                    </div>
                  )}
                  {(production.venue_city || production.venueCity || production.city || production.premiere_city || production.orasul || production.institution_city) && (
                    <div>
                      <div className="text-gray-500 font-medium">Orașul:</div>
                      <div className="text-gray-900">{cleanText(production.venue_city || production.venueCity || production.city || production.premiere_city || production.orasul || production.institution_city)}</div>
                    </div>
                  )}
                  {production.venue_country && (
                    <div>
                      <div className="text-gray-500 font-medium">Țară:</div>
                      <div className="text-gray-900">{cleanText(production.venue_country)}</div>
                    </div>
                  )}
                  {production.venue_name && (
                    <div>
                      <div className="text-gray-500 font-medium">Locul spectacolului:</div>
                      <div className="text-gray-900">{cleanText(production.venue_name)}</div>
                    </div>
                  )}                  {production.hall_name && (
                    <div>
                      <div className="text-gray-500 font-medium">Sală:</div>
                      <div className="text-gray-900">{cleanText(production.hall_name)}</div>
                    </div>
                  )}
                  {production.performances_count && (
                    <div>
                      <div className="text-gray-500 font-medium">Număr reprezentații din sezon:</div>
                      <div className="text-gray-900">{cleanText(production.performances_count)}</div>
                    </div>
                  )}
                  {production.total_performances && (
                    <div>
                      <div className="text-gray-500 font-medium">Total reprezentații:</div>
                      <div className="text-gray-900">{cleanText(production.total_performances)}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}
            {/* External Links */}
            {(production.website_url || production.wikipedia_url || production.facebook_url || 
              production.instagram_url || production.youtube_url || production.ticket_url ||
              production.facebook || production.instagram || production.youtube || 
              production.twitter || production.website || production.imdb_url || 
              production.cinemagia_url || production.trailer_url || production.official_site) && (              <StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-6 flex items-center min-w-0">
                  <i className="fas fa-link text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Link-uri externe</span>
                </h3>
                  <div className="space-y-4">
                  {(production.website_url || production.website || production.official_site) && (
                    <a 
                      href={normalizeUrl(production.website_url || production.website || production.official_site)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-4 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fas fa-globe text-blue-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Site oficial</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {production.trailer_url && (
                    <a 
                      href={normalizeUrl(production.trailer_url)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fas fa-play text-red-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Trailer</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {production.imdb_url && (
                    <a 
                      href={normalizeUrl(production.imdb_url)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fas fa-film text-yellow-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">IMDb</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {production.cinemagia_url && (
                    <a 
                      href={normalizeUrl(production.cinemagia_url)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fas fa-video text-purple-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Cinemagia</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {production.wikipedia_url && (
                    <a 
                      href={normalizeUrl(production.wikipedia_url)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-gray-700 mr-3">📖</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Wikipedia</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {(production.facebook_url || production.facebook) && (
                    <a 
                      href={normalizeUrl(production.facebook_url || production.facebook)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fab fa-facebook text-blue-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Facebook</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {(production.instagram_url || production.instagram) && (
                    <a 
                      href={normalizeUrl(production.instagram_url || production.instagram)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fab fa-instagram text-pink-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Instagram</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {(production.youtube_url || production.youtube) && (
                    <a 
                      href={normalizeUrl(production.youtube_url || production.youtube)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fab fa-youtube text-red-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">YouTube</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {production.twitter && (
                    <a 
                      href={normalizeUrl(production.twitter)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fab fa-twitter text-blue-400 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Twitter</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}
                  {production.ticket_url && (
                    <a 
                      href={normalizeUrl(production.ticket_url)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <i className="fas fa-ticket-alt text-green-600 w-5 mr-3"></i>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Bilete</span>
                      </div>
                      <span className="text-gray-400 text-xs">↗</span>
                    </a>
                  )}                
                </div>
              </StandardCard>
            )}            {/* Social Share Section */}
            <StandardCard>              <h3 className="text-lg font-semibold text-gray-700 mb-6 flex items-center min-w-0">
                <i className="fas fa-share-alt text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Distribuie:</span>
              </h3>
              <SocialShareButtons 
                title={cleanText(production.title)}
                subtitle={production.institution?.name}
              />            </StandardCard>

          {/* Related Institutions Section */}
          {relatedInstitutions && relatedInstitutions.length > 0 && (
            <StandardCard>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-700 flex items-center min-w-0">
                  <i className="fas fa-building text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Instituții asociate ({relatedInstitutions.length})</span>
                </h3>
              </div>              <div className="space-y-3">
                {(showAllInstitutions ? relatedInstitutions : relatedInstitutions.slice(0, 6)).map((institution, index) => (
                  <Link
                    key={`institution-${institution.id}-${index}`}
                    to={`/institutii/${institution.id}`}
                    className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                  >
                    <i className="fas fa-building text-indigo-500 w-5 mr-3"></i>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 break-words group-hover:text-blue-600">
                        {cleanText(institution.name)}
                      </p>
                      {institution.city && (
                        <p className="text-xs text-gray-500 break-words">
                          {cleanText(institution.city)}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
              {relatedInstitutions.length > 6 && (
                <div className="text-center pt-4">
                  {!showAllInstitutions ? (
                    <button
                      onClick={() => setShowAllInstitutions(true)}
                      className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Vezi toate cele {relatedInstitutions.length} instituții
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowAllInstitutions(false)}
                      className="text-sm text-gray-500 hover:text-gray-700"
                    >
                      Afișează mai puțin
                    </button>
                  )}
                </div>
              )}
            </StandardCard>
          )}{/* Detailed Information Column - wider sections that span multiple columns */}          {/* Title Variations - more compact layout */}
          {(production.title_en || production.original_title || production.name_original || production.name_ro) && (
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-globe text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Variații ale titlului</span>
              </h3>
              
              <div className="space-y-2 text-sm">
                {production.title_en && (
                  <div>
                    <div className="text-gray-500 font-medium">Titlu în engleză:</div>
                    <div className="text-gray-900 italic">{cleanText(production.title_en)}</div>
                  </div>
                )}
                {(production.original_title || production.name_original) && (
                  <div>
                    <div className="text-gray-500 font-medium">Titlu original:</div>
                    <div className="text-gray-900 italic">{cleanText(production.original_title || production.name_original)}</div>
                  </div>
                )}
                {production.name_ro && (
                  <div>
                    <div className="text-gray-500 font-medium">Denumire românească:</div>
                    <div className="text-gray-900">{cleanText(production.name_ro)}</div>
                  </div>
                )}
              </div>
            </StandardCard>
          )}

          {/* Synopsis Section - spans across columns for better readability */}
          {production.synopsis && production.synopsis.trim() && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-3"><StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-6 flex items-center min-w-0">
                  <i className="fas fa-file-alt text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Sinopsis</span>
                </h3>                <div className="prose prose-gray max-w-none rich-text-content">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.synopsis, true) }} />
                </div>
              </StandardCard>
            </div>
          )}

          {/* Short Description Section */}
          {production.short_description && production.short_description.trim() && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">              <StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-6 flex items-center min-w-0">
                  <i className="fas fa-file-text text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Descriere scurtă</span>
                </h3>                <div className="prose prose-gray max-w-none rich-text-content">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.short_description, true) }} />
                </div>
              </StandardCard>
            </div>
          )}          {/* Description Section - spans multiple columns for readability */}
          {production.description && production.description.trim() && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-3"><StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                  <i className="fas fa-align-left text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Descriere</span>
                </h3>                <div className="prose prose-gray max-w-none rich-text-content">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.description, true) }} />
                </div>
              </StandardCard>
            </div>
          )}

          {/* Locul spectacolului Section */}
          {((production.venue_name && production.venue_name !== production.salaPremierei && production.venue_name !== production.premiere_venue) || 
            (production.hall_name && production.hall_name !== production.salaPremierei && production.hall_name !== production.premiere_venue) || 
            (production.venue_country)) && (            <StandardCard>              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-map-marker-alt text-indigo-500 mr-2 flex-shrink-0"></i>                <span className="break-words">Locul spectacolului</span>
              </h3>
              
              <div className="space-y-2 text-sm">
                {production.venue_name && production.venue_name !== production.salaPremierei && production.venue_name !== production.premiere_venue && (
                  <div>
                    <div className="text-gray-500 font-medium">Locația:</div>
                    <div className="text-gray-900">{cleanText(production.venue_name)}</div>
                  </div>
                )}
                {production.hall_name && production.hall_name !== production.salaPremierei && production.hall_name !== production.premiere_venue && (
                  <div>
                    <div className="text-gray-500 font-medium">Sală:</div>
                    <div className="text-gray-900">{cleanText(production.hall_name)}</div>
                  </div>
                )}
                {production.venue_country && (
                  <div>
                    <div className="text-gray-500 font-medium">Țară:</div>
                    <div className="text-gray-900">{cleanText(production.venue_country)}</div>
                  </div>
                )}
              </div>
            </StandardCard>            
          )}

          {/* Program Notes Section */}
          {production.program_notes && production.program_notes.trim() && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">              <StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                  <i className="fas fa-file-alt text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Note de program</span>
                </h3>                <div className="prose prose-gray max-w-none rich-text-content">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.program_notes, true) }} />
                </div>
              </StandardCard>
            </div>
          )}

          {/* Historical Context Section */}
          {production.historical_context && production.historical_context.trim() && (            <StandardCard>              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-history text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Context istoric</span>
              </h3>              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.historical_context, true) }} />
              </div>
            </StandardCard>
          )}

          {/* Critical Analysis Section */}
          {production.critical_analysis && production.critical_analysis.trim() && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">              <StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                  <i className="fas fa-search text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Analiză critică</span>
                </h3>                <div className="prose prose-gray max-w-none rich-text-content">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.critical_analysis, true) }} />
                </div>
              </StandardCard>
            </div>
          )}          {/* Reception Impact Section */}
          {production.reception_impact && production.reception_impact.trim() && (            <StandardCard>              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-chart-line text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Recepție și impact</span>
              </h3>              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.reception_impact, true) }} />
              </div>
            </StandardCard>
          )}

          {/* Critical Reception Section */}
          {production.critical_reception && production.critical_reception.trim() && (
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-star text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Recepția critică</span>
              </h3>
              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.critical_reception, true) }} />
              </div>
            </StandardCard>
          )}

          {/* Press Coverage Section */}
          {production.press_coverage && production.press_coverage.trim() && (
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-newspaper text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Acoperire media</span>
              </h3>
              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.press_coverage, true) }} />
              </div>
            </StandardCard>
          )}

          {/* Audience Reception Section */}
          {production.audience_reception && production.audience_reception.trim() && (
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-users text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Recepția publicului</span>
              </h3>
              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.audience_reception, true) }} />
              </div>
            </StandardCard>
          )}

          {/* Awards Section */}
          {production.awards && production.awards.trim() && (            <StandardCard>              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-trophy text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Premii și recunoașteri</span>
              </h3>              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.awards, true) }} />
              </div>
            </StandardCard>
          )}          {/* Production Notes Section */}
          {production.production_notes && production.production_notes.trim() && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                  <i className="fas fa-clipboard text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Note de producție</span>
                </h3>
                <div className="prose prose-gray max-w-none rich-text-content">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.production_notes, true) }} />
                </div>
              </StandardCard>
            </div>
          )}

          {/* Artistic Concept Section */}
          {production.artistic_concept && production.artistic_concept.trim() && (
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-palette text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Concept artistic</span>
              </h3>
              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.artistic_concept, true) }} />
              </div>
            </StandardCard>
          )}

          {/* Technical Requirements Section */}
          {production.technical_requirements && production.technical_requirements.trim() && (
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-cogs text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Cerințe tehnice</span>
              </h3>
              <div className="prose prose-gray max-w-none rich-text-content">
                <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.technical_requirements, true) }} />
              </div>
            </StandardCard>
          )}

          {/* Tour History Section */}
          {production.tour_history && production.tour_history.trim() && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                  <i className="fas fa-route text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Istoric turnee</span>
                </h3>
                <div className="prose prose-gray max-w-none rich-text-content">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.tour_history, true) }} />
                </div>
              </StandardCard>
            </div>
          )}

          {/* Dynamic Fields Section */}
          {dynamicFields && dynamicFields.length > 0 && (            <StandardCard>              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-info-circle text-indigo-500 mr-2 flex-shrink-0"></i>
                <span className="break-words">Informații suplimentare</span>
              </h3>
              <DynamicFieldsDisplay 
                fields={dynamicFields}
                data={production}
                entityType="production"
              />
            </StandardCard>
          )}          {/* Administrative Information - doar pentru admini și editori */}          {canManageContent() && (production.reference || production.work_ids || production.hours || production.minutes || 
            production.acts || production.budget || production.box_office || production.notes || production.internal_notes) && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-3"><StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                  <i className="fas fa-cog text-indigo-500 mr-2 flex-shrink-0"></i>                  <span className="break-words">Informații administrative</span>
                </h3>
                
                <div className="space-y-2 text-sm">
                  {production.reference && (
                    <div>
                      <div className="text-gray-500 font-medium">Referință:</div>
                      <div className="text-gray-900 font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {cleanText(production.reference)}
                      </div>
                    </div>
                  )}
                  {production.work_ids && (
                    <div>
                      <div className="text-gray-500 font-medium">ID-uri lucrări:</div>
                      <div className="text-gray-900 font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {cleanText(production.work_ids)}
                      </div>
                    </div>
                  )}
                  {production.acts && (
                    <div>
                      <div className="text-gray-500 font-medium">Acte:</div>
                      <div className="text-gray-900">{cleanText(production.acts)}</div>
                    </div>
                  )}
                  {(production.hours || production.minutes) && (
                    <div>
                      <div className="text-gray-500 font-medium">Durată detaliată:</div>
                      <div className="text-gray-900">
                        {production.hours && `${production.hours}h`}
                        {production.hours && production.minutes && ' '}
                        {production.minutes && `${production.minutes}min`}
                      </div>
                    </div>
                  )}
                  {production.budget && (
                    <div>
                      <div className="text-gray-500 font-medium">Buget:</div>
                      <div className="text-gray-900">{cleanText(production.budget)}</div>
                    </div>
                  )}
                  {production.box_office && (
                    <div>
                      <div className="text-gray-500 font-medium">Box office:</div>
                      <div className="text-gray-900">{cleanText(production.box_office)}</div>
                    </div>
                  )}                  {production.notes && (
                    <div>
                      <div className="text-gray-500 font-medium">Note:</div>
                      <div className="text-gray-900">{cleanText(production.notes)}</div>
                    </div>
                  )}
                  {production.internal_notes && (
                    <div>
                      <div className="text-gray-500 font-medium">Note interne:</div>
                      <div className="prose prose-gray prose-sm max-w-none rich-text-content">
                        <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.internal_notes, true) }} />
                      </div>
                    </div>
                  )}
                  {production.updated_at && (
                    <div>
                      <div className="text-gray-500 font-medium">Actualizat la:</div>
                      <div className="text-gray-900 font-mono text-xs">
                        {new Date(production.updated_at).toLocaleDateString('ro-RO')} {new Date(production.updated_at).toLocaleTimeString('ro-RO')}
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            </div>
          )}

          {/* Bibliography and Digital Library */}
          {(production.bibliography || production.digital_library_url) && (            <StandardCard>              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                <i className="fas fa-book-open text-indigo-500 mr-2 flex-shrink-0"></i>                <span className="break-words">Resurse bibliografice</span>
              </h3>
              
              <div className="space-y-2 text-sm">
                {production.bibliography && (
                  <div>
                    <div className="text-gray-500 font-medium">Bibliografie:</div>                    <div className="prose prose-gray prose-sm max-w-none rich-text-content">
                      <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.bibliography, true) }} />
                    </div>
                  </div>
                )}
                {production.digital_library_url && (
                  <div>
                    <div className="text-gray-500 font-medium">Bibliotecă digitală:</div>
                    <a 
                      href={normalizeUrl(production.digital_library_url)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
                    >
                      <i className="fas fa-external-link-alt mr-2"></i>
                      Accesează resursa
                    </a>
                  </div>
                )}            
              </div>
            </StandardCard>
          )}          {/* Production Statistics and Info - doar pentru admini */}
          {canManageContent() && (production.performance_count || production.updated_at || production.created_by || 
            production.last_edit_date || production.last_edit_user_id) && (
            <div className="md:col-span-2 lg:col-span-2 xl:col-span-3"><StandardCard>                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
                  <i className="fas fa-chart-bar text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Statistici și informații despre înregistrare</span>
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  {production.performance_count && (
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <div className="text-blue-700 font-medium">Numărul de reprezentații:</div>
                      <div className="text-blue-900 font-bold text-lg">{production.performance_count}</div>
                    </div>
                  )}
                  {production.last_edit_date && (
                    <div className="bg-yellow-50 p-3 rounded-lg">
                      <div className="text-yellow-700 font-medium">Ultima editare:</div>
                      <div className="text-yellow-900 font-semibold">{cleanText(production.last_edit_date)}</div>
                    </div>
                  )}
                  {production.last_edit_user_id && (
                    <div className="bg-purple-50 p-3 rounded-lg">
                      <div className="text-purple-700 font-medium">Editat de utilizatorul:</div>
                      <div className="text-purple-900 font-mono text-xs">#{production.last_edit_user_id}</div>
                    </div>
                  )}
                  {production.created_by && (
                    <div className="bg-indigo-50 p-3 rounded-lg">
                      <div className="text-indigo-700 font-medium">Creat de:</div>
                      <div className="text-indigo-900 font-mono text-xs">{production.created_by}</div>
                    </div>
                  )}                </div>
              </StandardCard>
            </div>
          )}        {/* Related Works Section */}
          {relatedWorks && relatedWorks.length > 0 && (
            <StandardCard>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-700 flex items-center min-w-0">
                  <i className="fas fa-book text-indigo-500 mr-2 flex-shrink-0"></i>
                  <span className="break-words">Lucrari asociate ({relatedWorks.length})</span>
                </h3>
              </div>              <div className="space-y-3">
                {(showAllWorks ? relatedWorks : relatedWorks.slice(0, 6)).map((work, index) => (
                  <Link
                    key={`work-${work.id}-${index}`}
                    to={`/lucrari/${work.id}`}
                    className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                  >
                    <i className="fas fa-book text-indigo-500 w-5 mr-3"></i>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 break-words group-hover:text-blue-600">
                        {cleanText(work.name_ro || work.title || work.name || work.name_original || '-')}
                      </p>
                      {work.author && (
                        <p className="text-xs text-gray-500 break-words">
                          {cleanText(work.author)}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
              {relatedWorks.length > 6 && (
                <div className="text-center pt-4">
                  {!showAllWorks ? (
                    <button
                      onClick={() => setShowAllWorks(true)}
                      className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Vezi toate cele {relatedWorks.length} lucrări
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowAllWorks(false)}
                      className="text-sm text-gray-500 hover:text-gray-700"
                    >
                      Afișează mai puțin
                    </button>
                  )}
                </div>
              )}</StandardCard>
          )}

        </div>
          {/* Large sections that need full width - outside of the adaptive grid */}

        {/* Multi-part Production Composition */}
        {production.title && production.title.includes(';') && (
          <StandardCard>
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center min-w-0">
              <i className="fas fa-list text-indigo-500 mr-2 flex-shrink-0"></i>
              <span className="break-words">Compoziția spectacolului</span>
            </h3>
          
          <div className="space-y-6">
            {production.title.split(';').map((piece, index) => {
              const titleRoParts = production.title_ro ? production.title_ro.split(';') : [];
              const titleEnParts = production.title_en ? production.title_en.split(';') : [];
              const originalTitle = piece.trim();
              const roTitle = titleRoParts[index]?.trim();
              const enTitle = titleEnParts[index]?.trim();
              const workMatch = workTitleMatches[`original_${index}`] || workTitleMatches[`ro_${index}`] || workTitleMatches[`en_${index}`];

              return (
                <div key={`piece-${index}`} className="border border-gray-200 rounded-lg p-4 bg-slate-50">
                  <h4 className="font-semibold text-gray-800 mb-2">
                    Partea {index + 1}: {cleanText(roTitle || originalTitle)}
                  </h4>                  <div className="text-sm space-y-2">
                    {originalTitle && roTitle && originalTitle !== roTitle && (
                      <p><span className="font-medium text-gray-500">Titlu original:</span> {cleanText(originalTitle)}</p>
                    )}
                    {enTitle && (
                      <p><span className="font-medium text-gray-500">Titlu în engleză:</span> {cleanText(enTitle)}</p>
                    )}
                    {workMatch && (
                      <div className="mt-2">
                        <Link to={`/lucrari/${workMatch.id}`} className="text-blue-600 hover:text-blue-800 font-medium text-xs">
                          <i className="fas fa-book mr-1"></i>
                          Vezi lucrarea asociată: {cleanText(workMatch.title)}
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
              {/* Combined distribution for all parts */}
            {relatedPersons && relatedPersons.length > 0 && (
              <div className="mt-6 pt-4 border-t border-gray-300">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <i className="fas fa-users text-indigo-600 mr-2"></i>
                  Distribuția spectacolului compus
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {relatedPersons.map((person, personIndex) => (
                    <Link
                      key={`combined-${person.id}-${personIndex}`}
                      to={`/persoane/${person.id}`}
                      className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors group"
                    >
                      <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-user text-indigo-600 text-sm"></i>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900 truncate group-hover:text-indigo-700">
                          {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                        </p>
                        {person.role && person.role !== 'M' && (
                          <p className="text-xs text-indigo-600 truncate font-medium">
                            {cleanText(person.role)}
                          </p>
                        )}
                        {person.profession && person.profession !== person.role && (
                          <p className="text-xs text-gray-500 truncate">
                            {cleanText(person.profession)}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="mt-3 text-xs text-gray-600 bg-gray-50 rounded p-2">
                  <i className="fas fa-info-circle mr-1"></i>
                  Distribuția este comună pentru toate părțile spectacolului compus.
                </div>
              </div>
            )}

            <div className="bg-indigo-50 rounded-lg p-4">
              <h4 className="font-semibold text-indigo-800 mb-2 flex items-center">
                <i className="fas fa-theater-masks text-indigo-600 mr-2"></i>
                Spectacol teatral compus
              </h4>
              <div className="text-sm text-indigo-700 mb-2">
                Acest spectacol este compus din {production.title.split(';').length} piese de teatru prezentate împreună.
              </div>
            </div>
          </div>
        </StandardCard>
        )}
          {/* Enhanced Creative Team and Cast Sections with Design System Colors */}
        {relatedPersons && relatedPersons.length > 0 && (
          <>
            {/* Creative Team Section */}
            {(() => {
              const creativeRoles = ['Autor', 'Regizor', 'regizor', 'sunetist', 'lumini', 'scenograf', 'scenarist', 'compozitor', 'coregraf'];
              const creativeTeam = relatedPersons.filter(person => {
                const role = person.role || person.cast_role || '';
                const profession = person.profession || person.qualifier || '';
                return creativeRoles.some(cr => 
                  role.toLowerCase().includes(cr.toLowerCase()) || 
                  profession.toLowerCase().includes(cr.toLowerCase())
                ) || ['Autor', 'Regizor'].includes(role);
              });

              if (creativeTeam.length === 0) return null;

              // Function to render section based on order
              const renderSectionByType = (sectionType) => {
                switch (sectionType) {
                  case 'authors':
                    const authors = creativeTeam.filter(p => p.role === 'Autor');
                    if (authors.length === 0) return null;
                    
                    return (
                      <div 
                        key="authors"
                        draggable={canManageContent()}
                        onDragStart={(e) => handleDragStart(e, 'authors')}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, 'authors')}
                        className={`${canManageContent() ? 'cursor-move' : ''} ${draggedSection === 'authors' ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center mb-3">
                          <i className="fas fa-pen-fancy text-indigo-500 mr-2"></i>
                          <h4 className="font-semibold text-gray-800">Autori</h4>
                          {canManageContent() && (
                            <i className="fas fa-grip-vertical text-gray-400 ml-2" title="Glisează pentru a rearanja"></i>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {authors.map((person, index) => (
                            <Link
                              key={`author-${person.id}-${index}`}
                              to={`/persoane/${person.id}`}
                              className="flex items-center p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors group border border-slate-200"
                            >
                              <i className="fas fa-user-edit text-indigo-600 w-5 mr-3"></i>                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 break-words group-hover:text-indigo-700">
                                  {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                                </p>
                                <p className="text-xs text-indigo-600 font-medium">Autor</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );

                  case 'directors':
                    const directors = creativeTeam.filter(p => p.role === 'Regizor' || (p.profession && p.profession.toLowerCase().includes('regizor')));
                    if (directors.length === 0) return null;
                    
                    return (
                      <div 
                        key="directors"
                        draggable={canManageContent()}
                        onDragStart={(e) => handleDragStart(e, 'directors')}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, 'directors')}
                        className={`${canManageContent() ? 'cursor-move' : ''} ${draggedSection === 'directors' ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center mb-3">
                          <i className="fas fa-video text-indigo-600 mr-2"></i>
                          <h4 className="font-semibold text-gray-800">Regie</h4>
                          {canManageContent() && (
                            <i className="fas fa-grip-vertical text-gray-400 ml-2" title="Glisează pentru a rearanja"></i>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {directors.map((person, index) => (
                            <Link
                              key={`director-${person.id}-${index}`}
                              to={`/persoane/${person.id}`}
                              className="flex items-center p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors group border border-blue-200"
                            >
                              <i className="fas fa-user-tie text-blue-600 w-5 mr-3"></i>                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 break-words group-hover:text-blue-700">
                                  {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                                </p>
                                <p className="text-xs text-blue-600 font-medium">Regizor</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );

                  case 'technical':
                    const technicalStaff = creativeTeam.filter(p => {
                      const profession = (p.profession || p.qualifier || '').toLowerCase();
                      const role = (p.role || '').toLowerCase();
                      return (profession.includes('sunetist') || profession.includes('lumini') || 
                             profession.includes('scenograf') || profession.includes('coregraf') ||
                             role.includes('colaborator')) && 
                             !['Autor', 'Regizor'].includes(p.role);
                    });
                    
                    if (technicalStaff.length === 0) return null;
                    
                    return (
                      <div 
                        key="technical"
                        draggable={canManageContent()}
                        onDragStart={(e) => handleDragStart(e, 'technical')}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, 'technical')}
                        className={`${canManageContent() ? 'cursor-move' : ''} ${draggedSection === 'technical' ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center mb-3">
                          <i className="fas fa-tools text-gray-600 mr-2"></i>
                          <h4 className="font-semibold text-gray-800">Echipa tehnică și artistică</h4>
                          {canManageContent() && (
                            <i className="fas fa-grip-vertical text-gray-400 ml-2" title="Glisează pentru a rearanja"></i>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {technicalStaff.map((person, index) => (
                            <Link
                              key={`technical-${person.id}-${index}`}
                              to={`/persoane/${person.id}`}
                              className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group border border-gray-200"                            >
                              <i className="fas fa-cog text-gray-600 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 break-words group-hover:text-gray-700">
                                  {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                                </p>
                                <p className="text-xs text-gray-600 font-medium">
                                  {cleanText(person.profession || person.qualifier || person.role || 'Colaborator')}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );

                  default:
                    return null;
                }
              };              return (
                <StandardCard>
                  <div className="space-y-6">
                    {/* Creative Team Summary - Clickable to toggle details visibility */}
                    <div 
                      className="bg-slate-50 rounded-lg p-4 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => setShowCreativeTeam(!showCreativeTeam)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <i className="fas fa-users-cog text-indigo-600 mr-2"></i>
                          <span className="font-medium text-slate-800">
                            Echipa creativă: {creativeTeam.length} membri
                          </span>
                          <i className={`fas ${showCreativeTeam ? 'fa-chevron-up' : 'fa-chevron-down'} text-slate-600 ml-2 text-sm`}></i>
                        </div>
                        <div className="text-sm text-slate-600 flex flex-wrap gap-1">
                          {creativeTeam.filter(p => p.role === 'Autor').length > 0 && (
                            <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full text-xs mr-1 font-medium border border-indigo-200">
                              <i className="fas fa-pen-fancy mr-1"></i>
                              {creativeTeam.filter(p => p.role === 'Autor').length} Autori
                            </span>
                          )}
                          {creativeTeam.filter(p => p.role === 'Regizor' || (p.profession && p.profession.toLowerCase().includes('regizor'))).length > 0 && (
                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs mr-1 font-medium border border-blue-200">
                              <i className="fas fa-video mr-1"></i>
                              {creativeTeam.filter(p => p.role === 'Regizor' || (p.profession && p.profession.toLowerCase().includes('regizor'))).length} Regizori
                            </span>
                          )}
                          {creativeTeam.filter(p => {
                            const profession = (p.profession || p.qualifier || '').toLowerCase();
                            const role = (p.role || '').toLowerCase();
                            return (profession.includes('sunetist') || profession.includes('lumini') || 
                                   profession.includes('scenograf') || profession.includes('coregraf') ||
                                   role.includes('colaborator')) && 
                                   !['Autor', 'Regizor'].includes(p.role);
                          }).length > 0 && (
                            <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs font-medium border border-gray-200">
                              <i className="fas fa-tools mr-1"></i>
                              {creativeTeam.filter(p => {
                                const profession = (p.profession || p.qualifier || '').toLowerCase();
                                const role = (p.role || '').toLowerCase();
                                return (profession.includes('sunetist') || profession.includes('lumini') || 
                                       profession.includes('scenograf') || profession.includes('coregraf') ||
                                       role.includes('colaborator')) && 
                                       !['Autor', 'Regizor'].includes(p.role);
                              }).length} Colaboratori
                            </span>
                          )}                        </div>
                      </div>
                    </div>

                    {/* Render sections in the specified order - Only show when expanded */}
                    {showCreativeTeam && sectionOrder.slice(0, 3).map(sectionType => renderSectionByType(sectionType)).filter(Boolean)}
                  </div>
                </StandardCard>
              );
            })()}

            {/* Cast/Distribution Section */}
            {(() => {
              const castMembers = relatedPersons.filter(person => {
                const profession = (person.profession || person.qualifier || '').toLowerCase();
                const sourceType = person.source_type;
                return profession.includes('actor') || profession.includes('actriță') || 
                       profession.includes('interpret') || sourceType === 'cast' ||
                       (person.role === 'Actor principal' && !profession.includes('regizor'));
              });

              if (castMembers.length === 0) return null;

              // Function to render cast sections
              const renderCastSectionByType = (sectionType) => {
                switch (sectionType) {
                  case 'principal-actors':
                    const principalActors = castMembers.filter(p => p.role === 'Actor principal');
                    if (principalActors.length === 0) return null;
                    
                    return (
                      <div 
                        key="principal-actors"
                        draggable={canManageContent()}
                        onDragStart={(e) => handleDragStart(e, 'principal-actors')}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, 'principal-actors')}
                        className={`${canManageContent() ? 'cursor-move' : ''} ${draggedSection === 'principal-actors' ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center mb-3">
                          <i className="fas fa-star text-indigo-500 mr-2"></i>
                          <h4 className="font-semibold text-gray-800">Actori principali</h4>
                          {canManageContent() && (
                            <i className="fas fa-grip-vertical text-gray-400 ml-2" title="Glisează pentru a rearanja"></i>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {principalActors.map((person, index) => (
                            <Link
                              key={`principal-${person.id}-${index}`}
                              to={`/persoane/${person.id}`}
                              className="flex items-center p-3 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors group border border-indigo-200"
                            >
                              <i className="fas fa-user-astronaut text-indigo-600 w-5 mr-3"></i>                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 break-words group-hover:text-indigo-700">
                                  {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                                </p>
                                <p className="text-xs text-indigo-600 font-medium">Actor principal</p>
                                {person.qualifier && (
                                  <p className="text-xs text-gray-500">{cleanText(person.qualifier)}</p>
                                )}
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );

                  case 'cast':
                    const otherCast = castMembers.filter(p => p.role !== 'Actor principal');
                    if (otherCast.length === 0) return null;
                    
                    return (
                      <div 
                        key="cast"
                        draggable={canManageContent()}
                        onDragStart={(e) => handleDragStart(e, 'cast')}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, 'cast')}
                        className={`${canManageContent() ? 'cursor-move' : ''} ${draggedSection === 'cast' ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center mb-3">
                          <i className="fas fa-users text-slate-600 mr-2"></i>
                          <h4 className="font-semibold text-gray-800">Distribuția completă</h4>
                          {canManageContent() && (
                            <i className="fas fa-grip-vertical text-gray-400 ml-2" title="Glisează pentru a rearanja"></i>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                          {(showAllPersons ? otherCast : otherCast.slice(0, 8)).map((person, index) => (
                            <Link
                              key={`cast-${person.id}-${index}`}
                              to={`/persoane/${person.id}`}
                              className="flex items-center p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors group border border-slate-200"
                            >
                              <i className="fas fa-user text-slate-600 w-5 mr-3"></i>                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 break-words group-hover:text-slate-700">
                                  {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                                </p>
                                <p className="text-xs text-slate-600 font-medium">
                                  {cleanText(person.profession || person.qualifier || 'Actor')}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                        {otherCast.length > 8 && !showAllPersons && (
                          <div className="text-center mt-3">
                            <button
                              onClick={() => setShowAllPersons(true)}
                              className="text-sm text-slate-600 hover:text-slate-800 font-medium"
                            >
                              și încă {otherCast.length - 8} membri ai distribuției...
                            </button>
                          </div>
                        )}
                      </div>
                    );

                  default:
                    return null;
                }
              };

              return (
                <StandardCard>                  <div className="flex items-center justify-between mb-6">                    <h3 className="text-lg font-semibold text-gray-700 flex items-center min-w-0">
                      <i className="fas fa-theater-masks text-indigo-500 mr-2 flex-shrink-0"></i>
                      <span className="break-words">Distribuție</span>
                      {canManageContent() && (
                        <span className="ml-2 text-xs text-gray-500 font-normal hidden sm:inline">(glisează secțiunile pentru a le rearanja)</span>
                      )}
                    </h3>
                  </div>

                  <div className="space-y-6">                    {/* Cast Summary - Clickable to toggle visibility */}
                    <div 
                      className="bg-slate-50 rounded-lg p-4 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => setShowCast(!showCast)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <i className="fas fa-theater-masks text-indigo-600 mr-2"></i>
                          <span className="font-medium text-slate-800">
                            Distribuția: {castMembers.length} interpreți
                          </span>
                          <i className={`fas ${showCast ? 'fa-chevron-up' : 'fa-chevron-down'} text-slate-600 ml-2 text-sm`}></i>
                        </div>
                        <div className="text-sm text-slate-600 flex flex-wrap gap-1">
                          {castMembers.filter(p => p.role === 'Actor principal').length > 0 && (
                            <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full text-xs mr-1 font-medium border border-indigo-200">
                              <i className="fas fa-star mr-1"></i>
                              {castMembers.filter(p => p.role === 'Actor principal').length} Actori principali
                            </span>
                          )}
                          {castMembers.filter(p => p.role !== 'Actor principal').length > 0 && (
                            <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-full text-xs font-medium border border-slate-200">
                              <i className="fas fa-users mr-1"></i>
                              {castMembers.filter(p => p.role !== 'Actor principal').length} Alți interpreți
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Render cast sections in the specified order - Only show when expanded */}
                    {showCast && sectionOrder.slice(3, 5).map(sectionType => renderCastSectionByType(sectionType)).filter(Boolean)}
                  </div>
                </StandardCard>
              );
            })()}

            {/* Other Associated Persons - Fallback for uncategorized persons */}
            {(() => {
              const creativeRoles = ['Autor', 'Regizor', 'regizor', 'sunetist', 'lumini', 'scenograf', 'scenarist', 'compozitor', 'coregraf'];
              const creativeTeam = relatedPersons.filter(person => {
                const role = person.role || person.cast_role || '';
                const profession = person.profession || person.qualifier || '';
                return creativeRoles.some(cr => 
                  role.toLowerCase().includes(cr.toLowerCase()) || 
                  profession.toLowerCase().includes(cr.toLowerCase())
                ) || ['Autor', 'Regizor'].includes(role);
              });

              const castMembers = relatedPersons.filter(person => {
                const profession = (person.profession || person.qualifier || '').toLowerCase();
                const sourceType = person.source_type;
                return profession.includes('actor') || profession.includes('actriță') || 
                       profession.includes('interpret') || sourceType === 'cast' ||
                       (person.role === 'Actor principal' && !profession.includes('regizor'));
              });

              const categorizedIds = [...creativeTeam, ...castMembers].map(p => p.id);
              const otherPersons = relatedPersons.filter(person => !categorizedIds.includes(person.id));

              if (otherPersons.length === 0) return null;

              return (
                <StandardCard>                  <div className="flex items-center justify-between mb-4">                    <h3 className="text-lg font-semibold text-gray-700 flex items-center min-w-0">
                      <i className="fas fa-user text-gray-500 mr-2 flex-shrink-0"></i>
                      <span className="break-words">Alte persoane asociate</span>
                    </h3>
                   </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(showAllPersons ? otherPersons : otherPersons.slice(0, 6)).map((person, index) => (
                      <Link
                        key={`other-${person.id}-${index}`}
                        to={`/persoane/${person.id}`}
                        className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group border border-gray-200"
                      >                        <i className="fas fa-user text-gray-500 w-5 mr-3"></i>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900 break-words group-hover:text-gray-700">
                            {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                          </p>
                          <p className="text-xs text-gray-600 font-medium">
                            {cleanText(person.profession || person.qualifier || person.role || 'Colaborator')}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </StandardCard>
              );
            })()}
          </>
        )}

        {/* Multi-part Production Details */}

        {/* Unified Gallery - Combines display and management in one elegant solution */}
        <UnifiedGallery
          entityType="production"
          entityId={production.id}
          gallery={gallery}
          currentMainImage={currentMainImage}
          onGalleryUpdate={handleGalleryUpdate}
          onMainImageChange={handleMainImageChange}
          showExtended={false}
          showManagement="never"        />
      </div>

      {/* Edit Form Modal - 80% Width to match admin layout */}
      {showEditForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Modal Header */}
              <div className="bg-white border-b border-gray-200 px-4 lg:px-6 xl:px-8 py-4 rounded-t-lg flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                      Editează spectacolul
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      Modifică informațiile despre spectacol
                    </p>
                  </div>
                  <StandardButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEditForm(false)}
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
                    aria-label="Închide formularul"
                  >
                    <i className="fas fa-times" aria-hidden="true"></i>
                    <span className="sr-only">Închide</span>
                  </StandardButton>
                </div>
              </div>
              
              {/* Modal Body */}              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
                {console.log('🔍 ProductionDetailPage - Passing handleFormSubmit:', { 
                  handleFormSubmit, 
                  type: typeof handleFormSubmit, 
                  isFunction: typeof handleFormSubmit === 'function',
                  constructorName: handleFormSubmit?.constructor?.name,
                  stringified: handleFormSubmit.toString().substring(0, 100) + '...'
                })}
                <ProductionForm 
                  production={production} 
                  onSubmit={handleFormSubmit}
                  onCancel={() => setShowEditForm(false)}
                  buttonText="Salvează modificările" 
                />
              </div>
            </div>
          </div>        
        </div>
      )}

    </StandardPageLayout>
  );
};

export default ProductionDetailPage;
