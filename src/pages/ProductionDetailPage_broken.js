import React, { useEffect, useState, useCallback, useMemo } from 'react';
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

// Import new integrated components
import UnifiedGallery from '../components/galleries/UnifiedGallery';

// Helper to normalize external URLs
const normalizeUrl = (u) => (u ? (u.startsWith('http') ? u : `https://${u}`) : '');

const ProductionDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();
  
  // Debug authentication
  console.log('🔍 ProductionDetailPage - canManageContent:', canManageContent());
  console.log('🔧 ProductionDetailPage: useSeparatePages value:', useSeparatePages);
  
  const [production, setProduction] = useState(null);  
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [gallery, setGallery] = useState([]);
  
  // Expansion states for showing all items
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllWorks, setShowAllWorks] = useState(false);  
  const [showAllInstitutions, setShowAllInstitutions] = useState(false);
  
  // Edit modal state
  const [showEditForm, setShowEditForm] = useState(false);
  
  // Work mapping state for title matching
  const [workTitleMatches, setWorkTitleMatches] = useState({});
  
  // Computed values
  const isMultiPartProduction = production && production.title && production.title.includes(';');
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
    console.log('🔄 ProductionDetailPage - Content update:', { fieldName, newContent });
    setProduction(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };
  // Function to search for works by title
  const searchWorkByTitle = useCallback(async (title, cacheKey) => {
    if (!title || !title.trim()) return null;
    
    try {
      console.log(`🔍 Searching for work with title: "${title}"`);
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
        console.log(`❌ No work found for title: "${title}"`);
        return null;
      }
    } catch (error) {
      console.error(`❌ Error searching for work "${title}":`, error);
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
  useEffect(() => {
    const fetchProduction = async () => {
      try {        
        console.log('🔍 ProductionDetailPage: Starting to fetch production data for ID:', id);
        setLoading(true);
        
        // First, fetch the main production data
        const res = await apiClient.get(`/productions/${id}`);
        const prod = res?.data?.data || res?.data;        
        
        if (!prod) {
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
                const map = new Map();
                [...initialImages, ...images].forEach((img) => {
                  const key = img?.id ?? img?.url;
                  if (key && !map.has(key)) map.set(key, img);
                });
                setGallery(Array.from(map.values()));
              }
              console.log('✅ ProductionDetailPage: Gallery loaded');
            })
            .catch(error => {
              console.warn('❌ ProductionDetailPage: Could not load gallery images:', error);
            }),
          
          // Fetch performances data
          apiClient.get(`/integrated/productions/${id}/performances`)
            .then(response => {
              const payload = response?.data;
              if (payload?.success && Array.isArray(payload.data)) {
                setPerformances(payload.data);
              } else if (Array.isArray(payload)) {
                setPerformances(payload);
              }
              console.log('✅ ProductionDetailPage: Performances loaded');
            })
            .catch(error => {
              console.warn('❌ ProductionDetailPage: Could not load performances:', error);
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
        setError('Eroare la încărcarea detaliilor spectacolului.');      } finally {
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
  ];
  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Spectacol" 
      subtitle=""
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
      )}      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">        {/* Profile Header Card */}
        <StandardCard>
          <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
            {/* Production poster */}
            <div className="flex-shrink-0">
              <div className="w-24 h-32 rounded-lg overflow-hidden border-4 border-gray-200 bg-gray-100">
                <img
                  src={(production.images && production.images[0]?.url) || production.image_url || externalImageService.getFallbackImage('production')}
                  alt={`Afiș pentru ${production.title}`}
                  className="w-full h-full object-cover"
                  onError={(e) => { 
                    e.target.src = externalImageService.getFallbackImage('production');
                  }}
                />
              </div>
            </div>
            
            {/* Production title and info */}
            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-2xl font-bold text-gray-900">{cleanText(production.title_ro || production.title || 'Spectacol')}</h1>
              {production.institution?.name && (
                <p className="text-indigo-600 font-medium mt-1 text-lg">{cleanText(production.institution.name)}</p>
              )}
              {(production.premiere_year || production.year) && (
                <p className="text-gray-500 mt-2">{production.premiere_year || production.year}</p>
              )}
            </div>
          </div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">            
            {/* Basic Information - doar dacă există cel puțin un câmp cu date */}
            {(production.production_type || production.genre || production.language || production.duration || 
              production.age_restriction || production.authors || production.director || production.writer ||
              production.crew || production.cast_members || production.team_members || production.country) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Informații de bază
                </h3>
                
                <div className="space-y-4 text-sm">
                  {production.production_type && (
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
                  )}
                  {production.country && (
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
                  )}
                  {production.age_restriction && (
                    <div>
                      <div className="text-gray-500 font-medium">Restricție vârstă:</div>
                      <div className="text-gray-900">{cleanText(production.age_restriction)}</div>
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
                      <div className="text-gray-500 font-medium">Echipa tehnică:</div>
                      <div className="prose prose-gray prose-sm max-w-none">
                        <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.crew, true) }} />
                      </div>
                    </div>
                  )}
                  {production.cast_members && (
                    <div>
                      <div className="text-gray-500 font-medium">Distribuția:</div>
                      <div className="prose prose-gray prose-sm max-w-none">
                        <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.cast_members, true) }} />
                      </div>
                    </div>
                  )}
                  {production.team_members && (
                    <div>
                      <div className="text-gray-500 font-medium">Membri echipă:</div>
                      <div className="prose prose-gray prose-sm max-w-none">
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
              production.end_date || production.closing_date || production.premiere_venue || production.premiere_hall) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                  Detalii premieră și reprezentări
                </h3>
                
                <div className="space-y-4 text-sm">                  
                  {production.premiere_date && (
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
                  )}
                  {production.hall_name && (
                    <div>
                      <div className="text-gray-500 font-medium">Sală:</div>
                      <div className="text-gray-900">{cleanText(production.hall_name)}</div>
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
              production.cinemagia_url || production.trailer_url || production.official_site) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Link-uri externe
                </h3>
                
                <div className="space-y-3">
                  {(production.website_url || production.website || production.official_site) && (
                    <a 
                      href={normalizeUrl(production.website_url || production.website || production.official_site)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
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
            )}

            {/* Social Share Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                Distribuie
              </h3>
              <SocialShareButtons 
                title={cleanText(production.title)}
                subtitle={production.institution?.name}
              />            </StandardCard>
          </div>
          
          {/* Right Column - Detailed Information */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">
            {/* Title Variations */}
            {(production.title_en || production.original_title || production.name_original || production.name_ro) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-globe text-indigo-500 mr-2"></i>
                  Variații ale titlului
                </h3>
                
                <div className="space-y-3 text-sm">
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

            {/* Synopsis Section */}
            {production.synopsis && production.synopsis.trim() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                  Sinopsis
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.synopsis, true) }} />
                </div>
              </StandardCard>
            )}
            {/* Short Description Section */}
            {production.short_description && production.short_description.trim() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-file-text text-indigo-500 mr-2"></i>
                  Descriere scurtă
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.short_description, true) }} />
                </div>
              </StandardCard>
            )}

            {/* Description Section */}
            {production.description && production.description.trim() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.description, true) }} />
                </div>
              </StandardCard>
            )}
            {/* Locul spectacolului Section - doar dacă nu e duplicat cu informațiile din Detalii premieră */}
            {((production.venue_name && production.venue_name !== production.salaPremierei && production.venue_name !== production.premiere_venue) || 
              (production.hall_name && production.hall_name !== production.salaPremierei && production.hall_name !== production.premiere_venue) || 
              (production.venue_country)) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-map-marker-alt text-indigo-500 mr-2"></i>
                  Locul spectacolului
                </h3>
                
                <div className="space-y-4 text-sm">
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
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                  Note de program
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.program_notes, true) }} />
                </div>
              </StandardCard>
            )}            
            {/* Historical Context Section */}
            {production.historical_context && production.historical_context.trim() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Context istoric
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.historical_context, true) }} />
                </div>
              </StandardCard>
            )}

            {/* Critical Analysis Section */}
            {production.critical_analysis && production.critical_analysis.trim() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-search text-indigo-500 mr-2"></i>
                  Analiză critică
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.critical_analysis, true) }} />
                </div>
              </StandardCard>
            )}

            {/* Reception Impact Section */}
            {production.reception_impact && production.reception_impact.trim() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-chart-line text-indigo-500 mr-2"></i>
                  Recepție și impact
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.reception_impact, true) }} />
                </div>
              </StandardCard>
            )}

            {/* Awards Section */}
            {production.awards && production.awards.trim() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Premii și recunoașteri
                </h3>
                <div className="prose prose-gray max-w-none">
                  <div dangerouslySetInnerHTML={{ __html: cleanDescription(production.awards, true) }} />
                </div>
              </StandardCard>
            )}            
            {/* Dynamic Fields Section */}
            {dynamicFields && dynamicFields.length > 0 && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Informații suplimentare
                </h3>
                <DynamicFieldsDisplay 
                  fields={dynamicFields}
                  data={production}
                  entityType="production"
                />
              </StandardCard>
            )}            
            {/* Administrative Information - doar pentru admini și editori */}
            {canManageContent() && (production.reference || production.work_ids || production.hours || production.minutes || 
              production.acts || production.budget || production.box_office || production.notes) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-cog text-indigo-500 mr-2"></i>
                  Informații administrative
                </h3>
                
                <div className="space-y-4 text-sm">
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
                  )}
                  {production.notes && (
                    <div>
                      <div className="text-gray-500 font-medium">Note:</div>
                      <div className="text-gray-900">{cleanText(production.notes)}</div>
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
            )}

            {/* Bibliography and Digital Library */}
            {(production.bibliography || production.digital_library_url) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Resurse bibliografice
                </h3>
                
                <div className="space-y-4 text-sm">
                  {production.bibliography && (
                    <div>
                      <div className="text-gray-500 font-medium">Bibliografie:</div>
                      <div className="prose prose-gray prose-sm max-w-none">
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
        )}        
        {/* Production Statistics and Info - doar pentru admini */}
        {canManageContent() && (production.performance_count || production.updated_at || production.created_by || 
          production.last_edit_date || production.last_edit_user_id) && (
          <StandardCard>
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
              <i className="fas fa-chart-bar text-indigo-500 mr-2"></i>
              Statistici și informații despre înregistrare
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
              )}
            </div>
          </StandardCard>
        )}
      </div>
        </div>        {/* Enhanced Creative Team and Cast Sections with Design System Colors */}
        {relatedPersons && relatedPersons.length > 0 && !isMultiPartProduction && (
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
                              <i className="fas fa-user-edit text-indigo-600 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 truncate group-hover:text-indigo-700">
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
                              <i className="fas fa-user-tie text-blue-600 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 truncate group-hover:text-blue-700">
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
                              className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group border border-gray-200"
                            >
                              <i className="fas fa-cog text-gray-600 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 truncate group-hover:text-gray-700">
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
              };

              return (
                <StandardCard>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-700 flex items-center">
                      <i className="fas fa-users-cog text-indigo-500 mr-2"></i>
                      Echipa creativă
                      {canManageContent() && (
                        <span className="ml-2 text-xs text-gray-500 font-normal">(glisează secțiunile pentru a le rearanja)</span>
                      )}
                    </h3>
                    {creativeTeam.length > 8 && (
                      <button
                        onClick={() => setShowAllPersons(!showAllPersons)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        {showAllPersons ? 'Afișează mai puține' : 'Afișează toate'}
                      </button>
                    )}
                  </div>

                  <div className="space-y-6">
                    {/* Creative Team Summary */}
                    <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <i className="fas fa-users-cog text-indigo-600 mr-2"></i>
                          <span className="font-medium text-slate-800">
                            Echipa creativă: {creativeTeam.length} membri
                          </span>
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
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Render sections in the specified order */}
                    {sectionOrder.slice(0, 3).map(sectionType => renderSectionByType(sectionType)).filter(Boolean)}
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
                              <i className="fas fa-user-astronaut text-indigo-600 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 truncate group-hover:text-indigo-700">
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
                              <i className="fas fa-user text-slate-600 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 truncate group-hover:text-slate-700">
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
                <StandardCard>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-700 flex items-center">
                      <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                      Distribuție
                      {canManageContent() && (
                        <span className="ml-2 text-xs text-gray-500 font-normal">(glisează secțiunile pentru a le rearanja)</span>
                      )}
                    </h3>
                    {castMembers.length > 12 && (
                      <button
                        onClick={() => setShowAllPersons(!showAllPersons)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        {showAllPersons ? 'Afișează mai puține' : 'Afișează toate'}
                      </button>
                    )}
                  </div>

                  <div className="space-y-6">
                    {/* Cast Summary */}
                    <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <i className="fas fa-theater-masks text-indigo-600 mr-2"></i>
                          <span className="font-medium text-slate-800">
                            Distribuția: {castMembers.length} interpreți
                          </span>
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

                    {/* Render cast sections in the specified order */}
                    {sectionOrder.slice(3, 5).map(sectionType => renderCastSectionByType(sectionType)).filter(Boolean)}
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
                <StandardCard>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-700 flex items-center">
                      <i className="fas fa-user text-gray-500 mr-2"></i>
                      Alte persoane asociate
                    </h3>
                    {otherPersons.length > 6 && (
                      <button
                        onClick={() => setShowAllPersons(!showAllPersons)}
                        className="text-sm text-gray-600 hover:text-gray-800 font-medium"
                      >
                        {showAllPersons ? 'Afișează mai puține' : 'Afișează toate'}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(showAllPersons ? otherPersons : otherPersons.slice(0, 6)).map((person, index) => (
                      <Link
                        key={`other-${person.id}-${index}`}
                        to={`/persoane/${person.id}`}
                        className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group border border-gray-200"
                      >
                        <i className="fas fa-user text-gray-500 w-5 mr-3"></i>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900 truncate group-hover:text-gray-700">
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
                <StandardCard>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-700 flex items-center">
                      <i className="fas fa-user text-gray-500 mr-2"></i>
                      Alte persoane asociate
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {otherPersons.map((person, index) => (
                      <Link
                        key={`other-${person.id}-${index}`}
                        to={`/persoane/${person.id}`}
                        className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group border border-gray-200"
                      >
                        <i className="fas fa-user text-gray-600 w-5 mr-3"></i>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900 truncate group-hover:text-gray-700">
                            {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                          </p>
                          <p className="text-xs text-gray-600">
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
        {/* Composition of the Production - Structura spectacolului */}
        {production.title && production.title.includes(';') && (
          <StandardCard>
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
              <i className="fas fa-list text-indigo-500 mr-2"></i>
              Compoziția spectacolului
            </h3>
            
            <div className="space-y-6">
              {production.title.split(';').map((piece, index) => {
                const titleRoParts = production.title_ro ? production.title_ro.split(';') : [];
                const titleEnParts = production.title_en ? production.title_en.split(';') : [];
                
                return (
                  <div key={`piece-${index}`} className="border border-gray-200 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-800 mb-2 flex items-center">
                      <span className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-bold mr-3">
                        {index + 1}
                      </span>
                      {titleRoParts[index] ? cleanText(titleRoParts[index].trim()) : cleanText(piece.trim())}
                    </h4>                      
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm ml-9">
                      {/* Titlu original ca link clickable */}
                      <div>
                        <div className="text-gray-500 font-medium mb-2">Titlu original:</div>                        
                        {workTitleMatches[`original_${index}`] || workTitleMatches[`ro_${index}`] ? (
                          <Link
                            to={`/lucrari/${workTitleMatches[`original_${index}`]?.id || workTitleMatches[`ro_${index}`]?.id}`}
                            className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                          >
                            <i className="fas fa-language text-indigo-500 w-5 mr-3"></i>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                                {cleanText(piece.trim())}
                              </p>
                            </div>
                          </Link>
                        ) : (
                          <div className="flex items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <i className="fas fa-language text-gray-500 w-5 mr-3"></i>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-gray-900">
                                {cleanText(piece.trim())}
                              </p>
                              <p className="text-xs text-gray-500">Titlul original</p>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {/* Titlu englez ca link clickable dacă există */}
                      {titleEnParts[index] ? (
                        <div>
                          <div className="text-gray-500 font-medium mb-2">Titlu englez:</div>                          
                          {workTitleMatches[`en_${index}`] ? (
                            <Link
                              to={`/lucrari/${workTitleMatches[`en_${index}`].id}`}
                              className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                            >
                              <i className="fas fa-globe text-indigo-500 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                                  {cleanText(titleEnParts[index].trim())}
                                </p>
                              </div>
                              <i className="fas fa-external-link-alt text-gray-400 text-xs"></i>
                            </Link>
                          ) : (
                            <div className="flex items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <i className="fas fa-globe text-gray-500 w-5 mr-3"></i>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900">
                                  {cleanText(titleEnParts[index].trim())}
                                </p>
                                <p className="text-xs text-gray-500">Traducere în engleză</p>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div></div>
                      )}                      {/* Enhanced Creative Team for Multi-part Productions */}
                      {index === 0 && relatedPersons.filter(p => p.role === 'Autor').length > 0 && (
                        <div>
                          <div className="text-amber-600 font-medium mb-2 flex items-center">
                            <i className="fas fa-pen-fancy text-amber-500 mr-1"></i>
                            Autori:
                          </div>
                          <div className="space-y-1">
                            {relatedPersons.filter(p => p.role === 'Autor').map((author, authorIndex) => (                              
                              <Link
                                key={`author-${author.id}-${authorIndex}`}
                                to={`/persoane/${author.id}`}
                                className="flex items-center p-3 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors group border border-amber-200"
                              >
                                <i className="fas fa-user-edit text-amber-600 w-5 mr-3"></i>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-gray-900 truncate group-hover:text-amber-700">
                                    {cleanText(`${author.first_name} ${author.last_name}`)}
                                  </p>
                                  <p className="text-xs text-amber-600 font-medium">Autor</p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Enhanced Directors for Multi-part Productions */}
                      {index === 0 && relatedPersons.filter(p => p.role === 'Regizor').length > 0 && (
                        <div>
                          <div className="text-purple-600 font-medium mb-2 flex items-center">
                            <i className="fas fa-video text-purple-500 mr-1"></i>
                            Regie:
                          </div>
                          <div className="space-y-1">
                            {relatedPersons.filter(p => p.role === 'Regizor').map((director, directorIndex) => (                              
                              <Link
                                key={`director-${director.id}-${directorIndex}`}
                                to={`/persoane/${director.id}`}
                                className="flex items-center p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors group border border-purple-200"
                              >
                                <i className="fas fa-user-tie text-purple-600 w-5 mr-3"></i>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-gray-900 truncate group-hover:text-purple-700">
                                    {cleanText(`${director.first_name} ${director.last_name}`)}
                                  </p>
                                  <p className="text-xs text-purple-600 font-medium">Regizor</p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Link către pagina lucrării dacă există */}
                      {relatedWorks && relatedWorks.length > 0 && (
                        <div className="md:col-span-2">
                          <div className="text-gray-500 font-medium mb-2">Lucrări asociate:</div>
                          <div className="space-y-1">
                            {relatedWorks.slice(0, 3).map((work, workIndex) => (                              
                              <Link
                                key={`work-${work.id}-${workIndex}`}
                                to={`/lucrari/${work.id}`}
                                className="flex items-center p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors group"
                              >
                                <i className="fas fa-book text-blue-500 w-5 mr-3"></i>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                                    {cleanText(work.name_ro || work.title || work.name_original || 'Lucrare')}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate">Lucrare literară</p>
                                </div>
                              </Link>
                            ))}
                            {relatedWorks.length > 3 && (
                              <div className="text-xs text-gray-500 text-center py-1">
                                și încă {relatedWorks.length - 3} lucrări...
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Afișare distribuție pentru piesă dacă nu avem persoane asociate */}
                    {relatedPersons.length === 0 && (
                      <div className="ml-9 mt-3 text-xs text-gray-500">
                        <i className="fas fa-info-circle mr-1"></i>
                        Informații despre distribuție disponibile în secțiunea "Persoane asociate"
                      </div>
                    )}
                  </div>
                );
              })}
              
              {/* Informații generale despre spectacol */}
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

        {/* Technical Details - doar pentru admini */}
        {performances && performances.length > 0 && canManageContent() && (
          <StandardCard>
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
              <i className="fas fa-cog text-indigo-500 mr-2"></i>
              Detalii tehnice ({performances.length})
            </h3>
            
            <div className="space-y-4">
              {performances.map((performance, index) => (
                <div key={`performance-${performance.id}-${index}`} className="border border-gray-200 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                    {performance.type_name && (
                      <div>
                        <div className="text-gray-500 font-medium">Tip:</div>
                        <div className="text-gray-900">{cleanText(performance.type_name)}</div>
                      </div>
                    )}
                    {performance.code && (
                      <div>
                        <div className="text-gray-500 font-medium">Cod:</div>
                        <div className="text-gray-900">{cleanText(performance.code)}</div>
                      </div>
                    )}
                    {performance.hall_name && (
                      <div>
                        <div className="text-gray-500 font-medium">Sală:</div>
                        <div className="text-gray-900">{cleanText(performance.hall_name)}</div>
                      </div>
                    )}
                    {performance.institution_name && (
                      <div>
                        <div className="text-gray-500 font-medium">Instituție:</div>
                        <div className="text-gray-900">{cleanText(performance.institution_name)}</div>
                      </div>
                    )}
                    {performance.rank && (
                      <div>
                        <div className="text-gray-500 font-medium">Rang:</div>
                        <div className="text-gray-900">{performance.rank}</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </StandardCard>
        )}

        {/* Related Works Section */}
        {relatedWorks && relatedWorks.length > 0 && (
          <StandardCard>            
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-book text-indigo-500 mr-2"></i>
                Lucrari asociate ({relatedWorks.length})
              </h3>
              {relatedWorks.length > 6 && (
                <button
                  onClick={() => setShowAllWorks(!showAllWorks)}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  {showAllWorks ? 'Afișează mai puține' : 'Afișează toate'}
                </button>
              )}
            </div>            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(showAllWorks ? relatedWorks : relatedWorks.slice(0, 6)).map((work, index) => (
                <Link
                  key={`work-${work.id}-${index}`}
                  to={`/lucrari/${work.id}`}
                  className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                >                  <i className="fas fa-book text-indigo-500 w-5 mr-3"></i>                  
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                      {cleanText(work.name_ro || work.title || work.name || work.name_original || '-')}
                    </p>
                    {work.author && (
                      <p className="text-xs text-gray-500 truncate">
                        {cleanText(work.author)}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </StandardCard>
        )}

        {/* Related Institutions Section */}
        {relatedInstitutions && relatedInstitutions.length > 0 && (
          <StandardCard>            
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-building text-indigo-500 mr-2"></i>
                Instituții asociate ({relatedInstitutions.length})
              </h3>
              {relatedInstitutions.length > 6 && (
                <button
                  onClick={() => setShowAllInstitutions(!showAllInstitutions)}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  {showAllInstitutions ? 'Afișează mai puține' : 'Afișează toate'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(showAllInstitutions ? relatedInstitutions : relatedInstitutions.slice(0, 6)).map((institution, index) => (                
                <Link
                  key={`institution-${institution.id}-${index}`}
                  to={`/institutii/${institution.id}`}
                  className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                >
                  <i className="fas fa-building text-indigo-500 w-5 mr-3"></i>                  
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                      {cleanText(institution.name)}
                    </p>
                    {institution.city && (
                      <p className="text-xs text-gray-500 truncate">
                        {cleanText(institution.city)}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>          
          </StandardCard>          )}        {/* Unified Gallery - Combines display and management in one elegant solution */}        <UnifiedGallery
          entityType="production"
          entityId={production.id}
          gallery={gallery}
          currentMainImage={currentMainImage}
          onGalleryUpdate={handleGalleryUpdate}
          onMainImageChange={handleMainImageChange}
          showExtended={false}
          showManagement="never"
        />
      </div>

      {/* Edit Form Modal - 80% Width to match admin layout */}
      {showEditForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Header similar to AdminLayout */}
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
              
              {/* Content area */}
              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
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
