import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SocialShareButtons from '../common/SocialShareButtons';
import externalImageService from '../../services/externalImageService';
import { cleanText } from '../../utils/htmlUtils';
import EditableTextSection from '../common/EditableTextSection';
import EditableDropdownSection from '../common/EditableDropdownSection';
import EditableDateSection from '../common/EditableDateSection';

const ProfileModal = ({ work, open, onClose }) => {
  const navigate = useNavigate();
  
  // State pentru tab-uri
  const [activeTab, setActiveTab] = useState('basic');
  
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  
  // State for rich text content updates
  const [currentData, setCurrentData] = useState(work || {});
  
  // Expansion states for showing all items
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllProductions, setShowAllProductions] = useState(false);
  
  // Dynamic fields for work entity
  const { fields: dynamicFields } = useDynamicFields('work');

  // Dropdown options matching WorkForm
  const categoryOptions = [
    { value: 1, label: 'Teatru' },
    { value: 2, label: 'Muzică' },
    { value: 3, label: 'Roman' },
    { value: 4, label: 'Poezie' },
    { value: 5, label: 'Dramă' },
    { value: 6, label: 'Nuvelă' },
    { value: 7, label: 'Eseu' },
    { value: 8, label: 'Proză' },
    { value: 9, label: 'Operă' },
    { value: 10, label: 'Operetă' },
    { value: 11, label: 'Musical' },
    { value: 12, label: 'Balet' }
  ];
  
  const genreOptions = [
    { value: 'drama', label: 'Dramă' },
    { value: 'comedie', label: 'Comedie' },
    { value: 'tragedie', label: 'Tragedie' },
    { value: 'roman', label: 'Roman' },
    { value: 'nuvela', label: 'Nuvelă' },
    { value: 'poezie', label: 'Poezie' }
  ];
  
  const languageOptions = [
    { value: 'romana', label: 'Română' },
    { value: 'engleza', label: 'Engleză' },
    { value: 'franceza', label: 'Franceză' },
    { value: 'germana', label: 'Germană' },
    { value: 'italiana', label: 'Italiană' },
    { value: 'spaniola', label: 'Spaniolă' },
    { value: 'rusa', label: 'Rusă' }
  ];

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setCurrentData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };

  // Update currentData when work changes
  useEffect(() => {
    if (work) {
      setCurrentData(work);
    }
  }, [work]);
    
  // Load additional information when modal opens
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (work && open) {
        setLoading(true);
        try {
          // Load gallery images for this work
          if (work.id) {
            try {
              const galleryResponse = await apiClient.get(`/api/images/gallery/work/${work.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for work in modal:', galleryError);
              // Gallery loading failure should not break the modal
            }

            // Load related persons
            try {
              const personsResponse = await apiClient.get(`/works/${work.id}/persons`);
              const payload = personsResponse?.data;
              if (payload?.success && Array.isArray(payload.persons)) {
                setRelatedPersons(payload.persons);
              } else if (Array.isArray(payload)) {
                setRelatedPersons(payload);
              } else if (Array.isArray(payload?.data)) {
                setRelatedPersons(payload.data);
              }
            } catch (personsError) {
              console.warn('Could not load persons for work in modal:', personsError);
              setRelatedPersons([]);
            }

            // Load related productions
            try {
              const productionsResponse = await apiClient.get(`/works/${work.id}/productions`);
              const payload = productionsResponse?.data;
              if (payload?.success && Array.isArray(payload.productions)) {
                setRelatedProductions(payload.productions);
              } else if (Array.isArray(payload)) {
                setRelatedProductions(payload);
              } else if (Array.isArray(payload?.data)) {
                setRelatedProductions(payload.data);
              }
            } catch (productionsError) {
              console.warn('Could not load productions for work in modal:', productionsError);
              setRelatedProductions([]);
            }
          }
          setLoading(false);
        } catch (error) {
          console.error('Error loading associated data:', error);
          setLoading(false);
        }
      }
    };
    
    fetchRelatedData();
  }, [work, open]);
  
  if (!work) return null;

  // Extract values from work object
  const title = cleanText(work.name_ro || work.title || work.name || '');
  const originalTitle = cleanText(work.name_original || work.original_title || '');
  const imageUrl = work.image || work.imageUrl || work.image_url || externalImageService.getFallbackImage('work');
  const publisher = cleanText(work.publisher || '');
  const pages = work.pages || '';
  const isbn = work.isbn || '';
  const wikipediaUrl = work.wikipedia_url || work.wikipediaUrl || '';
  const imdbUrl = work.imdb_url || work.imdbUrl || '';
  const cinemagiaProfil = work.cinemagia_url || work.cinemagiaProfil || '';

  // Additional fields from DetailPage
  const shortDesc = cleanText(work.short_desc || '');
  const originalLanguage = cleanText(work.original_language || '');
  const type = cleanText(work.type || '');
  const subgenre = cleanText(work.subgenre || work.sub_genre || '');
  const city = cleanText(work.city || '');
  const country = cleanText(work.country || '');

  // Enhanced URL formatting
  const formatExternalUrl = (url, baseUrl, path = '') => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${baseUrl}${path}${url}`;
  };
  
  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/title/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaProfil, 'https://www.cinemagia.ro/filme/', '');
  
  // Process ISBN (format with dashes)
  const formattedISBN = isbn ? isbn.replace(/[^\dX]/g, '').replace(/(.{3})(.{1})(.{4})(.{4})(.{1})/g, '$1-$2-$3-$4-$5') : null;

  return (
    <Modal open={open} onClose={onClose} maxWidth="w-[90%] max-w-7xl">
      <div className="space-y-4">
        {/* Header cu imaginea și numele */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Work image */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
              <img
                src={imageUrl}
                alt={title}
                className="w-full h-full object-cover"
                onError={(e) => { 
                  e.target.src = externalImageService.getFallbackImage('work');
                }}
              />
            </div>
          </div>

          {/* Titlu și informații */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            {originalTitle && (
              <p className="text-indigo-600 font-medium mt-1">{originalTitle}</p>
            )}
            {work.author && (
              <p className="text-gray-500 text-sm mt-1">de {work.author}</p>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-center sm:justify-end pb-2">
          <button
            onClick={() => navigate(`/lucrari/${work.id}`)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
            title="Vezi pagina completă"
          >
            <i className="fas fa-eye mr-2"></i>
            Vizualizează pagina
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 mb-6 overflow-x-auto hide-scrollbar flex-shrink-0">
          <button
            type="button"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'basic'
                ? 'text-blue-600 border-b-2 border-blue-500'
                : 'text-gray-500 hover:text-blue-600'
            }`}
            onClick={() => setActiveTab('basic')}
          >
            <i className="fas fa-info-circle"></i>
            Informații de bază
          </button>
          
          <button
            type="button"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'description'
                ? 'text-blue-600 border-b-2 border-blue-500'
                : 'text-gray-500 hover:text-blue-600'
            }`}
            onClick={() => setActiveTab('description')}
          >
            <i className="fas fa-align-left"></i>
            Descriere și detalii
          </button>
          
          <button
            type="button"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'external'
                ? 'text-blue-600 border-b-2 border-blue-500'
                : 'text-gray-500 hover:text-blue-600'
            }`}
            onClick={() => setActiveTab('external')}
          >
            <i className="fas fa-external-link-alt"></i>
            Publicarea și referințe
          </button>
        </div>

        {/* Content in flex layout similar to PersonModal */}
        <div className="flex flex-col md:flex-row gap-4">
          {/* Left column - Basic data and publication info */}
          <div className="md:w-1/3 space-y-4">
            {/* TAB 1: Informații de bază */}
            {activeTab === 'basic' && (
              <>
                <EditableTextSection
                  title="Titlu"
                  icon="fas fa-heading"
                  content={currentData.title}
                  type="work"
                  entityId={currentData.id}
                  fieldName="title"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat titlul lucrării."
                />

                <EditableDropdownSection
                  title="Categorie"
                  icon="fas fa-tag"
                  content={currentData.category_id}
                  options={categoryOptions}
                  placeholder="Selectează categoria..."
                  type="work"
                  entityId={currentData.id}
                  fieldName="category_id"
                  onContentUpdate={handleContentUpdate}
                />

                <EditableTextSection
                  title="Autor"
                  icon="fas fa-user-edit"
                  content={currentData.author}
                  type="work"
                  entityId={currentData.id}
                  fieldName="author"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat autorul."
                />

                <EditableDateSection
                  title="Anul publicării"
                  icon="fas fa-calendar-alt"
                  content={currentData.year || currentData.publication_year}
                  type="work"
                  entityId={currentData.id}
                  fieldName="year"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat anul publicării."
                />

                <EditableTextSection
                  title="Editura"
                  icon="fas fa-building"
                  content={currentData.publisher}
                  type="work"
                  entityId={currentData.id}
                  fieldName="publisher"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificată editura."
                />

                <EditableTextSection
                  title="ISBN"
                  icon="fas fa-barcode"
                  content={currentData.isbn}
                  type="work"
                  entityId={currentData.id}
                  fieldName="isbn"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat codul ISBN."
                />

                <EditableTextSection
                  title="Numărul paginilor"
                  icon="fas fa-file-alt"
                  content={currentData.pages}
                  type="work"
                  entityId={currentData.id}
                  fieldName="pages"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat numărul de pagini."
                />

                <EditableDropdownSection
                  title="Limba originală"
                  icon="fas fa-language"
                  content={currentData.original_language}
                  options={languageOptions}
                  placeholder="Selectează limba originală..."
                  type="work"
                  entityId={currentData.id}
                  fieldName="original_language"
                  onContentUpdate={handleContentUpdate}
                />

                <EditableTextSection
                  title="Oraș publicare"
                  icon="fas fa-map-marker-alt"
                  content={currentData.city}
                  type="work"
                  entityId={currentData.id}
                  fieldName="city"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat orașul publicării."
                />

                <EditableTextSection
                  title="Țară publicare"
                  icon="fas fa-globe"
                  content={currentData.country}
                  type="work"
                  entityId={currentData.id}
                  fieldName="country"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificată țara publicării."
                />
              </>
            )}

            {/* TAB 3: Publicarea și referințe */}
            {activeTab === 'external' && (
              <>
                <EditableTextSection
                  title="URL Wikipedia"
                  icon="fab fa-wikipedia-w"
                  content={currentData.wikipedia_url}
                  type="work"
                  entityId={currentData.id}
                  fieldName="wikipedia_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat link-ul Wikipedia."
                />

                <EditableTextSection
                  title="URL IMDb"
                  icon="fas fa-film"
                  content={currentData.imdb_url}
                  type="work"
                  entityId={currentData.id}
                  fieldName="imdb_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat link-ul IMDb."
                />

                <EditableTextSection
                  title="URL Cinemagia"
                  icon="fas fa-video"
                  content={currentData.cinemagia_url}
                  type="work"
                  entityId={currentData.id}
                  fieldName="cinemagia_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat link-ul Cinemagia."
                />

                {/* External links display */}
                {(formattedWikipediaUrl || formattedImdbUrl || formattedCinemagiaUrl) && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-external-link-alt text-indigo-500 mr-2"></i>
                      Linkuri externe
                    </h3>
                    <div className="space-y-2">
                      {formattedWikipediaUrl && (
                        <a 
                          href={formattedWikipediaUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                        >
                          <i className="fab fa-wikipedia-w mr-2"></i>
                          Wikipedia
                        </a>
                      )}
                      {formattedImdbUrl && (
                        <a 
                          href={formattedImdbUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                        >
                          <i className="fas fa-film mr-2"></i>
                          IMDb
                        </a>
                      )}
                      {formattedCinemagiaUrl && (
                        <a 
                          href={formattedCinemagiaUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                        >
                          <i className="fas fa-video mr-2"></i>
                          Cinemagia
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right column - Detailed information */}
          <div className="md:w-2/3 space-y-4">
            {/* TAB 2: Descriere și detalii */}
            {activeTab === 'description' && (
              <>
                <EditableTextSection
                  title="Descriere scurtă"
                  icon="fas fa-align-left"
                  content={currentData.short_desc}
                  type="work"
                  entityId={currentData.id}
                  fieldName="short_desc"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu există o descriere scurtă disponibilă pentru această lucrare."
                />

                <EditableTextSection
                  title="Descriere completă"
                  icon="fas fa-file-text"
                  content={currentData.description}
                  type="work"
                  entityId={currentData.id}
                  fieldName="description"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu există o descriere completă disponibilă pentru această lucrare."
                />

                <EditableTextSection
                  title="Rezumat"
                  icon="fas fa-bookmark"
                  content={currentData.summary}
                  type="work"
                  entityId={currentData.id}
                  fieldName="summary"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu există un rezumat disponibil pentru această lucrare."
                />

                <EditableTextSection
                  title="Impact și recepție"
                  icon="fas fa-chart-line"
                  content={currentData.impact}
                  type="work"
                  entityId={currentData.id}
                  fieldName="impact"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate informații despre impactul și recepția acestei lucrări."
                />

                <EditableTextSection
                  title="Adaptări și ecranizări"
                  icon="fas fa-theater-masks"
                  content={currentData.adaptations}
                  type="work"
                  entityId={currentData.id}
                  fieldName="adaptations"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate adaptări sau ecranizări pentru această lucrare."
                />

                <EditableTextSection
                  title="Premii și recunoașteri"
                  icon="fas fa-award"
                  content={currentData.awards}
                  type="work"
                  entityId={currentData.id}
                  fieldName="awards"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate premii sau recunoașteri pentru această lucrare."
                />

                {/* Dynamic fields display */}
                {dynamicFields && dynamicFields.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <DynamicFieldsDisplay 
                      fields={dynamicFields} 
                      data={work} 
                      title="Informații suplimentare"
                    />
                  </div>
                )}
              </>
            )}

            {/* Gallery display for all tabs */}
            {activeTab === 'external' && gallery && gallery.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-images text-indigo-500 mr-2"></i>
                  Galerie foto ({gallery.length})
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
                        onError={(e) => { e.target.src = externalImageService.getFallbackImage('work'); }}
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
          </div>
        </div>

        {/* Associated entities - always visible regardless of tab */}
        <div className="border-t border-gray-200 pt-4 space-y-4">
          {/* Persoane asociate */}
          {relatedPersons && relatedPersons.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <i className="fas fa-users text-indigo-500 mr-2"></i>
                Persoane asociate ({relatedPersons.length})
              </h3>
              <div className="space-y-2">
                {(showAllPersons ? relatedPersons : relatedPersons.slice(0, 5)).map((person, index) => (
                  <div
                    key={person.id}
                    className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/persoane/${person.id}`)}
                  >
                    <i className="fas fa-user text-indigo-500 w-4 mr-2"></i>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {person.first_name} {person.last_name}
                      </p>
                      {person.role && (
                        <p className="text-xs text-gray-500">{person.role}</p>
                      )}
                    </div>
                    <i className="fas fa-external-link-alt text-xs text-gray-400"></i>
                  </div>
                ))}
                {relatedPersons.length > 5 && (
                  <div className="text-center pt-2">
                    {!showAllPersons ? (
                      <button
                        onClick={() => setShowAllPersons(true)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Vezi toate ({relatedPersons.length})
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowAllPersons(false)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Vezi mai puține
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Spectacole asociate */}
          {relatedProductions && relatedProductions.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                Spectacole ({relatedProductions.length})
              </h3>
              <div className="space-y-2">
                {(showAllProductions ? relatedProductions : relatedProductions.slice(0, 5)).map((production, index) => (
                  <div
                    key={production.id}
                    className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/spectacole/${production.id}`)}
                  >
                    <i className="fas fa-theater-masks text-indigo-500 w-4 mr-2"></i>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {production.title || production.name}
                      </p>
                      {production.year && (
                        <p className="text-xs text-gray-500">{production.year}</p>
                      )}
                    </div>
                    <i className="fas fa-external-link-alt text-xs text-gray-400"></i>
                  </div>
                ))}
                {relatedProductions.length > 5 && (
                  <div className="text-center pt-2">
                    {!showAllProductions ? (
                      <button
                        onClick={() => setShowAllProductions(true)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Vezi toate ({relatedProductions.length})
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowAllProductions(false)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Vezi mai puține
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex justify-center items-center p-4">
              <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
              <span className="ml-2 text-gray-600 text-sm">Se încarcă datele asociate...</span>
            </div>
          )}
        </div>

        {/* Social Share Buttons */}
        <div className="pt-4 border-t border-gray-200">
          <SocialShareButtons 
            url={`${window.location.origin}/lucrari/${work.id}`}
            title={title}
          />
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
    </Modal>
  );
};

export default ProfileModal;
