import React, { useState, useEffect } from 'react';
import apiClient from '../../services/apiClient';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import externalImageService from '../../services/externalImageService';
import { useNavigate } from 'react-router-dom';
import SocialShareButtons from '../common/SocialShareButtons';
import { cleanText, cleanDescription } from '../../utils/htmlUtils';
import EditableTextSection from '../common/EditableTextSection';
import EditableDropdownSection from '../common/EditableDropdownSection';
import EditableDateSection from '../common/EditableDateSection';

const ProfileModal = ({ production, open, onClose }) => {
  const navigate = useNavigate();
  
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);  const [selectedImage, setSelectedImage] = useState(null);const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);
  
  // State for rich text content updates
  const [currentData, setCurrentData] = useState(production || {});
  
  // Expansion states for showing all items
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllWorks, setShowAllWorks] = useState(false);
  const [showAllInstitutions, setShowAllInstitutions] = useState(false);
  
  // Dynamic fields for production entity
  const { fields: dynamicFields } = useDynamicFields('production');

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setCurrentData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };

  // Update currentData when production changes
  useEffect(() => {
    if (production) {
      setCurrentData(production);
    }
  }, [production]);
        // Încărcarea informațiilor suplimentare când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (production && open) {
        setLoading(true);
        try {          // Load gallery images for this production
          if (production.id) {
            try {
              const galleryResponse = await apiClient.get(`/images/gallery/production/${production.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
                console.log('✅ ProductionProfileModal: Gallery loaded:', galleryResponse.data.images?.length || 0, 'images');
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for production in modal:', galleryError);
              // Gallery loading failure should not break the modal
            }// Load related persons
            try {
              const personsResponse = await apiClient.get(`/productions/${production.id}/persons`);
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
              console.log('✅ ProductionProfileModal: Related persons loaded, duplicates removed:', persons.length, '->', uniquePersons.length);
            } catch (personsError) {
              console.warn('Could not load persons for production in modal:', personsError);
              setRelatedPersons([]);
            }

            // Load related works
            try {
              const worksResponse = await apiClient.get(`/productions/${production.id}/works`);
              const payload = worksResponse?.data;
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
              console.log('✅ ProductionProfileModal: Related works loaded, duplicates removed:', works.length, '->', uniqueWorks.length);
            } catch (worksError) {
              console.warn('Could not load works for production in modal:', worksError);
              setRelatedWorks([]);
            }

            // Load related institutions
            try {
              const institutionsResponse = await apiClient.get(`/productions/${production.id}/institutions`);
              const payload = institutionsResponse?.data;
              let institutions = [];
              if (payload?.success && Array.isArray(payload.institutions)) {
                institutions = payload.institutions;
              } else if (Array.isArray(payload)) {
                institutions = payload;
              } else if (Array.isArray(payload?.data)) {
                institutions = payload.data;
              }
              
              // Remove duplicates based on institution ID
              const uniqueInstitutions = institutions.filter((institution, index, array) => 
                array.findIndex(i => i.id === institution.id) === index
              );
              
              setRelatedInstitutions(uniqueInstitutions);
              console.log('✅ ProductionProfileModal: Related institutions loaded, duplicates removed:', institutions.length, '->', uniqueInstitutions.length);
            } catch (institutionsError) {
              console.warn('Could not load institutions for production in modal:', institutionsError);
              setRelatedInstitutions([]);
            }
          }
          setLoading(false);
        } catch (error) {
          console.error('Eroare la încărcarea datelor asociate:', error);
          setLoading(false);
        }
      }
    };
    
    fetchRelatedData();
  }, [production, open]);
    // Verificați dacă există o producție
  if (!production) return null;

  // DEBUG: Log production data to console
  console.log('🎭 ProfileModal - Production data:', production);
  console.log('🎭 ProfileModal - Production ID:', production?.id);
  console.log('🎭 ProfileModal - Production keys:', Object.keys(production || {}));  // Extrage valorile din producție, luând în considerare ambele formate posibile
  const title = production.title || '';
  const subtitle = production.subtitle || '';
  
  // Use gallery image as primary if no image in production
  const productionImage = production.image || production.image_url || production.imageUrl || '';
  const imageUrl = productionImage || (gallery && gallery.length > 0 ? gallery[0].url : '');
  
  const authors = production.authors || '';
  const director = production.director || '';
  const premiereDate = production.premiere_date || production.premiereDate || '';
  const synopsis = production.synopsis || '';
  const description = production.description || '';
  const venueName = production.venue_name || production.venueName || '';
  const venueCity = production.venue_city || production.venueCity || '';
  const venueCountry = production.venue_country || production.venueCountry || '';
  const hallName = production.hall_name || production.hallName || '';
  
  // AI enhanced fields
  const programNotes = production.program_notes || '';
  const historicalContext = production.historical_context || '';
  const criticalAnalysis = production.critical_analysis || '';
  const receptionImpact = production.reception_impact || '';
  const awards = production.awards || '';
  
  // URLs
  const websiteUrl = production.website_url || '';
  const wikipediaUrl = production.wikipedia_url || '';
  const facebookUrl = production.facebook_url || '';
  const instagramUrl = production.instagram_url || '';
  const youtubeUrl = production.youtube_url || '';
  const ticketUrl = production.ticket_url || '';

  // Funcții pentru formatare - Enhanced URL formatting
  const formatExternalUrl = (url, baseUrl, path = '') => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    
    // Special handling for Wikipedia URLs
    if (baseUrl.includes('wikipedia.org')) {
      let pageName = url;
      
      // Remove any Wikipedia base URL if partially provided
      if (pageName.includes('wikipedia.org/wiki/')) {
        pageName = pageName.split('wikipedia.org/wiki/')[1];
      }
      
      // Clean and format the page name
      pageName = pageName
        .replace(/\s+/g, '_')           // Replace spaces with underscores
        .replace(/[^\w\u0080-\uFFFF_.-]/g, '') // Remove invalid characters, keep Unicode
        .replace(/_+/g, '_');           // Remove duplicate underscores
      
      return `${baseUrl}${pageName}`;
    }
    
    // For other URLs (IMDb, Cinemagia, etc.)
    if (baseUrl) {
      return `${baseUrl}${path}${url}`;
    }
    // Generic case: ensure protocol
    return `https://${url}`;
  };
  
  const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {    return dateString;
    }
  };

  // Format URLs
  const formattedWebsiteUrl = formatExternalUrl(websiteUrl, '', '');
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedFacebookUrl = formatExternalUrl(facebookUrl, 'https://www.facebook.com/', '');
  const formattedInstagramUrl = formatExternalUrl(instagramUrl, 'https://www.instagram.com/', '');
  const formattedYoutubeUrl = formatExternalUrl(youtubeUrl, 'https://www.youtube.com/', '');
  const formattedTicketUrl = formatExternalUrl(ticketUrl, '', '');

  // Dropdown options matching ProductionForm
  const productionTypeOptions = [
    { value: 'teatru', label: 'Teatru' },
    { value: 'opera', label: 'Operă' },
    { value: 'balet', label: 'Balet' },
    { value: 'opereta', label: 'Operetă' },
    { value: 'musical', label: 'Musical' },
    { value: 'dans', label: 'Dans' },
    { value: 'concert', label: 'Concert' },
    { value: 'spectacol_coupe', label: 'Spectacol coupé' },
    { value: 'film', label: 'Film' },
    { value: 'altele', label: 'Altele' }
  ];
  
  const genreOptions = [
    { value: 'drama', label: 'Dramă' },
    { value: 'comedie', label: 'Comedie' },
    { value: 'tragedie', label: 'Tragedie' },
    { value: 'musical', label: 'Musical' },
    { value: 'opereta', label: 'Operetă' },
    { value: 'balet', label: 'Balet' },
    { value: 'opera', label: 'Operă' },
    { value: 'dans', label: 'Dans' },
    { value: 'concert', label: 'Concert' },
    { value: 'altele', label: 'Altele' }
  ];
  
  const languageOptions = [
    { value: 'romana', label: 'Română' },
    { value: 'engleza', label: 'Engleză' },
    { value: 'franceza', label: 'Franceză' },
    { value: 'germana', label: 'Germană' },
    { value: 'italiana', label: 'Italiană' },
    { value: 'spaniola', label: 'Spaniolă' },
    { value: 'rusa', label: 'Rusă' },
    { value: 'maghiara', label: 'Maghiară' }
  ];
  
  const ageRestrictionOptions = [
    { value: '', label: 'Fără restricții' },
    { value: 'AP', label: 'Aproape pentru toți (AP)' },
    { value: '12+', label: '12+' },
    { value: '15+', label: '15+' },
    { value: '18+', label: '18+' }
  ];

  return (
    <Modal open={open} onClose={onClose} maxWidth="w-[90%] max-w-7xl">
      <div className="space-y-4">        {/* Header cu imaginea și numele */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Imagine de profil */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
              <img
                src={imageUrl}
                alt={title}
                className="w-full h-full object-cover"
                onError={(e) => { e.target.src = externalImageService.getFallbackImage('production'); }}
              />
            </div>
          </div>
          
          {/* Nume și calificare */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            {subtitle && (
              <p className="text-indigo-600 font-medium mt-1">{subtitle}</p>
            )}
            {director && (
              <p className="text-gray-500 text-sm mt-1">regia {director}</p>
            )}
          </div>
        </div>

        {/* Action Button - moved below header */}
        {production?.id && (
          <div className="flex justify-center sm:justify-end pb-2">
            <button
              onClick={() => navigate(`/spectacole/${production.id}`)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
              title="Vezi pagina completă"
            >
              <i className="fas fa-eye mr-2"></i>
              Vizualizează pagina
            </button>
          </div>
        )}

        {/* Conținutul profilului - Grid cu două coloane */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Coloana stângă - Date de bază */}
          <div className="md:col-span-1 space-y-4">
              {/* Date de spectacol */}
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Date de spectacol
                </h3>
                  <div className="space-y-2 text-sm">
                  <EditableTextSection
                    title="Titlu în engleză"
                    icon="fas fa-language"
                    content={currentData.title_en}
                    type="production"
                    entityId={currentData.id}
                    fieldName="title_en"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat titlul în engleză."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Titlu original"
                    icon="fas fa-globe-americas"
                    content={currentData.original_title}
                    type="production"
                    entityId={currentData.id}
                    fieldName="original_title"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat titlul original."
                    compact={true}
                  />

                  <EditableDropdownSection
                    title="Tip producție"
                    icon="fas fa-theater-masks"
                    content={currentData.production_type}
                    options={productionTypeOptions}
                    placeholder="Selectează tipul de producție..."
                    type="production"
                    entityId={currentData.id}
                    fieldName="production_type"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableDropdownSection
                    title="Gen"
                    icon="fas fa-bookmark"
                    content={currentData.genre}
                    options={genreOptions}
                    placeholder="Selectează genul..."
                    type="production"
                    entityId={currentData.id}
                    fieldName="genre"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableDropdownSection
                    title="Limbă"
                    icon="fas fa-globe"
                    content={currentData.language}
                    options={languageOptions}
                    placeholder="Selectează limba..."
                    type="production"
                    entityId={currentData.id}
                    fieldName="language"
                    onContentUpdate={handleContentUpdate}
                  />                  <EditableDateSection
                    title="Data premierei"
                    icon="fas fa-calendar-alt"
                    content={currentData.premiere_date}
                    type="production"
                    entityId={currentData.id}
                    fieldName="premiere_date"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată data premierei."
                    compact={true}
                  />

                  <EditableDateSection
                    title="Data închiderii"
                    icon="fas fa-calendar-times"
                    content={currentData.closing_date}
                    type="production"
                    entityId={currentData.id}
                    fieldName="closing_date"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată data închiderii."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Oraș"
                    icon="fas fa-city"
                    content={currentData.city}
                    type="production"
                    entityId={currentData.id}
                    fieldName="city"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat orașul."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Țară"
                    icon="fas fa-flag"
                    content={currentData.country}
                    type="production"
                    entityId={currentData.id}
                    fieldName="country"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată țara."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Teatru/Locație"
                    icon="fas fa-building"
                    content={currentData.venue}
                    type="production"
                    entityId={currentData.id}
                    fieldName="venue"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată locația."
                    compact={true}
                  />

                  <EditableTextSection                    title="Teatru premieră"
                    icon="fas fa-theater-masks"
                    content={currentData.premiere_venue}
                    type="production"
                    entityId={currentData.id}
                    fieldName="premiere_venue"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat teatrul premierei."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Sala premieră"
                    icon="fas fa-door-open"
                    content={currentData.premiere_hall}
                    type="production"
                    entityId={currentData.id}
                    fieldName="premiere_hall"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată sala premierei."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Durată (minute)"
                    icon="fas fa-clock"
                    content={currentData.duration_minutes}
                    type="production"
                    entityId={currentData.id}
                    fieldName="duration_minutes"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată durata."
                    compact={true}
                  />

                  <EditableDropdownSection
                    title="Restricție vârstă"
                    icon="fas fa-user-shield"
                    content={currentData.age_restriction}
                    options={ageRestrictionOptions}
                    placeholder="Selectează restricția de vârstă..."
                    type="production"
                    entityId={currentData.id}
                    fieldName="age_restriction"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableTextSection
                    title="Sezon"
                    icon="fas fa-calendar-week"
                    content={currentData.season}
                    type="production"
                    entityId={currentData.id}
                    fieldName="season"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat sezonul."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Număr reprezentații din sezon"
                    icon="fas fa-hashtag"
                    content={currentData.performances_count}
                    type="production"
                    entityId={currentData.id}
                    fieldName="performances_count"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat numărul de reprezentații."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Total reprezentații"
                    icon="fas fa-calculator"
                    content={currentData.total_performances}
                    type="production"
                    entityId={currentData.id}
                    fieldName="total_performances"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat totalul reprezentațiilor."
                    compact={true}
                  />

                  {authors && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Autori:</div>
                      <div className="text-gray-900 font-medium break-words text-xs">{authors}</div>
                    </div>
                  )}</div>
              </div>

              {/* Detalii premieră */}
              {(premiereDate || production.premiere_year || production.year || production.salaPremierei || production.premiere_venue || production.season || production.performances_count || production.total_performances) && (
                <div className="bg-gray-50 rounded-lg p-3">                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                    <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                    Detalii premieră
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    {premiereDate && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Data premierei:</div>
                        <div className="text-gray-900 font-medium text-xs">{formatDate(premiereDate)}</div>
                      </div>
                    )}

                    {(production.premiere_year || production.year) && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">An premieră:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.premiere_year || production.year}</div>
                      </div>
                    )}

                    {(production.salaPremierei || production.premiere_venue) && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Sala premierei:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.salaPremierei || production.premiere_venue}</div>
                      </div>
                    )}

                    {production.season && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Stagiune:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.season}</div>
                      </div>
                    )}

                    {(production.performances_count || production.total_performances) && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Nr. reprezentații:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.performances_count || production.total_performances}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Locul spectacolului */}
              {(venueName || venueCity || venueCountry || hallName) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                    <i className="fas fa-map-marker-alt text-indigo-500 mr-2"></i>
                    Locul spectacolului
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    {venueName && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Teatru/Locație:</div>
                        <div className="text-gray-900 font-medium break-words text-xs">{venueName}</div>
                      </div>
                    )}
                    
                    {hallName && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Sala:</div>
                        <div className="text-gray-900 font-medium break-words text-xs">{hallName}</div>
                      </div>
                    )}
                    
                    {venueCity && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Oraș:</div>
                        <div className="text-gray-900 font-medium text-xs">{venueCity}</div>
                      </div>
                    )}
                    
                    {venueCountry && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Țară:</div>
                        <div className="text-gray-900 font-medium text-xs">{venueCountry}</div>
                      </div>
                    )}
                  </div>
                </div>              )}

              {/* Echipa artistică */}
              {(director || production.author || production.composer || production.choreographer || production.conductor || production.scenographer || production.costume_designer || production.lighting_designer || production.sound_designer) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                    <i className="fas fa-users-cog text-indigo-500 mr-2"></i>
                    Echipa artistică
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    {director && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Regizor:</div>
                        <div className="text-gray-900 font-medium text-xs">{director}</div>
                      </div>
                    )}

                    {production.author && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Autor:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.author}</div>
                      </div>
                    )}

                    {production.composer && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Compozitor:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.composer}</div>
                      </div>
                    )}

                    {production.choreographer && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Coregraf:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.choreographer}</div>
                      </div>
                    )}

                    {production.conductor && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Dirijor:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.conductor}</div>
                      </div>
                    )}

                    {production.scenographer && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Scenograf:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.scenographer}</div>
                      </div>
                    )}

                    {production.costume_designer && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Designer costume:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.costume_designer}</div>
                      </div>
                    )}

                    {production.lighting_designer && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Designer lumini:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.lighting_designer}</div>
                      </div>
                    )}

                    {production.sound_designer && (
                      <div className="flex flex-col">
                        <div className="text-gray-500 text-xs">Designer sunet:</div>
                        <div className="text-gray-900 font-medium text-xs">{production.sound_designer}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Referințe externe */}
              {(formattedWebsiteUrl || formattedWikipediaUrl || formattedFacebookUrl || formattedInstagramUrl || formattedYoutubeUrl || formattedTicketUrl) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                    <i className="fas fa-link text-indigo-500 mr-2"></i>
                    Referințe externe
                  </h3>
                  
                  <div className="space-y-2">
                    {formattedWebsiteUrl && (
                      <a 
                        href={formattedWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fas fa-globe text-lg w-6 text-blue-500"></i>
                        <span className="text-xs text-indigo-600 ml-2">Site oficial</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                    
                    {formattedWikipediaUrl && (
                      <a 
                        href={formattedWikipediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fab fa-wikipedia-w text-lg w-6 text-gray-700"></i>
                        <span className="text-xs text-indigo-600 ml-2">Wikipedia</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                    
                    {formattedFacebookUrl && (
                      <a 
                        href={formattedFacebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fab fa-facebook text-lg w-6 text-blue-600"></i>
                        <span className="text-xs text-indigo-600 ml-2">Facebook</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                    
                    {formattedInstagramUrl && (
                      <a 
                        href={formattedInstagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fab fa-instagram text-lg w-6 text-pink-500"></i>
                        <span className="text-xs text-indigo-600 ml-2">Instagram</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                    
                    {formattedYoutubeUrl && (
                      <a 
                        href={formattedYoutubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fab fa-youtube text-lg w-6 text-red-500"></i>
                        <span className="text-xs text-indigo-600 ml-2">YouTube</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                    
                    {formattedTicketUrl && (
                      <a 
                        href={formattedTicketUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fas fa-ticket-alt text-lg w-6 text-green-500"></i>
                        <span className="text-xs text-indigo-600 ml-2">Bilete</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

          {/* Coloana dreaptă - Informații detaliate */}          <div className="md:col-span-2 space-y-4">
            {/* Sinopsis */}
            {cleanDescription(synopsis) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Sinopsis
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {cleanDescription(synopsis)}
                </div>
              </div>
            )}            
            {/* Note de program */}
            {cleanDescription(programNotes) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-sticky-note text-indigo-500 mr-2"></i>
                  Note de program
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {cleanDescription(programNotes)}
                </div>
              </div>
            )}            {/* Context istoric */}
            {cleanDescription(historicalContext) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Context istoric
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {cleanDescription(historicalContext)}
                </div>
              </div>
            )}            {/* Analiză critică */}
            {cleanDescription(criticalAnalysis) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-search text-indigo-500 mr-2"></i>
                  Analiză critică
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {cleanDescription(criticalAnalysis)}
                </div>
              </div>
            )}            {/* Recepție și impact */}
            {cleanDescription(receptionImpact) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Recepție și impact
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {cleanDescription(receptionImpact)}
                </div>
              </div>
            )}            {/* Premii și distincții */}
            {cleanDescription(awards) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {cleanDescription(awards)}
                </div>
              </div>
            )}{/* Descriere */}
            <EditableTextSection
              title="Descriere"
              icon="fas fa-align-left"
              content={currentData.description}
              type="production"
              entityId={currentData.id}
              fieldName="description"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o descriere pentru această producție."
            />

            {/* Synopsis */}
            <EditableTextSection
              title="Sinopsis"
              icon="fas fa-file-alt"
              content={currentData.synopsis}
              type="production"
              entityId={currentData.id}
              fieldName="synopsis"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat sinopsisul pentru această producție."
            />            {/* English Synopsis */}
            <EditableTextSection
              title="Sinopsis în engleză"
              icon="fas fa-language"
              content={currentData.synopsis_en}
              type="production"
              entityId={currentData.id}
              fieldName="synopsis_en"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat sinopsisul în engleză pentru această producție."
            />

            {/* Program Notes */}
            <EditableTextSection
              title="Note de program"
              icon="fas fa-file-text"
              content={currentData.program_notes}
              type="production"
              entityId={currentData.id}
              fieldName="program_notes"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate note de program pentru această producție."
            />            {/* Production Notes */}
            <EditableTextSection
              title="Note de producție"
              icon="fas fa-clipboard"
              content={currentData.production_notes}
              type="production"
              entityId={currentData.id}
              fieldName="production_notes"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate note de producție pentru această producție."
            />

            {/* Artistic Concept */}
            <EditableTextSection
              title="Concept artistic"
              icon="fas fa-lightbulb"
              content={currentData.artistic_concept}
              type="production"
              entityId={currentData.id}
              fieldName="artistic_concept"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat conceptul artistic pentru această producție."
            />            {/* Awards */}
            <EditableTextSection
              title="Premii și distincții"
              icon="fas fa-award"
              content={currentData.awards}
              type="production"
              entityId={currentData.id}
              fieldName="awards"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate premii și distincții pentru această producție."
            />

            {/* Internal Notes */}
            <EditableTextSection
              title="Note interne"
              icon="fas fa-sticky-note"
              content={currentData.internal_notes}
              type="production"
              entityId={currentData.id}
              fieldName="internal_notes"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate note interne pentru această producție."
            />

            {/* Bibliography */}
            <EditableTextSection
              title="Bibliografie"
              icon="fas fa-book"
              content={currentData.bibliography}
              type="production"
              entityId={currentData.id}
              fieldName="bibliography"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată bibliografia pentru această producție."
            />

            {/* Audience Reception */}
            <EditableTextSection
              title="Recepția publicului"
              icon="fas fa-heart"
              content={currentData.audience_reception}
              type="production"
              entityId={currentData.id}
              fieldName="audience_reception"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate informații despre recepția publicului pentru această producție."
            />

            {/* Technical Requirements */}
            <EditableTextSection
              title="Cerințe tehnice"
              icon="fas fa-cogs"
              content={currentData.technical_requirements}
              type="production"
              entityId={currentData.id}
              fieldName="technical_requirements"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate cerințe tehnice pentru această producție."
            />

            {/* Tour History */}
            <EditableTextSection
              title="Istoric turnee"
              icon="fas fa-route"
              content={currentData.tour_history}
              type="production"
              entityId={currentData.id}
              fieldName="tour_history"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat istoricul turneelor pentru această producție."
            />

            {/* Critical Reception */}
            <EditableTextSection              title="Recepția critică"
              icon="fas fa-comments"
              content={currentData.critical_reception}
              type="production"
              entityId={currentData.id}
              fieldName="critical_reception"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate recenzii critice pentru această producție."
            />

            {/* Press Coverage */}
            <EditableTextSection
              title="Acoperire media"
              icon="fas fa-newspaper"
              content={currentData.press_coverage}
              type="production"
              entityId={currentData.id}
              fieldName="press_coverage"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate articole în presă pentru această producție."
            />

            {/* Historical Context */}
            <EditableTextSection
              title="Context istoric"
              icon="fas fa-history"
              content={currentData.historical_context}
              type="production"
              entityId={currentData.id}
              fieldName="historical_context"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat contextul istoric pentru această producție."
            />

            {/* Critical Analysis */}
            <EditableTextSection
              title="Analiză critică"
              icon="fas fa-search"
              content={currentData.critical_analysis}
              type="production"
              entityId={currentData.id}
              fieldName="critical_analysis"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o analiză critică pentru această producție."
            />

            {/* Reception Impact */}
            <EditableTextSection
              title="Impact și moștenire"
              icon="fas fa-chart-line"
              content={currentData.reception_impact}
              type="production"
              entityId={currentData.id}
              fieldName="reception_impact"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate informații despre impact pentru această producție."
            />

            {/* Team Information */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                <i className="fas fa-users text-indigo-500 mr-2"></i>
                Echipa de producție
              </h3>
              <div className="space-y-3">
                <EditableTextSection
                  title="Regizor"
                  icon="fas fa-user-tie"
                  content={currentData.director}
                  type="production"
                  entityId={currentData.id}
                  fieldName="director"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat regizorul."
                  compact={true}
                />

                <EditableTextSection
                  title="Dramaturg/Scenarist"
                  icon="fas fa-pen-fancy"
                  content={currentData.writer}
                  type="production"
                  entityId={currentData.id}
                  fieldName="writer"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat scenaristul."
                  compact={true}
                />

                <EditableTextSection
                  title="Compozitor"
                  icon="fas fa-music"
                  content={currentData.composer}
                  type="production"
                  entityId={currentData.id}
                  fieldName="composer"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat compozitorul."
                  compact={true}
                />

                <EditableTextSection
                  title="Coregraf"
                  icon="fas fa-running"
                  content={currentData.choreographer}
                  type="production"
                  entityId={currentData.id}
                  fieldName="choreographer"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat coregraful."
                  compact={true}
                />

                <EditableTextSection
                  title="Scenograf"
                  icon="fas fa-paint-brush"
                  content={currentData.scenographer}
                  type="production"
                  entityId={currentData.id}
                  fieldName="scenographer"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat scenograful."
                  compact={true}
                />

                <EditableTextSection
                  title="Designer costume"
                  icon="fas fa-tshirt"
                  content={currentData.costume_designer}
                  type="production"
                  entityId={currentData.id}
                  fieldName="costume_designer"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat designerul de costume."
                  compact={true}
                />

                <EditableTextSection
                  title="Designer lumini"
                  icon="fas fa-lightbulb"
                  content={currentData.lighting_designer}
                  type="production"
                  entityId={currentData.id}
                  fieldName="lighting_designer"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat designerul de lumini."
                  compact={true}
                />

                <EditableTextSection
                  title="Designer sunet"
                  icon="fas fa-volume-up"
                  content={currentData.sound_designer}
                  type="production"
                  entityId={currentData.id}
                  fieldName="sound_designer"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat designerul de sunet."
                  compact={true}
                />

                <EditableTextSection
                  title="Distribuție"
                  icon="fas fa-user-friends"
                  content={currentData.cast}
                  type="production"
                  entityId={currentData.id}
                  fieldName="cast"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificată distribuția."
                  compact={true}
                />

                <EditableTextSection
                  title="Echipa tehnică"
                  icon="fas fa-tools"
                  content={currentData.crew}
                  type="production"
                  entityId={currentData.id}
                  fieldName="crew"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificată echipa tehnică."
                  compact={true}
                />
              </div>
            </div>

            {/* External Links Section */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                <i className="fas fa-link text-indigo-500 mr-2"></i>
                Linkuri externe (editabile)
              </h3>
              <div className="space-y-3">
                <EditableTextSection
                  title="Wikipedia"
                  icon="fab fa-wikipedia-w"
                  content={currentData.wikipedia_url}
                  type="production"
                  entityId={currentData.id}
                  fieldName="wikipedia_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat linkul Wikipedia."
                  compact={true}
                />

                <EditableTextSection
                  title="Website oficial"
                  icon="fas fa-globe"
                  content={currentData.website}
                  type="production"
                  entityId={currentData.id}
                  fieldName="website"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat website-ul oficial."
                  compact={true}
                />

                <EditableTextSection
                  title="Facebook"
                  icon="fab fa-facebook"
                  content={currentData.facebook}
                  type="production"
                  entityId={currentData.id}
                  fieldName="facebook"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat linkul Facebook."
                  compact={true}
                />

                <EditableTextSection
                  title="Instagram"
                  icon="fab fa-instagram"
                  content={currentData.instagram}
                  type="production"
                  entityId={currentData.id}
                  fieldName="instagram"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat linkul Instagram."
                  compact={true}
                />

                <EditableTextSection
                  title="YouTube"
                  icon="fab fa-youtube"
                  content={currentData.youtube}
                  type="production"
                  entityId={currentData.id}
                  fieldName="youtube"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat linkul YouTube."
                  compact={true}
                />

                <EditableTextSection
                  title="Link bilete"
                  icon="fas fa-ticket-alt"
                  content={currentData.ticket_url}
                  type="production"
                  entityId={currentData.id}
                  fieldName="ticket_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat linkul pentru bilete."
                  compact={true}
                />

                <EditableTextSection
                  title="IMDb"
                  icon="fab fa-imdb"
                  content={currentData.imdb_url}
                  type="production"
                  entityId={currentData.id}
                  fieldName="imdb_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat linkul IMDb."
                  compact={true}
                />

                <EditableTextSection
                  title="Bibliotecă Digitală"
                  icon="fas fa-book-open"
                  content={currentData.digital_library_url}
                  type="production"
                  entityId={currentData.id}
                  fieldName="digital_library_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat linkul către biblioteca digitală."
                  compact={true}
                />
              </div>
            </div>

            {/* Critical Reception */}
            {production.critical_reception && (
              <div className="bg-gray-50 rounded-lg p-3">                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-comments text-indigo-500 mr-2"></i>
                  Recepție critică
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.critical_reception)}
                </div>
              </div>
            )}

            {/* Press Coverage */}
            {production.press_coverage && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-newspaper text-indigo-500 mr-2"></i>
                  Acoperire în presă
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.press_coverage)}
                </div>
              </div>
            )}

            {/* Audience Reception */}
            {production.audience_reception && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-heart text-indigo-500 mr-2"></i>
                  Recepția publicului
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.audience_reception)}
                </div>
              </div>
            )}

            {/* Technical Requirements */}
            {production.technical_requirements && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-cogs text-indigo-500 mr-2"></i>
                  Cerințe tehnice
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.technical_requirements)}
                </div>
              </div>
            )}

            {/* Tour History */}
            {production.tour_history && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-route text-indigo-500 mr-2"></i>
                  Istoric turnee
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.tour_history)}
                </div>
              </div>
            )}            {/* English Description */}
            {cleanDescription(production.description_en) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Descriere în engleză
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanDescription(production.description_en)}
                </div>
              </div>
            )}

            {/* Team Members */}
            {production.team_members && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Membri echipă
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.team_members)}
                </div>
              </div>
            )}

            {/* Writer */}
            {production.writer && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-pen text-indigo-500 mr-2"></i>
                  Dramaturg/Scriitor
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.writer)}
                </div>
              </div>
            )}

            {/* Crew */}
            {production.crew && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-tools text-indigo-500 mr-2"></i>
                  Echipă tehnică
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.crew)}
                </div>
              </div>            )}            {/* Persoane asociate */}
            {relatedPersons && relatedPersons.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Persoane asociate ({relatedPersons.length})
                </h3><div className="space-y-2">
                  {(showAllPersons ? relatedPersons : relatedPersons.slice(0, 5)).map((person, index) => (                    <div
                      key={person.id || index}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => {
                        onClose();
                        window.location.href = `/persoane/${person.id}`;
                      }}
                    >
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-user text-indigo-600 text-xs"></i>
                      </div>
                      <div className="ml-2 flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {person.first_name && person.last_name
                            ? `${person.first_name} ${person.last_name}`
                            : person.name || person.full_name || 'Persoană necunoscută'}
                        </p>
                        {person.role && (
                          <p className="text-xs text-gray-500 truncate">{person.role}</p>
                        )}
                        {person.profession && (
                          <p className="text-xs text-indigo-600 truncate">{person.profession}</p>
                        )}
                      </div>
                      <i className="fas fa-chevron-right text-gray-400 text-xs"></i>
                    </div>                  ))}
                  {relatedPersons.length > 5 && (
                    <div className="text-center pt-2">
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
              </div>
            )}            {/* Opere asociate */}
            {relatedWorks && relatedWorks.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Opere asociate ({relatedWorks.length})
                </h3><div className="space-y-2">
                  {(showAllWorks ? relatedWorks : relatedWorks.slice(0, 5)).map((work, index) => (                    <div
                      key={work.id || index}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => {
                        onClose();
                        window.location.href = `/lucrari/${work.id}`;
                      }}
                    >
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-book text-indigo-600 text-xs"></i>
                      </div>
                      <div className="ml-2 flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {work.name_ro || work.title || work.name || 'Operă necunoscută'}
                        </p>
                        {work.author && (
                          <p className="text-xs text-gray-500 truncate">de {work.author}</p>
                        )}
                        {work.year && (
                          <p className="text-xs text-indigo-600">{work.year}</p>
                        )}
                      </div>
                      <i className="fas fa-chevron-right text-gray-400 text-xs"></i>
                    </div>                  ))}
                  {relatedWorks.length > 5 && (
                    <div className="text-center pt-2">
                      {!showAllWorks ? (
                        <button
                          onClick={() => setShowAllWorks(true)}
                          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          Vezi toate cele {relatedWorks.length} opere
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
                  )}
                </div>
              </div>
            )}

            {/* Instituții asociate */}
            {relatedInstitutions && relatedInstitutions.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-building text-indigo-500 mr-2"></i>
                  Instituții asociate ({relatedInstitutions.length})
                </h3>
                <div className="space-y-2">
                  {(showAllInstitutions ? relatedInstitutions : relatedInstitutions.slice(0, 5)).map((institution, index) => (                    <div
                      key={institution.id || index}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => {
                        onClose();
                        window.location.href = `/institutii/${institution.id}`;
                      }}
                    >
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-building text-indigo-600 text-xs"></i>
                      </div>
                      <div className="ml-2 flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {institution.name || institution.full_name || 'Instituție necunoscută'}
                        </p>
                        {institution.type && (
                          <p className="text-xs text-gray-500 truncate">{institution.type}</p>
                        )}
                        {institution.city && (
                          <p className="text-xs text-indigo-600 truncate">{institution.city}</p>
                        )}
                      </div>
                      <i className="fas fa-chevron-right text-gray-400 text-xs"></i>
                    </div>
                  ))}
                  {relatedInstitutions.length > 5 && (
                    <div className="text-center pt-2">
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
                </div>
              </div>
            )}

            {/* Dynamic Fields Display */}
            {dynamicFields.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <DynamicFieldsDisplay
                  fields={dynamicFields}
                  data={production}
                  title="Informații suplimentare"
                  compact={true}
                />
              </div>
            )}

            {/* Galeria de imagini */}
            {gallery && gallery.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-images text-indigo-500 mr-2"></i>
                  Galeria imaginilor ({gallery.length})
                </h3>
                
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {gallery.map((image, index) => (
                    <div
                      key={image.id}
                      className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                      onClick={() => setSelectedImage(image)}
                    >
                      <img
                        src={image.url}
                        alt={image.title || `Gallery image ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => { e.target.src = externalImageService.getFallbackImage('production'); }}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                        <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                      </div>
                      {image.title && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <p className="truncate">{image.title}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Loading state */}
            {loading && (
              <div className="flex justify-center items-center p-4">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
                <span className="ml-2 text-gray-600 text-xs">Se încarcă datele asociate...</span>
              </div>
            )}

            {/* Social Share Buttons */}
            <div className="pt-2 border-t border-gray-200">
              <SocialShareButtons 
                type="production"
                id={production.id}
                title={title}
                description={synopsis || description || ''}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Image Gallery Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[60] p-4">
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
            )}
          </div>
        </div>
      )}
        <style>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e0 #f7fafc;
        }
        
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f7fafc;
          border-radius: 3px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e0;
          border-radius: 3px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #a0aec0;
        }
      `}</style>
    </Modal>
  );
};

export default ProfileModal;
