import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';

const ProfileModal = ({ person, open, onClose }) => {
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Dynamic fields for person entity
  const { fields: dynamicFields } = useDynamicFields('person');
    
  // Încărcarea informațiilor suplimentare când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (person && open) {
        setLoading(true);
        try {
          // Load gallery images for this person
          if (person.id) {
            try {
              const galleryResponse = await axios.get(`/api/images/gallery/person/${person.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for person in modal:', galleryError);
              // Gallery loading failure should not break the modal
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
  }, [person, open]);
  
  // Verificați dacă există o persoană
  if (!person) return null;  // Extrage valorile din persoană, luând în considerare ambele formate posibile
  const firstName = person.first_name || person.firstName || '';
  const lastName = person.last_name || person.lastName || '';
  const imageUrl = person.image || person.image_url || person.imageUrl || '';
  const qualification = person.main_profession || person.mainProfession || person.qualification || person.qualifier || '';
  const birthDate = person.birth_date || person.birthDate || '';
  const birthPlace = person.birth_place || person.birthPlace || '';
  const deathDate = person.death_date || person.deathDate || '';
  const deathPlace = person.death_place || person.deathPlace || '';
  const biography = person.description || person.biography || '';// AI enhanced fields - toate câmpurile noi din baza de date
  const education = person.education || '';
  const awards = person.awards || '';
  const achievements = person.achievements || '';
  const careerHighlights = person.career_highlights || '';
  const wikipediaUrl = person.wikipedia_url || person.wikipediaUrl || '';
  const imdbUrl = person.imdb_url || person.imdbUrl || '';
  const cinemagiaProfil = person.cinemagia_url || person.cinemagiaProfil || '';
  const otherNames = person.other_names || person.otherNames || '';
  const sex = person.sex || '';
  const nationality = person.nationality || person.country || '';
  const countriesOfActivity = person.countries_of_activity || person.countriesOfActivity || [];
  const mainActivity = person.mainActivity || person.main_activity || '';
  
  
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
  
  const getFormattedBirthDate = () => {
    if (!birthDate) return null;
    try {
      const date = new Date(birthDate);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return birthDate;
    }
  };
  
  const getFormattedDeathDate = () => {
    if (!deathDate) return null;
    try {
      const date = new Date(deathDate);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return deathDate;
    }
  };
  
  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/name/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaProfil, 'https://www.cinemagia.ro/actor/', '');
  
  // Vârstă sau perioada de viață
  const getAgeInfo = () => {
    if (!birthDate) return null;
    
    let birthYear = null;
    try {
      birthYear = new Date(birthDate).getFullYear();
    } catch (e) {
      if (typeof birthDate === 'string') {
        // Extract year from string if possible
        const match = birthDate.match(/\b\d{4}\b/);
        if (match) birthYear = parseInt(match[0]);
      }
    }
    
    if (!birthYear) return null;
    
    // If we have death date
    if (deathDate) {
      let deathYear = null;
      try {
        deathYear = new Date(deathDate).getFullYear();
      } catch (e) {
        if (typeof deathDate === 'string') {
          // Extract year from string if possible
          const match = deathDate.match(/\b\d{4}\b/);
          if (match) deathYear = parseInt(match[0]);
        }
      }
      
      if (deathYear) {
        return `${birthYear} - ${deathYear} (${deathYear - birthYear} ani)`;
      }
    }
    
    // If only birth date
    const currentYear = new Date().getFullYear();
    return `${birthYear} - prezent (${currentYear - birthYear} ani)`;
  };  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-4xl">
      <div className="space-y-4">
        {/* Header cu imaginea și numele */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Imagine de profil */}
          <div className="flex-shrink-0">            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100">              {imageUrl ? (
                <img 
                  src={imageUrl} 
                  alt={`${firstName} ${lastName}`} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div className={`w-full h-full flex justify-center items-center ${imageUrl ? 'hidden' : 'flex'}`}>
                <i className="fas fa-user text-xl text-gray-400"></i>
              </div>
            </div>
          </div>
          
          {/* Nume și calificare */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-gray-900">{firstName} {lastName}</h2>
            {qualification && (
              <p className="text-indigo-600 font-medium mt-1">{qualification}</p>
            )}
            {getAgeInfo() && (
              <p className="text-gray-500 text-sm mt-1">{getAgeInfo()}</p>
            )}
          </div>
        </div>

        {/* Conținutul profilului - Grid cu două coloane */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">          {/* Coloana stângă - Date de bază */}
          <div className="md:col-span-1 space-y-4">
              {/* Date biografice */}
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Date biografice
                </h3>
                
                <div className="space-y-2 text-sm">
                  {birthPlace && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Locul nașterii:</div>
                      <div className="text-gray-900 font-medium">{birthPlace}</div>
                    </div>
                  )}
                  
                  {getFormattedBirthDate() && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Data nașterii:</div>
                      <div className="text-gray-900 font-medium">{getFormattedBirthDate()}</div>
                    </div>
                  )}
                  
                  {deathPlace && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Locul decesului:</div>
                      <div className="text-gray-900 font-medium">{deathPlace}</div>
                    </div>
                  )}
                  
                  {getFormattedDeathDate() && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Data decesului:</div>
                      <div className="text-gray-900 font-medium">{getFormattedDeathDate()}</div>
                    </div>
                  )}                  
                  
                  {sex && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Sex:</div>
                      <div className="text-gray-900 font-medium">{sex === 'M' ? 'Masculin' : sex === 'F' ? 'Feminin' : sex}</div>
                    </div>
                  )}
                  
                  {nationality && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Naționalitate:</div>
                      <div className="text-gray-900 font-medium">{nationality}</div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Țări de activitate */}
              {countriesOfActivity && countriesOfActivity.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-globe-europe text-indigo-500 mr-2"></i>
                    Țări de activitate
                  </h3>
                  
                  <div className="flex flex-wrap gap-2">
                    {countriesOfActivity.map((country, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full"
                      >
                        {country}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Referințe externe */}
              {(formattedWikipediaUrl || formattedImdbUrl || formattedCinemagiaUrl) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
            </div>          {/* Coloana dreaptă - Informații detaliate */}
          <div className="md:col-span-2 space-y-4">
            {/* Date despre formație și studii */}
            {education && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                  Formare și studii
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {education}
                </div>
              </div>
            )}
            
            {/* Premii și distincții */}
            {awards && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {awards}
                </div>
              </div>
            )}
            
            {/* Realizări */}
            {achievements && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {achievements}
                </div>
              </div>
            )}
            
            {/* Momente importante din carieră */}
            {careerHighlights && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Momente importante din carieră
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {careerHighlights}
                </div>
              </div>
            )}
            
            {/* Activitate principală */}
            {mainActivity && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                  Activitate principală
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {mainActivity}
                </div>
              </div>
            )}
            
            {/* Alte nume */}
            {otherNames && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-id-card text-indigo-500 mr-2"></i>
                  Alte nume
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {otherNames}
                </div>
              </div>
            )}
              {/* Biografie */}
            {biography && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Biografie
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {biography}
                </div>
              </div>
            )}

            {/* Dynamic Fields Display */}
            {dynamicFields.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <DynamicFieldsDisplay
                  fields={dynamicFields}
                  data={person}
                  title="Informații suplimentare"
                />
              </div>
            )}

            {/* Galeria de imagini */}
            {gallery && gallery.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
          </div></div>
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
