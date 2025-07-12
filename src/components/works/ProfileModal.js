import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';

const ProfileModal = ({ work, open, onClose }) => {
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Dynamic fields for work entity
  const { fields: dynamicFields } = useDynamicFields('work');
    
  // Încărcarea informațiilor suplimentare când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (work && open) {
        setLoading(true);
        try {
          // Load gallery images for this work
          if (work.id) {
            try {
              const galleryResponse = await axios.get(`/api/images/gallery/work/${work.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for work in modal:', galleryError);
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
  }, [work, open]);
  
  // Verificați dacă există o lucrare
  if (!work) return null;

  // Extrage valorile din lucrare, luând în considerare ambele formate posibile
  const title = work.name_ro || work.title || work.name || '';
  const originalTitle = work.name_original || work.original_title || '';
  const imageUrl = work.image || work.imageUrl || work.image_url || '';
  const genre = work.genre || '';
  const category = work.category || '';
  const language = work.language || '';
  const yearWritten = work.year_written || work.yearWritten || '';
  const publicationYear = work.publication_year || work.publicationYear || '';
  const publicationPlace = work.publication_place || work.publicationPlace || '';
  const publisher = work.publisher || '';
  const pages = work.pages || '';
  const isbn = work.isbn || '';
  const description = work.description || work.summary || '';
  const wikipediaUrl = work.wikipedia_url || work.wikipediaUrl || '';
  const imdbUrl = work.imdb_url || work.imdbUrl || '';
  const cinemagiaProfil = work.cinemagia_url || work.cinemagiaProfil || '';
  const author = work.author || {};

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
  
  const getFormattedPublicationDate = () => {
    if (!publicationYear) return null;
    try {
      const date = new Date(publicationYear);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return publicationYear;
    }
  };
  
  const getFormattedWrittenDate = () => {
    if (!yearWritten) return null;
    try {
      const date = new Date(yearWritten);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return yearWritten;
    }
  };
  
  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/title/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaProfil, 'https://www.cinemagia.ro/filme/', '');
  
  // Procesare ISBN (formattare cu liniuțe)
  const formattedISBN = isbn ? isbn.replace(/[^\dX]/g, '').replace(/(.{3})(.{1})(.{4})(.{4})(.{1})/g, '$1-$2-$3-$4-$5') : null;

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-4xl">
      <div className="space-y-4">
        {/* Header cu imaginea și numele */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Imagine de profil */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
              {imageUrl ? (
                <img 
                  src={imageUrl} 
                  alt={title} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div className={`w-full h-full flex justify-center items-center ${imageUrl ? 'hidden' : 'flex'}`}>
                <i className="fas fa-book text-xl text-gray-400"></i>
              </div>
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

        {/* Conținutul profilului - Grid cu două coloane */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Coloana stângă - Date de bază */}
          <div className="md:col-span-1 space-y-4">
              {/* Date despre operă */}
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Date despre operă
                </h3>
                
                <div className="space-y-2 text-sm">
                  {genre && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Gen:</div>
                      <div className="text-gray-900 font-medium">{genre}</div>
                    </div>
                  )}
                  
                  {category && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Categorie:</div>
                      <div className="text-gray-900 font-medium">{category}</div>
                    </div>
                  )}
                  
                  {language && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Limbă:</div>
                      <div className="text-gray-900 font-medium">{language}</div>
                    </div>
                  )}
                  
                  {getFormattedWrittenDate() && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Anul scrierii:</div>
                      <div className="text-gray-900 font-medium">{getFormattedWrittenDate()}</div>
                    </div>
                  )}
                  
                  {getFormattedPublicationDate() && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Anul publicației:</div>
                      <div className="text-gray-900 font-medium">{getFormattedPublicationDate()}</div>
                    </div>
                  )}
                  
                  {publicationPlace && (
                    <div className="flex flex-col">
                      <div className="text-gray-500">Locul publicației:</div>
                      <div className="text-gray-900 font-medium">{publicationPlace}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Date despre publicație */}
              {(publisher || pages || formattedISBN) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
            </div>

          {/* Coloana dreaptă - Informații detaliate */}
          <div className="md:col-span-2 space-y-4">            
            {/* Descriere */}
            {description && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {description}
                </div>
              </div>
            )}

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
    </Modal>
  );
};

export default ProfileModal;