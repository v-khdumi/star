import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardButton } from '../components/common';
import apiClient from '../services/apiClient';
import { cleanText } from '../utils/htmlUtils';
import SocialShareButtons from '../components/common/SocialShareButtons';
import DynamicFieldsDisplay from '../components/common/DynamicFieldsDisplay';
import { useDynamicFields } from '../hooks/useDynamicFields';
import { useDesignSettings } from '../hooks/useDesignSettings';
import externalImageService from '../services/externalImageService';
import PerformanceHistory from '../components/performances/PerformanceHistory';
import { useAuth } from '../context/AuthContext';

// Helper to normalize external URLs
const normalizeUrl = (u) => (u ? (u.startsWith('http') ? u : `https://${u}`) : '');

const WorkDetailPage = () => {  const { id } = useParams();
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();
  
  // Debug authentication
  console.log('🔍 WorkDetailPage - canManageContent:', canManageContent());
  console.log('🔧 WorkDetailPage: useSeparatePages value:', useSeparatePages);
  
  const [work, setWork] = useState(null);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Edit modal state
  const [showEditForm, setShowEditForm] = useState(false);

  // Expansion states for showing all items
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllProductions, setShowAllProductions] = useState(false);
  // Dynamic fields for works
  const { fields: dynamicFields } = useDynamicFields('work');
  // Edit handler
  const handleEdit = () => {
    console.log('🔍 handleEdit called - useSeparatePages:', useSeparatePages, 'for work:', id);
    
    if (useSeparatePages) {
      // Navigate to separate edit page
      navigate(`/lucrari/${id}/edit`);
    } else {
      // Show inline modal form
      setShowEditForm(true);
    }
  };
  useEffect(() => {
    const fetchWorkDetails = async () => {
      try {
        setLoading(true);
        // Fetch work details directly from API endpoint
        const workResponse = await apiClient.get(`/works/${id}`);
        const workObj = workResponse?.data?.data || workResponse?.data;
        if (workObj && typeof workObj === 'object') {
          // Fix image URLs to use correct backend URL
          const fixImageUrl = (url) => {
            if (!url) return url;
            if (url.startsWith('/api/')) {
              return `http://localhost:3002${url}`;
            }
            return url;
          };

          // Map and fix image URLs
          const mappedWorkData = {
            ...workObj,
            image_url: fixImageUrl(workObj.imageUrl || workObj.image_url),
            image: fixImageUrl(workObj.imageUrl || workObj.image_url || workObj.image),
          };

          console.log('🔍 WorkDetailPage - Image URL mapping:', {
            'original_imageUrl': workObj.imageUrl,
            'original_image_url': workObj.image_url,
            'fixed_image_url': mappedWorkData.image_url,
            'fixed_image': mappedWorkData.image
          });

          setWork(mappedWorkData);
        } else {
          setError('Lucrarea nu a fost găsită.');
        }        // Load gallery images for this work (if available)
        try {
          const gid = (workObj && workObj.id) ? workObj.id : id;
          const galleryResponse = await apiClient.get(`/images/gallery/work/${gid}`);
          if (galleryResponse.data.success) {
            setGallery(galleryResponse.data.images || []);
            console.log('✅ WorkDetailPage: Gallery loaded:', galleryResponse.data.images?.length || 0, 'images');
          }
        } catch (galleryErr) {
          console.warn('WorkDetailPage: Could not load gallery for work:', galleryErr);
          setGallery([]);
        }// Fetch related persons using robust payload handling
        try {
          const personsResponse = await apiClient.get(`/works/${id}/persons`);
          const payload = personsResponse?.data;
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
          console.log('✅ WorkDetailPage: Related persons loaded, duplicates removed:', persons.length, '->', uniquePersons.length);
        } catch (personsError) {
          console.warn('❌ WorkDetailPage: Could not load related persons:', personsError);
        }        // Fetch related productions using robust payload handling
        try {
          const productionsResponse = await apiClient.get(`/works/${id}/productions`);
          const payload = productionsResponse?.data;
          let productions = [];
          if (payload?.success && Array.isArray(payload.productions)) {
            productions = payload.productions;
          } else if (Array.isArray(payload)) {
            productions = payload;
          } else if (Array.isArray(payload?.data)) {
            productions = payload.data;
          }
          
          // Remove duplicates based on production ID
          const uniqueProductions = productions.filter((production, index, array) => 
            array.findIndex(p => p.id === production.id) === index
          );
          
          setRelatedProductions(uniqueProductions);
          console.log('✅ WorkDetailPage: Related productions loaded, duplicates removed:', productions.length, '->', uniqueProductions.length);
        } catch (productionsError) {
          console.warn('❌ WorkDetailPage: Could not load related productions:', productionsError);
        }
      } catch (err) {
        console.error('Error fetching work details:', err);
        setError('Eroare la încărcarea detaliilor lucrării.');
      } finally {
        setLoading(false);
      }
    };

    fetchWorkDetails();
  }, [id]);
  if (loading) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Lucrare" 
        icon="fas fa-book"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Lucrări', to: '/lucrari' },
          { label: 'Detalii', to: null },
        ]}
        showBackButton={true}      >
        <StandardCard>
          <div className="py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mb-4"></div>
            <p className="text-gray-500">Se încarcă detaliile lucrării...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
  if (error || !work) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare" 
        icon="fas fa-exclamation-triangle"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Lucrări', to: '/lucrari' },
          { label: 'Eroare', to: null },
        ]}
        showBackButton={true}      >
        <StandardCard>
          <div className="py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center mb-4">
              <i className="fas fa-exclamation-triangle text-red-600 text-2xl ml-5"></i>
            </div>
            <p className="text-gray-600 mb-2">{error || 'Lucrarea nu a fost găsită.'}</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări', to: '/lucrari' },
    { label: work.name_original || work.name_ro || work.title || 'Titlu original', to: null },  ];
  return (    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={cleanText(work.name_original || work.name_ro || work.title) || 'Lucrare'}
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      showBackButton={true}      headerActions={(() => {
        const canManage = canManageContent();
        console.log('🔍 WorkDetailPage - Rendering headerActions, canManageContent:', canManage);
        
        if (canManage) {
          return (
            <StandardButton
              onClick={handleEdit}
              className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
            >
              <i className="fas fa-edit mr-1"></i>
              Editează
            </StandardButton>
          );
        }
        return null;
      })()}
    >      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">        {/* Profile Header Card */}
        <StandardCard>
          <div className="relative">
            <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{background: 'rgb(44, 82, 130)'}}>
              <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'url("/assets/images/pattern.png")', backgroundRepeat: 'repeat', backgroundSize: '120px'}}></div>
                <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">
                <img
                  src={work.image_url || work.image || (gallery && gallery.length > 0 ? gallery[0].url : null) || externalImageService.getFallbackImage('work')}
                  alt={`Copertă pentru ${work.name_original || work.name_ro || work.title}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                  onError={(e) => { 
                    e.target.src = externalImageService.getFallbackImage('work');
                  }}
                />
              </div>

              <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">{cleanText(work.name_original || work.name_ro || work.title || 'Lucrare')}</h1>
                {work.author_name && (
                  <p className="text-sm opacity-90 truncate">{cleanText(work.author_name)}</p>
                )}
                {work.year && (
                  <p className="text-xs opacity-75">{work.year}</p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-20 sm:mt-24"></div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            {/* Basic Information */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>                <div className="space-y-3 text-sm">
                {work.name_original && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">Titlu original:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.name_original}</div>
                  </div>
                )}
                
                {(work.name_en || work.english_title) && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">Titlu englez:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.name_en || work.english_title}</div>
                  </div>
                )}                {(work.subtitle || work.subtitle_ro) && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">Subtitlu:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.subtitle || work.subtitle_ro}</div>
                  </div>
                )}

                {work.author && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">Autor:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.author}</div>
                  </div>
                )}

                {work.original_language && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">Limba originală:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.original_language}</div>
                  </div>
                )}

                {work.short_desc && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">Descriere scurtă:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.short_desc}</div>
                  </div>
                )}
                
                {(work.yearWritten || work.year_written || work.creation_year) && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">An creație:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.yearWritten || work.year_written || work.creation_year}</div>
                  </div>
                )}

                {(work.publication_year || work.publicationYear) && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">An publicare:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.publication_year || work.publicationYear}</div>
                  </div>
                )}

                {(work.premiere_year || work.first_performance_year) && (
                  <div className="flex flex-col sm:flex-row sm:items-start">
                    <div className="text-gray-500 sm:w-28 sm:flex-shrink-0 font-medium">An premieră:</div>
                    <div className="text-gray-900 font-medium sm:flex-1 mt-1 sm:mt-0">{work.premiere_year || work.first_performance_year}</div>
                  </div>
                )}
                
                {work.type && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Tip lucrare:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.type}</div>
                  </div>
                )}
                
                {work.genre && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Gen:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.genre}</div>
                  </div>
                )}

                {(work.subgenre || work.sub_genre) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Subgen:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.subgenre || work.sub_genre}</div>
                  </div>
                )}
                  {work.language && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Limbă:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.language}</div>
                  </div>
                )}
                
                {(work.acts || work.actsCount || work.actscount) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Acte:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.acts || work.actsCount || work.actscount}</div>
                  </div>
                )}
                
                {work.translator && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Traducător:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.translator}</div>
                  </div>
                )}
                
                {work.edition && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Ediție:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.edition}</div>
                  </div>
                )}

                {(work.duration_minutes || work.duration) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Durată:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {work.duration_minutes || work.duration} minute
                    </div>
                  </div>
                )}

                {(work.acts_count || work.number_of_acts) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Nr. acte:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.acts_count || work.number_of_acts}</div>
                  </div>
                )}

                {(work.scenes_count || work.number_of_scenes) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Nr. scene:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.scenes_count || work.number_of_scenes}</div>
                  </div>
                )}

                {(work.characters_count || work.number_of_characters) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Nr. personaje:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.characters_count || work.number_of_characters}</div>
                  </div>
                )}              </div>
            </StandardCard>
            
            {/* Titluri și traduceri */}
            {(work.title_ro || work.title_en || work.title_original || work.original_title || work.name) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-globe text-indigo-500 mr-2"></i>
                  Titluri și traduceri
                </h3>
                <div className="space-y-2 text-sm">
                  {work.title_ro && (
                    <div>
                      <div className="text-gray-500 font-medium">Titlu românesc:</div>
                      <div className="text-gray-900 italic">{cleanText(work.title_ro)}</div>
                    </div>
                  )}
                  {work.title_en && (
                    <div>
                      <div className="text-gray-500 font-medium">Titlu englez:</div>
                      <div className="text-gray-900 italic">{cleanText(work.title_en)}</div>
                    </div>
                  )}
                  {(work.title_original || work.original_title) && (
                    <div>
                      <div className="text-gray-500 font-medium">Titlu original:</div>
                      <div className="text-gray-900 italic">{cleanText(work.title_original || work.original_title)}</div>
                    </div>
                  )}
                  {work.name && work.name !== work.name_original && work.name !== work.name_ro && (
                    <div>
                      <div className="text-gray-500 font-medium">Denumire:</div>
                      <div className="text-gray-900 italic">{cleanText(work.name)}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}
            
            {/* Publishing Details */}
            {(work.publisher || work.city || work.country || work.pages || work.isbn) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Detalii publicare
                </h3>
                  <div className="space-y-3 text-sm">
                  {work.publisher && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Editura:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.publisher}</div>
                    </div>
                  )}

                  {(work.publication_place || work.publicationPlace) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Loc publicare:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.publication_place || work.publicationPlace}</div>
                    </div>
                  )}
                  
                  {work.country && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Țară:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.country}</div>
                    </div>
                  )}
                  
                  {work.city && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Oraș:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.city}</div>
                    </div>
                  )}
                  
                  {work.pages && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Nr. pagini:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.pages}</div>
                    </div>
                  )}
                      {work.isbn && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0 font-medium">ISBN:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.isbn}</div>
                  </div>
                )}
              </div>
            </StandardCard>            )}

            {/* Manuscript and Source Information */}
            {(work.manuscript || work.source_text || work.stage_directions || work.legacy_data) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-scroll text-indigo-500 mr-2"></i>
                  Informații manuscris și sursă
                </h3>
                <div className="space-y-3 text-sm">
                  {work.manuscript && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Manuscris:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.manuscript}</div>
                    </div>
                  )}

                  {work.source_text && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Text sursă:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.source_text}</div>
                    </div>
                  )}

                  {work.stage_directions && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Indicații scenice:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.stage_directions}</div>
                    </div>
                  )}

                  {work.legacy_data && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Date legacy:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.legacy_data}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Translation and Location Information */}
            {(work.translation_status || work.premiere_location || work.premiere_institution || work.revival_history) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-globe text-indigo-500 mr-2"></i>
                  Informații traducere și locație
                </h3>
                <div className="space-y-3 text-sm">
                  {work.translation_status && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Status traducere:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.translation_status}</div>
                    </div>
                  )}

                  {work.premiere_location && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Loc premieră:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.premiere_location}</div>
                    </div>
                  )}

                  {work.premiere_institution && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Instituție premieră:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.premiere_institution}</div>
                    </div>
                  )}

                  {work.revival_history && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0 font-medium">Istoric reluări:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.revival_history}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* External References */}
            {(work.wikipedia_url || work.imdb_url || work.goodreads_url || work.official_website || work.digital_library_url || work.library_url || work.academia_url || work.jstor_url || work.youtube_url || work.podcast_url || work.amazon_url || work.cinemagia_url) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Referințe externe
                </h3>
                
                <div className="space-y-2">
                  {work.wikipedia_url && (
                    <a 
                      href={normalizeUrl(work.wikipedia_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-wikipedia-w text-lg w-6 text-gray-700"></i>
                      <span className="text-sm text-indigo-600 ml-2">Wikipedia</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {work.imdb_url && (
                    <a 
                      href={normalizeUrl(work.imdb_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-imdb text-lg w-6 text-yellow-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">IMDb</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.goodreads_url && (
                    <a 
                      href={normalizeUrl(work.goodreads_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-book text-lg w-6 text-green-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Goodreads</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.official_website && (
                    <a 
                      href={normalizeUrl(work.official_website)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-globe text-lg w-6 text-blue-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Site oficial</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.digital_library_url && (
                    <a 
                      href={normalizeUrl(work.digital_library_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-book-open text-lg w-6 text-purple-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Bibliotecă Digitală</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.library_url && (
                    <a 
                      href={normalizeUrl(work.library_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-university text-lg w-6 text-green-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">Biblioteca Universitară</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.academia_url && (
                    <a 
                      href={normalizeUrl(work.academia_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-graduation-cap text-lg w-6 text-purple-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">Academia.edu</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.jstor_url && (
                    <a 
                      href={normalizeUrl(work.jstor_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-journal-whills text-lg w-6 text-orange-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">JSTOR</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.youtube_url && (
                    <a 
                      href={normalizeUrl(work.youtube_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-lg w-6 text-red-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.podcast_url && (
                    <a 
                      href={normalizeUrl(work.podcast_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-podcast text-lg w-6 text-purple-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Podcast</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.amazon_url && (
                    <a 
                      href={normalizeUrl(work.amazon_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-amazon text-lg w-6 text-orange-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Amazon</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {work.cinemagia_url && (
                    <a 
                      href={normalizeUrl(work.cinemagia_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-film text-lg w-6 text-red-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Cinemagia</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Dynamic fields */}
            {dynamicFields && dynamicFields.length > 0 && (
              <StandardCard>
                <DynamicFieldsDisplay
                  title="Informații suplimentare"
                  fields={dynamicFields}
                  data={work}
                />
              </StandardCard>
            )}
          </div>
          
          {/* Right Column - Detailed Information */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">            {/* Synopsis - cu traduceri */}
            {(work.synopsis || work.synopsis_ro || work.synopsis_en) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                  Sinopsis
                </h3>
                
                {/* Română */}
                {(work.synopsis_ro || work.synopsis) && (
                  <div className="mb-4">
                    {work.synopsis_ro && work.synopsis_en && (
                      <h4 className="text-xs font-semibold text-gray-600 mb-2">
                        <i className="fas fa-flag mr-1"></i> Română
                      </h4>
                    )}
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(work.synopsis_ro || work.synopsis)}
                    </div>
                  </div>
                )}
                
                {/* Engleză */}
                {work.synopsis_en && work.synopsis_en !== work.synopsis && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="text-xs font-semibold text-gray-600 mb-2">
                      <i className="fas fa-flag mr-1"></i> English
                    </h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(work.synopsis_en)}
                    </div>
                  </div>
                )}
              </StandardCard>
            )}

            {/* Plot Summary */}
            {work.plot_summary && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-list-ol text-indigo-500 mr-2"></i>
                  Rezumat intrigă
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.plot_summary)}
                </div>
              </StandardCard>
            )}

            {/* Characters */}
            {work.characters && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Personaje
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.characters)}
                </div>
              </StandardCard>
            )}

            {/* Themes */}
            {work.themes && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-lightbulb text-indigo-500 mr-2"></i>
                  Teme principale
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.themes)}
                </div>
              </StandardCard>
            )}

            {/* Historical Context */}
            {work.historical_context && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Context istoric
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.historical_context)}
                </div>
              </StandardCard>
            )}

            {/* Literary Analysis */}
            {work.literary_analysis && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-search text-indigo-500 mr-2"></i>
                  Analiză literară
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.literary_analysis)}
                </div>
              </StandardCard>
            )}

            {/* Cultural Impact */}
            {work.cultural_impact && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-globe-americas text-indigo-500 mr-2"></i>
                  Impact cultural
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.cultural_impact)}
                </div>
              </StandardCard>
            )}

            {/* Adaptations */}
            {work.adaptations && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-film text-indigo-500 mr-2"></i>
                  Adaptări
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.adaptations)}
                </div>
              </StandardCard>
            )}

            {/* Awards */}
            {work.awards && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.awards)}
                </div>
              </StandardCard>
            )}

            {/* Reception Impact */}
            {work.reception_impact && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-chart-line text-indigo-500 mr-2"></i>
                  Impact și recepție
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.reception_impact)}
                </div>
              </StandardCard>
            )}

            {/* Notable Quotes */}
            {work.notable_quotes && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-quote-left text-indigo-500 mr-2"></i>
                  Citate notabile
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.notable_quotes)}
                </div>
              </StandardCard>
            )}

            {/* Other URLs Text */}
            {work.other_urls_text && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Alte resurse online
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.other_urls_text)}
                </div>
              </StandardCard>
            )}

            {/* Reviews */}
            {work.reviews && (
              <StandardCard>                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-comment-dots text-indigo-500 mr-2"></i>
                  Recenzii
                </h3><div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.reviews)}
                </div>
              </StandardCard>
            )}

            {/* Critical Reception */}
            {work.critical_reception && (              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-comments text-indigo-500 mr-2"></i>
                  Recepție critică
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.critical_reception)}
                </div>
              </StandardCard>
            )}

            {/* Bibliography */}
            {work.bibliography && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-list text-indigo-500 mr-2"></i>
                  Bibliografie
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.bibliography)}
                </div>
              </StandardCard>
            )}

            {/* Translation History */}
            {work.translation_history && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Istoric traduceri
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.translation_history)}
                </div>
              </StandardCard>
            )}

            {/* Performance History */}
            {work.performance_history && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Istoric reprezentații
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.performance_history)}
                </div>
              </StandardCard>
            )}
              {/* Description - cu traduceri */}
            {(work.description || work.description_ro || work.description_en) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                
                {/* Română */}
                {(work.description_ro || work.description) && (
                  <div className="mb-4">
                    {work.description_ro && work.description_en && (
                      <h4 className="text-xs font-semibold text-gray-600 mb-2">
                        <i className="fas fa-flag mr-1"></i> Română
                      </h4>
                    )}
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(work.description_ro || work.description)}
                    </div>
                  </div>
                )}
                
                {/* Engleză */}
                {work.description_en && work.description_en !== work.description && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="text-xs font-semibold text-gray-600 mb-2">
                      <i className="fas fa-flag mr-1"></i> English
                    </h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(work.description_en)}
                    </div>
                  </div>
                )}
              </StandardCard>
            )}
            
            {/* Notes - cu traduceri */}
            {(work.notes || work.notes_ro || work.notes_en) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-sticky-note text-indigo-500 mr-2"></i>
                  Note
                </h3>
                
                {/* Română */}
                {(work.notes_ro || work.notes) && (
                  <div className="mb-4">
                    {work.notes_ro && work.notes_en && (
                      <h4 className="text-xs font-semibold text-gray-600 mb-2">
                        <i className="fas fa-flag mr-1"></i> Română
                      </h4>
                    )}
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(work.notes_ro || work.notes)}
                    </div>
                  </div>
                )}
                
                {/* Engleză */}
                {work.notes_en && work.notes_en !== work.notes && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="text-xs font-semibold text-gray-600 mb-2">
                      <i className="fas fa-flag mr-1"></i> English
                    </h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(work.notes_en)}
                    </div>
                  </div>
                )}
              </StandardCard>
            )}{/* English Short Description */}
            {work.short_desc_en && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Descriere scurtă în engleză
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(work.short_desc_en)}
                </div>
              </StandardCard>            )}

            {/* Administrative Information - Only for admins */}
            {canManageContent() && (work.internal_notes || work.admin_notes || work.editorial_notes) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-shield-alt text-indigo-500 mr-2"></i>
                  Informații administrative
                </h3>
                
                {work.internal_notes && (
                  <div className="mb-4">
                    <h4 className="text-xs font-medium text-gray-600 mb-2">Note interne:</h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line bg-gray-50 p-3 rounded">
                      {cleanText(work.internal_notes)}
                    </div>
                  </div>
                )}

                {work.admin_notes && (
                  <div className="mb-4">
                    <h4 className="text-xs font-medium text-gray-600 mb-2">Note administrative:</h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line bg-gray-50 p-3 rounded">
                      {cleanText(work.admin_notes)}
                    </div>
                  </div>
                )}

                {work.editorial_notes && (
                  <div className="mb-4">
                    <h4 className="text-xs font-medium text-gray-600 mb-2">Note editoriale:</h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line bg-gray-50 p-3 rounded">
                      {cleanText(work.editorial_notes)}
                    </div>
                  </div>
                )}
              </StandardCard>
            )}

            {/* Related Persons */}
            {relatedPersons.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Persoane asociate ({relatedPersons.length})
                </h3>                <div className="grid grid-cols-1 gap-3">
                  {(showAllPersons ? relatedPersons : relatedPersons.slice(0, 5)).map((person, index) => (
                    <Link
                      key={person.id || index}
                      to={`/persoane/${person.id}`}
                      className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-user text-indigo-600 text-sm"></i>
                      </div>
                      <div className="ml-3 flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {person.first_name && person.last_name
                            ? `${person.first_name} ${person.last_name}`
                            : person.name || person.full_name || 'Persoană necunoscută'}
                        </p>
                        {person.role && (
                          <p className="text-xs text-gray-500 truncate">{person.role}</p>
                        )}
                      </div>
                      <i className="fas fa-chevron-right text-gray-400 text-xs"></i>
                    </Link>                  ))}
                  {relatedPersons.length > 5 && (
                    <div className="pt-2">
                      {!showAllPersons ? (
                        <button
                          onClick={() => setShowAllPersons(true)}
                          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          Vezi toate cele {relatedPersons.length} persoane
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowAllPersons(false)}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Afișează mai puțin
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Related Productions */}
            {relatedProductions.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Spectacole asociate ({relatedProductions.length})
                </h3>                <div className="grid grid-cols-1 gap-3">
                  {(showAllProductions ? relatedProductions : relatedProductions.slice(0, 5)).map((production, index) => (
                    <Link
                      key={production.id || index}
                      to={`/spectacole/${production.id}`}
                      className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-theater-masks text-indigo-600 text-sm"></i>
                      </div>
                      <div className="ml-3 flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {production.title || production.name || 'Spectacol necunoscut'}
                        </p>
                        {production.year && (
                          <p className="text-xs text-gray-500">{production.year}</p>
                        )}
                        {production.institution && (
                          <p className="text-xs text-gray-500 truncate">{production.institution}</p>
                        )}
                      </div>
                      <i className="fas fa-chevron-right text-gray-400 text-xs"></i>
                    </Link>                  ))}
                  {relatedProductions.length > 5 && (
                    <div className="pt-2">
                      {!showAllProductions ? (
                        <button
                          onClick={() => setShowAllProductions(true)}
                          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          Vezi toate cele {relatedProductions.length} spectacole
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowAllProductions(false)}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Afișează mai puțin                        </button>
                      )}
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Gallery */}
            {gallery && gallery.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-images text-indigo-500 mr-2"></i>
                  Galerie imagini ({gallery.length})
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {gallery.map((image, index) => (
                    <div
                      key={image.id || image.url || index}
                      className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                      onClick={() => setSelectedImage(image)}
                    >
                      <img
                        src={image.url}
                        alt={image.title || `Gallery image ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = externalImageService.getFallbackImage('work');
                        }}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                        <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                      </div>
                      {image.title && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <p className="truncate">{image.title}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </StandardCard>
            )}

            {/* Performance History */}
            <PerformanceHistory entityType="work" entityId={work.id} />

            {/* Actions */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                <i className="fas fa-tools text-indigo-500 mr-2"></i>
                Acțiuni
              </h3>
              <div className="space-y-2">
                <Link
                  to="/lucrari"
                  className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <i className="fas fa-arrow-left mr-2"></i>
                  Înapoi la lucrări
                </Link>
              </div>            </StandardCard>            {/* Share */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                Distribuie
              </h3>
              <SocialShareButtons 
                type="work"
                id={work.id}
                title={cleanText(work.name_original || work.name_ro || work.title)}
                description={cleanText(work.synopsis || work.plot_summary || work.characters || '')}
              />
            </StandardCard>
          </div>
        </div>
      </div>

      {/* Image Gallery Modal (moved inside component) */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="relative max-w-5xl max-h-full">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center hover:bg-opacity-75 transition-colors z-10"
            >
              <i className="fas fa-times"></i>
            </button>
            <img
              src={selectedImage.url}
              alt={selectedImage.title || 'Gallery image'}
              className="max-w-full max-h-full object-contain rounded-lg"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = externalImageService.getFallbackImage('work');
              }}
            />
            {(selectedImage.title || selectedImage.description) && (
              <div className="absolute bottom-4 left-4 right-4 bg-black bg-opacity-75 text-white p-4 rounded-lg">
                {selectedImage.title && (
                  <h4 className="font-medium text-lg mb-1">{selectedImage.title}</h4>
                )}
                {selectedImage.description && (
                  <p className="text-sm opacity-90">{selectedImage.description}</p>
                )}
              </div>
            )}          </div>
        </div>
      )}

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
                      Editează lucrarea
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      Modifică informațiile despre {cleanText(work?.name_original || work?.name_ro || work?.title || 'lucrarea')}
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
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center">
                    <i className="fas fa-info-circle text-yellow-600 mr-2"></i>
                    <p className="text-yellow-800 text-sm">
                      Pentru editarea lucrărilor, te rugăm să folosești pagina de administrare.
                    </p>
                  </div>
                  <div className="mt-3">
                    <StandardButton
                      onClick={() => {
                        setShowEditForm(false);
                        navigate(`/lucrari/${id}/edit`);
                      }}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white"
                    >
                      <i className="fas fa-external-link-alt mr-2"></i>
                      Deschide pagina de editare
                    </StandardButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </StandardPageLayout>
  );
};

export default WorkDetailPage;