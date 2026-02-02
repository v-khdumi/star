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

const ProfileModal = ({ work, open, onClose }) => {
  const navigate = useNavigate();
  
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);  
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);
  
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
    
  // Încărcarea informațiilor suplimentare când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (work && open) {
        setLoading(true);
        try {          
          // Load gallery images for this work
          if (work.id) {            
            try {
              const galleryResponse = await apiClient.get(`/images/gallery/work/${work.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for work in modal:', galleryError);
              // Gallery loading failure should not break the modal
            }            // Load related persons (autori, colaboratori)
            try {
              const personsResponse = await apiClient.get(`/works/${work.id}/persons`);
              let persons = [];
              if (personsResponse.data.success) {
                persons = personsResponse.data.persons || [];
              }
              
              // Remove duplicates based on person ID
              const uniquePersons = persons.filter((person, index, array) => 
                array.findIndex(p => p.id === person.id) === index
              );
              
              setRelatedPersons(uniquePersons);
              console.log('✅ WorkProfileModal: Related persons loaded, duplicates removed:', persons.length, '->', uniquePersons.length);
            } catch (personsError) {
              console.warn('Could not load persons for work in modal:', personsError);
              setRelatedPersons([]);
            }

            // Load related productions (spectacole bazate pe această lucrare)
            try {
              const productionsResponse = await apiClient.get(`/works/${work.id}/productions`);
              let productions = [];
              if (productionsResponse.data.success) {
                productions = productionsResponse.data.productions || [];
              }
              
              // Remove duplicates based on production ID
              const uniqueProductions = productions.filter((production, index, array) => 
                array.findIndex(p => p.id === production.id) === index
              );
              
              setRelatedProductions(uniqueProductions);
              console.log('✅ WorkProfileModal: Related productions loaded, duplicates removed:', productions.length, '->', uniqueProductions.length);
            } catch (productionsError) {
              console.warn('Could not load productions for work in modal:', productionsError);
              setRelatedProductions([]);
            }

            // Load related institutions (instituții care au interpretat lucrarea)
            try {
              const institutionsResponse = await apiClient.get(`/works/${work.id}/institutions`);
              let institutions = [];
              if (institutionsResponse.data.success) {
                institutions = institutionsResponse.data.institutions || [];
              } else if (Array.isArray(institutionsResponse.data)) {
                institutions = institutionsResponse.data;
              }
              
              // Remove duplicates based on institution ID
              const uniqueInstitutions = institutions.filter((institution, index, array) => 
                array.findIndex(i => i.id === institution.id) === index
              );
              
              setRelatedInstitutions(uniqueInstitutions);
              console.log('✅ WorkProfileModal: Related institutions loaded, duplicates removed:', institutions.length, '->', uniqueInstitutions.length);
            } catch (institutionsError) {
              console.warn('Could not load institutions for work in modal:', institutionsError);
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
  }, [work, open]);
  
  // Verificați dacă există o lucrare
  if (!work) return null;  
  // Extrage valorile din lucrare, luând în considerare ambele formate posibile
  const title = cleanText(work.name_ro || work.title || work.name || '');
  const originalTitle = cleanText(work.name_original || work.original_title || '');
  const imageUrl = work.image || work.imageUrl || work.image_url || (gallery && gallery.length > 0 ? gallery[0].url : '') || '';
  const publisher = cleanText(work.publisher || '');
  const pages = work.pages || '';
  const isbn = work.isbn || '';
  const wikipediaUrl = work.wikipedia_url || work.wikipediaUrl || '';
  const imdbUrl = work.imdb_url || work.imdbUrl || '';
  const cinemagiaProfil = work.cinemagia_url || work.cinemagiaProfil || '';
  const author = work.author || {};

  // Additional fields from DetailPage
  const shortDesc = cleanText(work.short_desc || '');
  const originalLanguage = cleanText(work.original_language || '');
  const type = cleanText(work.type || '');
  const subgenre = cleanText(work.subgenre || work.sub_genre || '');
  const city = cleanText(work.city || '');
  const country = cleanText(work.country || '');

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
    return `${baseUrl}${path}${url}`;
  };
  
  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/title/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaProfil, 'https://www.cinemagia.ro/filme/', '');
  
  // Procesare ISBN (formattare cu liniuțe)
  const formattedISBN = isbn ? isbn.replace(/[^\dX]/g, '').replace(/(.{3})(.{1})(.{4})(.{4})(.{1})/g, '$1-$2-$3-$4-$5') : null;
  
  return (
    <Modal open={open} onClose={onClose} maxWidth="w-[90%] max-w-7xl">
      <div className="space-y-4">
        {/* Header cu imaginea și numele */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200 pr-12">
          {/* Imagine de profil */}          
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
              <img
                src={imageUrl}
                alt={title}
                className="w-full h-full object-cover"
                onError={(e) => { e.target.src = externalImageService.getFallbackImage('work'); }}
              />
            </div>
          </div>
            
          {/* Nume și calificare */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            {originalTitle && originalTitle !== title && (
              <p className="text-indigo-600 font-medium mt-1">({originalTitle})</p>
            )}
            {author && (author.first_name || author.lastName) && (
              <p className="text-gray-500 text-sm mt-1">
                de {author.first_name || author.firstName || ''} {author.last_name || author.lastName || ''}
              </p>
            )}
          </div>
        </div>
        
        {/* Action Button - moved below header */}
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

        {/* Conținutul profilului - Grid cu două coloane */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Coloana stângă - Date de bază */}
          <div className="md:col-span-1 space-y-4">
              
            {/* Date despre operă */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Date despre operă
              </h3>
                
              <div className="space-y-2 text-sm">                  
                {shortDesc && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Descriere scurtă:</div>
                    <div className="text-gray-900 font-medium">{shortDesc}</div>
                  </div>
                )}

                <EditableTextSection
                  title="Subtitlu"
                  icon="fas fa-heading"
                  content={currentData.subtitle}
                  type="work"
                  entityId={currentData.id}
                  fieldName="subtitle"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu există subtitlu pentru această lucrare."
                  compact={true}
                />

                <EditableTextSection
                  title="Titlu original"
                  icon="fas fa-language"
                  content={currentData.name_original}
                  type="work"
                  entityId={currentData.id}
                  fieldName="name_original"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu există titlu original pentru această lucrare."
                  compact={true}
                />

                <EditableTextSection
                  title="Limba originală"
                  icon="fas fa-globe-americas"
                  content={currentData.original_language}
                  type="work"
                  entityId={currentData.id}
                  fieldName="original_language"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificată limba originală."
                  compact={true}
                />

                {originalLanguage && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Limba originală:</div>
                    <div className="text-gray-900 font-medium">{originalLanguage}</div>
                  </div>
                )}

                {type && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Tip lucrare:</div>
                    <div className="text-gray-900 font-medium">{type}</div>
                  </div>
                )}

                <EditableDropdownSection
                  title="Gen"
                  icon="fas fa-bookmark"
                  content={currentData.genre}
                  options={genreOptions}
                  placeholder="Selectează genul..."
                  type="work"
                  entityId={currentData.id}
                  fieldName="genre"
                  onContentUpdate={handleContentUpdate}
                />

                {subgenre && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Subgen:</div>
                    <div className="text-gray-900 font-medium">{subgenre}</div>
                  </div>                  
                )}
                
                <EditableDropdownSection
                  title="Categorie"
                  icon="fas fa-tags"
                  content={currentData.category_id}
                  options={categoryOptions}
                  placeholder="Selectează categoria..."
                  type="work"
                  entityId={currentData.id}
                  fieldName="category_id"
                  onContentUpdate={handleContentUpdate}                  
                />
                
                <EditableDropdownSection
                  title="Limbă"
                  icon="fas fa-globe"
                  content={currentData.language}
                  options={languageOptions}
                  placeholder="Selectează limba..."
                  type="work"
                  entityId={currentData.id}
                  fieldName="language"
                  onContentUpdate={handleContentUpdate}
                />

                <EditableTextSection
                  title="An publicare"
                  icon="fas fa-calendar-alt"
                  content={currentData.publication_year}
                  type="work"
                  entityId={currentData.id}
                  fieldName="publication_year"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat anul publicării."
                  compact={true}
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
                  compact={true}
                />

                <EditableTextSection
                  title="Loc publicare"
                  icon="fas fa-map-marker-alt"
                  content={currentData.publication_place}
                  type="work"
                  entityId={currentData.id}
                  fieldName="publication_place"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat locul publicării."
                  compact={true}
                />

                <EditableTextSection
                  title="Pagini"
                  icon="fas fa-file-alt"
                  content={currentData.pages}
                  type="work"
                  entityId={currentData.id}
                  fieldName="pages"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat numărul de pagini."
                  compact={true}
                />

                <EditableTextSection
                  title="ISBN"
                  icon="fas fa-barcode"
                  content={currentData.isbn}
                  type="work"
                  entityId={currentData.id}
                  fieldName="isbn"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat ISBN."
                  compact={true}
                />

                <EditableTextSection
                  title="Autor principal"
                  icon="fas fa-user-edit"
                  content={currentData.author}
                  type="work"
                  entityId={currentData.id}
                  fieldName="author"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este specificat autorul principal."
                  compact={true}
                />
              </div>
            </div>              
            
            {/* Date despre publicație */}
            {(publisher || pages || formattedISBN || city || country) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Date despre publicație
                </h3>
                
                <div className="space-y-2 text-sm">
                  {publisher && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Editura:</div>
                      <div className="text-gray-900 font-medium">{publisher}</div>
                    </div>
                  )}

                  {city && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Oraș:</div>
                      <div className="text-gray-900 font-medium">{city}</div>
                    </div>
                  )}

                  {country && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Țară:</div>
                      <div className="text-gray-900 font-medium">{country}</div>
                    </div>
                  )}
                  
                  {pages && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Număr pagini:</div>
                      <div className="text-gray-900 font-medium">{pages}</div>
                    </div>
                  )}
                  
                  {formattedISBN && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">ISBN:</div>
                      <div className="text-gray-900 font-medium">{formattedISBN}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Referințe externe */}
            {(formattedWikipediaUrl || formattedImdbUrl || formattedCinemagiaUrl) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Referințe externe
                </h3>
                
                <div className="space-y-2">
                  {formattedWikipediaUrl && (
                    <a 
                      href={formattedWikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-wikipedia-w text-lg w-6 text-gray-700"></i>
                      <span className="text-sm text-indigo-600 ml-2">Wikipedia</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {formattedImdbUrl && (
                    <a 
                      href={formattedImdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-imdb text-lg w-6 text-yellow-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">IMDb</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {formattedCinemagiaUrl && (
                    <a 
                      href={formattedCinemagiaUrl}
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
              </div>
            )}
          </div>          
          
          {/* Coloana dreaptă - Informații detaliate */}
          <div className="md:col-span-2 space-y-4">              
            
            {/* Descriere */}
            <EditableTextSection
              title="Descriere"
              icon="fas fa-book-open"
              content={currentData.description || currentData.synopsis}
              type="work"
              entityId={currentData.id}
              fieldName="description"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o descriere pentru această lucrare."
            />            
            
            {/* Descriere în engleză */}
            <EditableTextSection
              title="Description (English)"
              icon="fas fa-book-open"
              content={currentData.short_desc_en || currentData.description_en}
              type="work"
              entityId={currentData.id}
              fieldName="short_desc_en"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată descrierea în engleză pentru această lucrare."
            />

            {/* Context istoric */}
            <EditableTextSection
              title="Context istoric"
              icon="fas fa-history"
              content={currentData.historical_context}
              type="work"
              entityId={currentData.id}
              fieldName="historical_context"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat contextul istoric pentru această lucrare."
            />            
            
            {/* Analiză literară */}
            <EditableTextSection
              title="Analiză literară"
              icon="fas fa-search"
              content={currentData.literary_analysis}
              type="work"
              entityId={currentData.id}
              fieldName="literary_analysis"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o analiză literară pentru această lucrare."
            />

            {/* Impact și recepție */}
            <EditableTextSection
              title="Impact și recepție"
              icon="fas fa-chart-line"
              content={currentData.reception_impact}
              type="work"
              entityId={currentData.id}
              fieldName="reception_impact"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate informații despre impactul și recepția acestei lucrări."
            />

            {/* Citate notabile */}
            <EditableTextSection
              title="Citate notabile"
              icon="fas fa-quote-left"
              content={currentData.notable_quotes}
              type="work"
              entityId={currentData.id}
              fieldName="notable_quotes"
              onContentUpdate={handleContentUpdate}              
              placeholder="Nu sunt înregistrate citate notabile pentru această lucrare."
            />

            {/* Synopsis */}
            <EditableTextSection
              title="Sinopsis"
              icon="fas fa-file-text"
              content={currentData.synopsis}
              type="work"
              entityId={currentData.id}
              fieldName="synopsis"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o sinopsis pentru această lucrare."
            />

            {/* Reviews */}
            <EditableTextSection              title="Recenzii"
              icon="fas fa-comments"
              content={currentData.reviews}
              type="work"
              entityId={currentData.id}
              fieldName="reviews"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate recenzii pentru această lucrare."
            />

            {/* Adaptations */}
            <EditableTextSection
              title="Adaptări și ecranizări"
              icon="fas fa-video"
              content={currentData.adaptations}
              type="work"
              entityId={currentData.id}
              fieldName="adaptations"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate adaptări pentru această lucrare."
            />

            {/* Awards */}
            <EditableTextSection
              title="Premii și recunoașteri"
              icon="fas fa-trophy"
              content={currentData.awards}
              type="work"
              entityId={currentData.id}
              fieldName="awards"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate premii pentru această lucrare."
            />

            {/* Notes */}
            <EditableTextSection
              title="Note"
              icon="fas fa-sticky-note"
              content={currentData.notes}
              type="work"
              entityId={currentData.id}
              fieldName="notes"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate note pentru această lucrare."
            />

            {/* Bibliography */}
            <EditableTextSection
              title="Bibliografie"
              icon="fas fa-book"
              content={currentData.bibliography}
              type="work"
              entityId={currentData.id}
              fieldName="bibliography"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o bibliografie pentru această lucrare."
            />

            {/* Dynamic Fields Display */}
            {dynamicFields.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <DynamicFieldsDisplay
                  fields={dynamicFields}
                  data={work}
                  title="Informații suplimentare"
                />
              </div>
            )}

            {/* Persoane asociate */}
            {relatedPersons && relatedPersons.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Persoane asociate ({relatedPersons.length})
                </h3>
                  
                <div className="space-y-2">
                  {(showAllPersons ? relatedPersons : relatedPersons.slice(0, 5)).map((person, index) => (                    <div
                      key={person.id}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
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
            )}

            {/* Spectacole asociate */}
            {relatedProductions && relatedProductions.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Spectacole asociate ({relatedProductions.length})
                </h3>
                  
                <div className="space-y-2">
                  {(showAllProductions ? relatedProductions : relatedProductions.slice(0, 5)).map((production, index) => (                    <div
                      key={production.id}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => navigate(`/spectacole/${production.id}`)}
                    >
                      <i className="fas fa-theater-masks text-indigo-500 w-4 mr-2"></i>
                      <div className="flex-1 min-w-0">                        <p className="text-sm font-medium text-gray-900 truncate">
                          {production.title_ro || production.title}
                        </p>
                        {production.institution_name && (
                          <p className="text-xs text-gray-500">{production.institution_name}</p>
                        )}
                        {production.premiere_year && (
                          <p className="text-xs text-gray-500">Premieră: {production.premiere_year}</p>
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
                          Vezi toate cele {relatedProductions.length} spectacole
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowAllProductions(false)}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Afișează mai puțin                        
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>            )}

            {/* Instituții asociate */}
            {relatedInstitutions && relatedInstitutions.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-building text-indigo-500 mr-2"></i>
                  Instituții asociate ({relatedInstitutions.length})
                </h3>
                  
                <div className="space-y-2">
                  {relatedInstitutions.map((institution, index) => (                    <div
                      key={institution.id}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => navigate(`/institutii/${institution.id}`)}
                    >
                      <i className="fas fa-building text-indigo-500 w-4 mr-2"></i>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {institution.name}
                        </p>
                        {institution.city && (
                          <p className="text-xs text-gray-500">{institution.city}</p>
                        )}
                        {institution.productions_count && (
                          <p className="text-xs text-indigo-600">{institution.productions_count} producții</p>
                        )}
                      </div>
                      <i className="fas fa-external-link-alt text-xs text-gray-400"></i>
                    </div>                  
                  ))}
                </div>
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
              
            {/* Loading state */}
            {loading && (
              <div className="flex justify-center items-center p-4">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
                <span className="ml-2 text-gray-600 text-sm">Se încarcă datele asociate...</span>
              </div>
            )}
          </div>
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