import React, { useState, useEffect, useCallback } from 'react';
import { StandardCard } from '../common';
import apiClient from '../../services/apiClient';

const ExtendedGallery = ({ 
  entityType, // 'production' or 'institution'
  entityId, 
  showTitle = true, 
  maxImages = 12,
  compact = false 
}) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);  const [showLightbox, setShowLightbox] = useState(false);

  const loadAdditionalImages = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const endpoint = entityType === 'production'        ? `/integrated/productions/${entityId}/additional-images`
        : `/integrated/institutions/${entityId}/additional-images`;

      const response = await apiClient.get(endpoint, {
        params: { limit: maxImages }
      });

      if (response.data.success) {
        setImages(response.data.data || []);
        console.log(`🖼️ Loaded ${response.data.data?.length || 0} additional images for ${entityType} ${entityId}`);
      } else {
        // Nu afișa eroare dacă nu sunt date disponibile
        setImages([]);
        console.log(`ℹ️ No additional images available for ${entityType} ${entityId}`);
      }
    } catch (err) {
      console.error('Error loading additional images:', err);
      // Nu afișa eroare pentru 404 sau lipsa datelor
      if (err.response?.status === 404 || err.response?.status === 500) {
        setImages([]);
        console.log(`ℹ️ Additional images not available for ${entityType} ${entityId}`);
      } else {
        setError('Eroare la încărcarea galeriei extinse');
      }
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, maxImages]);
  useEffect(() => {
    if (entityId && entityType) {
      loadAdditionalImages();
    }
  }, [entityId, entityType, loadAdditionalImages]);

  const openLightbox = (image, index) => {
    setSelectedImage({ ...image, index });
    setShowLightbox(true);
  };

  const closeLightbox = () => {
    setShowLightbox(false);
    setSelectedImage(null);
  };  const navigateLightbox = useCallback((direction) => {
    if (!selectedImage) return;
    
    const currentIndex = selectedImage.index;
    let newIndex;
    
    if (direction === 'next') {
      newIndex = currentIndex < images.length - 1 ? currentIndex + 1 : 0;
    } else {
      newIndex = currentIndex > 0 ? currentIndex - 1 : images.length - 1;
    }
    
    setSelectedImage({ ...images[newIndex], index: newIndex });
  }, [selectedImage, images]);

  const handleKeyPress = useCallback((e) => {
    if (!showLightbox) return;
    
    switch (e.key) {
      case 'Escape':
        closeLightbox();
        break;
      case 'ArrowLeft':
        navigateLightbox('prev');
        break;
      case 'ArrowRight':
        navigateLightbox('next');
        break;
    }
  }, [showLightbox, navigateLightbox]);

  useEffect(() => {
    if (showLightbox) {
      document.addEventListener('keydown', handleKeyPress);
      document.body.style.overflow = 'hidden';
    } else {
      document.removeEventListener('keydown', handleKeyPress);
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
      document.body.style.overflow = 'unset';
    };
  }, [showLightbox, handleKeyPress]);

  const getImageUrl = (image) => {
    if (image.image_url) return image.image_url;
    if (image.image_id) {
      // Assuming a pattern for image URLs based on image_id
      return `/api/images/${image.image_id}`;
    }
    return null;
  };

  if (loading && !compact) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-images text-indigo-500 mr-2"></i>
            Galerie extinsă
          </h3>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {Array(8).fill().map((_, i) => (
            <div key={i} className="aspect-square bg-gray-200 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </StandardCard>
    );
  }

  if (error && !compact) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-images text-indigo-500 mr-2"></i>
            Galerie extinsă
          </h3>
        )}
        <div className="text-center py-8">
          <i className="fas fa-exclamation-triangle text-gray-400 text-2xl mb-2"></i>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </StandardCard>
    );  }
  
  if (images.length === 0) {
    // Hide the entire section when no images are available
    return null;
  }

  if (compact) {
    // Compact view for inline display
    return (
      <div className="flex items-center gap-2">
        <i className="fas fa-images text-gray-500 text-sm"></i>
        <span className="text-sm text-gray-600">
          {images.length} {images.length === 1 ? 'imagine' : 'imagini'} suplimentare
        </span>
      </div>
    );
  }

  return (
    <>
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-images text-indigo-500 mr-2"></i>
            Galerie extinsă ({images.length})
          </h3>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {images.map((image, index) => (
            <div
              key={image.id || index}
              className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-indigo-300 transition-all"
              onClick={() => openLightbox(image, index)}
            >
              {getImageUrl(image) ? (
                <img
                  src={getImageUrl(image)}
                  alt={image.title || `Imagine ${index + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-200">
                  <i className="fas fa-image text-gray-400 text-xl"></i>
                </div>
              )}
              
              {/* Overlay */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-300 flex items-center justify-center">
                <i className="fas fa-expand text-white opacity-0 group-hover:opacity-100 transition-opacity text-lg"></i>
              </div>

              {/* Image Title */}
              {image.title && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-white text-xs font-medium truncate">
                    {image.title}
                  </p>
                </div>
              )}

              {/* Position indicator */}
              <div className="absolute top-2 right-2">
                <span className="bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded-full">
                  {index + 1}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Gallery Stats */}
        <div className="mt-4 pt-4 border-t border-gray-200 text-center">
          <p className="text-xs text-gray-500">
            {images.length} {images.length === 1 ? 'imagine' : 'imagini'} în galeria extinsă
            {images.filter(img => img.title).length > 0 && (
              <span className="ml-2">
                • {images.filter(img => img.title).length} cu titluri
              </span>
            )}
          </p>
        </div>
      </StandardCard>

      {/* Lightbox Modal */}
      {showLightbox && selectedImage && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-full w-full h-full flex items-center justify-center">
            {/* Close Button */}
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 z-60 text-white hover:text-gray-300 transition-colors"
            >
              <i className="fas fa-times text-2xl"></i>
            </button>

            {/* Navigation Buttons */}
            {images.length > 1 && (
              <>
                <button
                  onClick={() => navigateLightbox('prev')}
                  className="absolute left-4 z-60 text-white hover:text-gray-300 transition-colors p-2"
                >
                  <i className="fas fa-chevron-left text-2xl"></i>
                </button>
                <button
                  onClick={() => navigateLightbox('next')}
                  className="absolute right-4 z-60 text-white hover:text-gray-300 transition-colors p-2"
                >
                  <i className="fas fa-chevron-right text-2xl"></i>
                </button>
              </>
            )}

            {/* Main Image */}
            <div className="flex flex-col items-center justify-center max-w-full max-h-full">
              {getImageUrl(selectedImage) ? (
                <img
                  src={getImageUrl(selectedImage)}
                  alt={selectedImage.title || `Imagine ${selectedImage.index + 1}`}
                  className="max-w-full max-h-[80vh] object-contain"
                />
              ) : (
                <div className="w-96 h-96 flex items-center justify-center bg-gray-800 rounded-lg">
                  <i className="fas fa-image text-gray-400 text-4xl"></i>
                </div>
              )}

              {/* Image Info */}
              <div className="mt-4 text-center text-white">
                {selectedImage.title && (
                  <h4 className="text-lg font-medium mb-2">{selectedImage.title}</h4>
                )}
                {selectedImage.description && (
                  <p className="text-sm text-gray-300 mb-2 max-w-2xl">
                    {selectedImage.description}
                  </p>
                )}
                <p className="text-xs text-gray-400">
                  {selectedImage.index + 1} din {images.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ExtendedGallery;
