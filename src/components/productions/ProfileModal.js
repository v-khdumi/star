import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SafeImage from '../common/SafeImage';
import externalImageService from '../../services/externalImageService';

const ProfileModal = ({ production, open, onClose }) => {
  // State pentru informații suplimentale
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Dynamic fields for production entity
  const { fields: dynamicFields } = useDynamicFields('production');
    
  // Încărcarea informațiilor suplimentale când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (production && open) {
        setLoading(true);
        try {
          // Load gallery images for this production
          if (production.id) {
            try {
              const galleryResponse = await axios.get(`/api/images/gallery/production/${production.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for production in modal:', galleryError);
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
  }, [production, open]);
  
  // Verificați dacă există o producție
  if (!production) return null;

  // Extrage valorile din producție, luând în considerare ambele formate posibile
  const title = production.title || '';
  const subtitle = production.subtitle || '';
  const imageUrl = production.image || production.image_url || production.imageUrl || '';
  const authors = production.authors || '';
  const director = production.director || '';
  const genre = production.genre || '';
  const productionType = production.type || '';
  const premiereDate = production.premiere_date || production.premiereDate || '';
  const lastShowDate = production.last_show_date || production.lastShowDate || '';
  const duration = production.duration_minutes || production.durationMinutes || '';
  const ageRestriction = production.age_restriction || production.ageRestriction || '';
  const language = production.language || '';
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
    return `${baseUrl}${path}${url}`;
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
    } catch (e) {
      return dateString;
    }
  };

  const formatDuration = (minutes) => {
    if (!minutes) return '';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}min`;
    }
    return `${mins}min`;
  };

  // Format URLs
  const formattedWebsiteUrl = formatExternalUrl(websiteUrl, '', '');
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedFacebookUrl = formatExternalUrl(facebookUrl, 'https://www.facebook.com/', '');
  const formattedInstagramUrl = formatExternalUrl(instagramUrl, 'https://www.instagram.com/', '');
  const formattedYoutubeUrl = formatExternalUrl(youtubeUrl, 'https://www.youtube.com/', '');
  const formattedTicketUrl = formatExternalUrl(ticketUrl, '', '');

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-4xl">
      <div className="space-y-4">
        {/* Header cu imaginea și numele */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Imagine de profil */}          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
              <SafeImage
                src={imageUrl}
                alt={title}
                className="w-full h-full object-cover"
                fallbackSrc={externalImageService.getFallbackImage('production')}
                fallbackIcon="fas fa-theater-masks"
                onError={(e) => {
                  externalImageService.handleImageError(imageUrl, 'production', 'ProductionsProfileModal avatar');
                }}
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

        {/* Conținutul profilului - Grid cu două coloane */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Coloana stângă - Date de bază */}
          <div className="md:col-span-1 space-y-4">
              {/* Date de spectacol */}
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Date de spectacol
                </h3>
                
                <div className="space-y-2 text-sm">
                  {authors && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Autori:</div>
                      <div className="text-gray-900 font-medium break-words text-xs">{authors}</div>
                    </div>
                  )}
                  
                  {genre && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Gen:</div>
                      <div className="text-gray-900 font-medium text-xs">{genre}</div>
                    </div>
                  )}
                  
                  {productionType && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Tip:</div>
                      <div className="text-gray-900 font-medium text-xs">{productionType}</div>
                    </div>
                  )}
                  
                  {premiereDate && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Premiera:</div>
                      <div className="text-gray-900 font-medium text-xs">{formatDate(premiereDate)}</div>
                    </div>
                  )}
                  
                  {lastShowDate && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Ultima reprezentație:</div>
                      <div className="text-gray-900 font-medium text-xs">{formatDate(lastShowDate)}</div>
                    </div>
                  )}
                  
                  {duration && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Durata:</div>
                      <div className="text-gray-900 font-medium text-xs">{formatDuration(duration)}</div>
                    </div>
                  )}
                  
                  {ageRestriction && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Restricție de vârstă:</div>
                      <div className="text-gray-900 font-medium text-xs">{ageRestriction}</div>
                    </div>
                  )}
                  
                  {language && (
                    <div className="flex flex-col">
                      <div className="text-gray-500 text-xs">Limbă:</div>
                      <div className="text-gray-900 font-medium text-xs">{language}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Locul spectacolului */}
              {(venueName || venueCity || venueCountry || hallName) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
                </div>
              )}

              {/* Referințe externe */}
              {(formattedWebsiteUrl || formattedWikipediaUrl || formattedFacebookUrl || formattedInstagramUrl || formattedYoutubeUrl || formattedTicketUrl) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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

          {/* Coloana dreaptă - Informații detaliate */}
          <div className="md:col-span-2 space-y-4">
            {/* Sinopsis */}
            {synopsis && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Sinopsis
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {synopsis}
                </div>
              </div>
            )}
            
            {/* Note de program */}
            {programNotes && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-sticky-note text-indigo-500 mr-2"></i>
                  Note de program
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {programNotes}
                </div>
              </div>
            )}

            {/* Context istoric */}
            {historicalContext && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Context istoric
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {historicalContext}
                </div>
              </div>
            )}

            {/* Analiză critică */}
            {criticalAnalysis && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-search text-indigo-500 mr-2"></i>
                  Analiză critică
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {criticalAnalysis}
                </div>
              </div>
            )}

            {/* Recepție și impact */}
            {receptionImpact && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Recepție și impact
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {receptionImpact}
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
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {awards}
                </div>
              </div>
            )}
            
            {/* Descriere */}
            {description && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="text-gray-700 text-xs leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto break-words pr-2 custom-scrollbar">
                  {description}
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
                    >                      <SafeImage
                        src={image.url}
                        alt={image.title || `Gallery image ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        fallbackIcon="fas fa-image"
                        onError={(e) => {
                          externalImageService.handleImageError(image.url, 'production', `ProductionsProfileModal gallery image ${index + 1}`);
                        }}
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
      
      <style jsx>{`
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
