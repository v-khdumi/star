import React, { useState } from 'react';
import { StandardCard } from '../common';
import externalImageService from '../../services/externalImageService';

/**
 * PublicStyleGallery - Galerie cu stilul identic cu cel din pagina publică a instituțiilor
 * Arată exact ca în InstitutionDetailPage.js pentru consistență vizuală
 */
const PublicStyleGallery = ({ 
  gallery = [], 
  entityType = 'institution',
  title = "Galerie imagini",
  showTitle = true,
  className = ""
}) => {
  const [selectedImage, setSelectedImage] = useState(null);

  // Don't render if no images
  if (!gallery || gallery.length === 0) {
    return null;
  }

  // Get image URL with fallback
  const getImageUrl = (image) => {
    return image.url || image.image_url || image.src || 
           (image.image_id ? `/api/files/${image.image_id}` : null);
  };

  return (
    <>
      <StandardCard className={className}>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-images text-indigo-500 mr-2"></i>
            {title} ({gallery.length})
          </h3>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {gallery.map((image, index) => (
            <div
              key={image.id || image.url || index}
              className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
              onClick={() => setSelectedImage(image)}
            >
              <img
                src={getImageUrl(image)}
                alt={image.title || `Gallery image ${index + 1}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = externalImageService.getFallbackImage(entityType);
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

      {/* Modal for selected image - exact copy from InstitutionDetailPage.js */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              className="absolute -top-10 right-0 text-white bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full p-2"
              onClick={() => setSelectedImage(null)}
              aria-label="Închide"
            >
              <i className="fas fa-times"></i>
            </button>
            <img
              src={getImageUrl(selectedImage)}
              alt={selectedImage.title || 'Gallery image'}
              className="w-full h-auto rounded-lg shadow-2xl"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = externalImageService.getFallbackImage(entityType);
              }}
            />
            {(selectedImage.title || selectedImage.description) && (
              <div className="mt-3 text-white">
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
    </>
  );
};

export default PublicStyleGallery;
