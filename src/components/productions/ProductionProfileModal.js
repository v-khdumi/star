import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SafeImage from '../common/SafeImage';
import externalImageService from '../../services/externalImageService';

const ProfileModal = ({ production, open, onClose }) => {
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Dynamic fields for production entity
  const { fields: dynamicFields } = useDynamicFields('production');  // Încărcarea informațiilor suplimentare când se deschide modalul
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
  const type = production.type || '';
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
      <div className="bg-white rounded-lg max-h-[90vh] overflow-y-auto">
        {/* Header Section */}
        <div className="relative">          {imageUrl && (
            <div className="w-full h-64 bg-gray-100 rounded-t-lg overflow-hidden">
              <SafeImage
                src={imageUrl}
                alt={title}
                className="w-full h-full object-cover"
                fallbackSrc={externalImageService.getFallbackImage('production')}
                fallbackIcon="fas fa-theater-masks"
                onError={(e) => {
                  externalImageService.handleImageError(imageUrl, 'production', 'ProductionProfileModal header');
                }}
              />
            </div>
          )}
          
          <div className="p-6">
            <div className="flex items-start gap-6">
              {imageUrl && (
                <div className="flex-shrink-0">
                  <img
                    src={imageUrl}
                    alt={title}
                    className="w-32 h-48 object-cover rounded-lg shadow-lg border-4 border-white -mt-16 relative z-10"
                    onError={(e) => {
                      e.target.src = '/images/profile-placeholder.jpg';
                    }}
                  />
                </div>
              )}
              
              <div className="flex-1 min-w-0">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{title}</h1>
                {originalTitle && originalTitle !== title && (
                  <p className="text-xl text-gray-600 mb-3">({originalTitle})</p>
                )}
                
                <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                  {year && <span className="font-medium">{year}</span>}
                  {genre && <span>• {genre}</span>}
                  {type && <span>• {type}</span>}
                  {duration && <span>• {duration}</span>}
                  {country && <span>• {country}</span>}
                  {language && <span>• {language}</span>}
                </div>

                {director && (
                  <div className="mb-2">
                    <span className="font-semibold text-gray-700">Regizor: </span>
                    <span className="text-gray-600">{director}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content Sections */}
        <div className="px-6 pb-6 space-y-6">
          
          {/* Description */}
          {description && (
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Descriere</h3>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{description}</p>
            </div>
          )}

          {/* Cast */}
          {cast && (
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Distribuție</h3>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{cast}</p>
            </div>
          )}

          {/* Production Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Performance Details */}
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Detalii spectacol</h3>
              <div className="space-y-2 text-sm">
                {premiereDate && (
                  <div>
                    <span className="font-medium text-gray-700">Data premierei: </span>
                    <span className="text-gray-600">{getFormattedDate(premiereDate)}</span>
                  </div>
                )}
                {endDate && (
                  <div>
                    <span className="font-medium text-gray-700">Data închiderii: </span>
                    <span className="text-gray-600">{getFormattedDate(endDate)}</span>
                  </div>
                )}
                {venue && (
                  <div>
                    <span className="font-medium text-gray-700">Sala premierei: </span>
                    <span className="text-gray-600">{venue}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Financial & Recognition */}
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Financiar & Recunoștere</h3>
              <div className="space-y-2 text-sm">
                {budget && (
                  <div>
                    <span className="font-medium text-gray-700">Buget: </span>
                    <span className="text-gray-600">{budget}</span>
                  </div>
                )}
                {boxOffice && (
                  <div>
                    <span className="font-medium text-gray-700">Box Office: </span>
                    <span className="text-gray-600">{boxOffice}</span>
                  </div>
                )}
                {awards && (
                  <div>
                    <span className="font-medium text-gray-700">Premii: </span>
                    <span className="text-gray-600">{awards}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* External Links */}
          <div>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">Link-uri externe</h3>
            <div className="flex flex-wrap gap-3">
              {getWikipediaUrl() && (
                <a
                  href={getWikipediaUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 6.621 5.367 11.988 11.988 11.988s11.987-5.367 11.987-11.988C23.997 5.367 18.63.001 12.017.001zM8.68 17.583c-.344 0-.655-.089-.934-.267-.279-.177-.496-.417-.65-.718-.154-.301-.231-.633-.231-.995 0-.362.077-.694.231-.995.154-.301.371-.541.65-.718.279-.178.59-.267.934-.267.343 0 .654.089.933.267.279.177.496.417.65.718.154.301.231.633.231.995 0 .362-.077.694-.231.995-.154.301-.371.541-.65.718-.279.178-.59.267-.933.267zm6.634 0c-.344 0-.655-.089-.934-.267-.279-.177-.496-.417-.65-.718-.154-.301-.231-.633-.231-.995 0-.362.077-.694.231-.995.154-.301.371-.541.65-.718.279-.178.59-.267.934-.267.343 0 .654.089.933.267.279.177.496.417.65.718.154.301.231.633.231.995 0 .362-.077.694-.231.995-.154.301-.371.541-.65.718-.279.178-.59.267-.933.267z"/>
                  </svg>
                  Wikipedia
                </a>
              )}
              
              {getImdbUrl() && (
                <a
                  href={getImdbUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M22.394 6l-.742-2.082A1.993 1.993 0 0020.764 3H3.235a1.993 1.993 0 00-1.888.918L.605 6H1.5l.5 1.5h20l.5-1.5h.894zM2.5 9l1 12h17l1-12h-19z"/>
                  </svg>
                  IMDb
                </a>
              )}
              
              {getCinemagiaProfil() && (
                <a
                  href={getCinemagiaProfil()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.26 3H5.74C4.22 3 3 4.22 3 5.74v12.52C3 19.78 4.22 21 5.74 21h12.52c1.52 0 2.74-1.22 2.74-2.74V5.74C21 4.22 19.78 3 18.26 3zM7 9h2v6H7V9zm4-3h2v9h-2V6zm4 6h2v3h-2v-3z"/>
                  </svg>
                  Cinemagia
                </a>
              )}

              {trailerUrl && (
                <a
                  href={trailerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                  Trailer
                </a>
              )}

              {officialSite && (
                <a
                  href={officialSite.startsWith('http') ? officialSite : `https://${officialSite}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M16.36 14c.08-.66.14-1.32.14-2 0-.68-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2m-5.15 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95c-.96 1.65-2.49 2.93-4.33 3.56M14.34 14H9.66c-.1-.66-.16-1.32-.16-2 0-.68.06-1.35.16-2h4.68c.09.65.16 1.32.16 2 0 .68-.07 1.34-.16 2M12 19.96c-.83-1.2-1.5-2.53-1.91-3.96h3.82c-.41 1.43-1.08 2.76-1.91 3.96M8 8H5.08C6.03 6.34 7.57 5.06 9.4 4.44 8.8 5.55 8.35 6.75 8 8m-2.92 8H8c.35 1.25.8 2.45 1.4 3.56C7.57 18.94 6.03 17.66 5.08 16m-.82-2C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2 0 .68.06 1.34.14 2M12 4.03c.83 1.2 1.5 2.54 1.91 3.97h-3.82c.41-1.43 1.08-2.77 1.91-3.97M18.92 8c-.96-1.65-2.49-2.93-4.33-3.56C15.19 5.55 15.65 6.75 16 8h2.92M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                  </svg>
                  Site oficial
                </a>
              )}
            </div>
          </div>

          {/* Gallery Section */}
          {gallery.length > 0 && (
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Galerie foto</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {gallery.map((image, index) => (
                  <div key={index} className="aspect-square cursor-pointer">
                    <img
                      src={image.url}
                      alt={image.title || `Gallery image ${index + 1}`}
                      className="w-full h-full object-cover rounded-lg hover:opacity-80 transition-opacity"
                      onClick={() => setSelectedImage(image)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full Screen Image Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
          <div className="relative max-w-full max-h-full">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-75 transition-colors z-10"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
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
