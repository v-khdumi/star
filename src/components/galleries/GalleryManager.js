import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { StandardCard, StandardButton } from '../common';
import apiClient from '../../services/apiClient';
import externalImageService from '../../services/externalImageService';

const GalleryManager = ({ 
  entityType, // 'production', 'person', 'work', 'institution'
  entityId, 
  gallery = [], 
  onGalleryUpdate = () => {},
  showMainImageSelector = false,
  currentMainImage = null,
  onMainImageChange = () => {}
}) => {
  const { canManageContent } = useAuth();
  const [localGallery, setLocalGallery] = useState(gallery);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Update local gallery when prop changes
  useEffect(() => {
    setLocalGallery(gallery);
  }, [gallery]);

  // Clear messages after a delay
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError(null);
        setSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0 || !canManageContent()) return;
    
    setUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const uploadedImages = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Validate file
        if (!file.type.startsWith('image/')) {
          console.warn(`File ${file.name} is not a valid image`);
          continue;
        }

        if (file.size > 10 * 1024 * 1024) { // 10MB limit
          console.warn(`File ${file.name} is too large (max 10MB)`);
          continue;
        }

        // Upload image
        const formData = new FormData();
        formData.append('image', file);
        formData.append('title', file.name.replace(/\.[^/.]+$/, ''));
        formData.append('entity_type', entityType);
        formData.append('entity_id', entityId);

        try {
          const uploadResponse = await apiClient.post('/images/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });

          if (uploadResponse.data.success) {
            // Associate with entity
            const associateEndpoint = getAssociationEndpoint();
            if (associateEndpoint) {
              await apiClient.post(associateEndpoint, {
                image_id: uploadResponse.data.file.id,
                title: file.name.replace(/\.[^/.]+$/, ''),
                description: ''
              });
            }

            uploadedImages.push({
              id: uploadResponse.data.file.id,
              url: uploadResponse.data.file.url,
              title: file.name.replace(/\.[^/.]+$/, ''),
              filename: file.name,
              size: file.size
            });
          }
        } catch (uploadError) {
          console.error(`Error uploading ${file.name}:`, uploadError);
        }

        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }

      // Update gallery
      const updatedGallery = [...localGallery, ...uploadedImages];
      setLocalGallery(updatedGallery);
      onGalleryUpdate(updatedGallery);
      
      if (uploadedImages.length > 0) {
        setSuccess(`${uploadedImages.length} imagini încărcate cu succes!`);
      }
      
      setShowUploadModal(false);
      
    } catch (error) {
      console.error('Upload error:', error);
      setError('Eroare la încărcarea imaginilor. Vă rugăm încercați din nou.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sunteți sigur că doriți să ștergeți această imagine?')) return;

    try {
      await apiClient.delete(`/images/gallery/${imageId}`);
      
      const updatedGallery = localGallery.filter(img => img.id !== imageId);
      setLocalGallery(updatedGallery);
      onGalleryUpdate(updatedGallery);
      
      setSuccess('Imagine ștearsă cu succes!');
    } catch (error) {
      console.error('Delete error:', error);
      setError('Eroare la ștergerea imaginii. Vă rugăm încercați din nou.');
    }
  };

  const handleSetMainImage = async (image) => {
    if (!canManageContent() || !showMainImageSelector) return;
    
    try {
      // Update main image via API (implementation depends on entity type)
      const updateData = getMainImageUpdateData(image);
      const updateEndpoint = getMainImageUpdateEndpoint();
      
      if (updateEndpoint && updateData) {
        await apiClient.put(updateEndpoint, updateData);
        onMainImageChange(image);
        setSuccess('Imagine principală actualizată cu succes!');
      }
    } catch (error) {
      console.error('Set main image error:', error);
      setError('Eroare la setarea imaginii principale. Vă rugăm încercați din nou.');
    }
  };  const getAssociationEndpoint = () => {
    switch (entityType) {
      case 'production':
        return `/production/${entityId}/images`;
      case 'person':
        return `/person/${entityId}/images`;
      case 'work':
        return `/work/${entityId}/images`;
      case 'institution':
        return `/institution/${entityId}/images`;
      default:
        return null;
    }
  };

  const getMainImageUpdateEndpoint = () => {
    switch (entityType) {
      case 'production':
        return `/productions/${entityId}`;
      case 'person':
        return `/persons/${entityId}`;
      case 'work':
        return `/works/${entityId}`;
      case 'institution':
        return `/institutions/${entityId}`;
      default:
        return null;
    }
  };

  const getMainImageUpdateData = (image) => {
    switch (entityType) {
      case 'production':
        return { poster_url: image.url, selectedGalleryImageId: image.id };
      case 'person':
        return { image_url: image.url, selectedGalleryImageId: image.id };
      case 'work':
        return { image_url: image.url, selectedGalleryImageId: image.id };
      case 'institution':
        return { image_url: image.url, selectedGalleryImageId: image.id };
      default:
        return null;
    }
  };

  const getEntityDisplayName = () => {
    switch (entityType) {
      case 'production': return 'spectacol';
      case 'person': return 'persoană';
      case 'work': return 'lucrare';
      case 'institution': return 'instituție';
      default: return 'entitate';
    }
  };

  if (!canManageContent()) {
    // Read-only view for regular users
    return (
      <StandardCard>
        <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
          <i className="fas fa-images text-indigo-500 mr-2"></i>
          Galerie imagini ({localGallery.length})
        </h3>
        
        {localGallery.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {localGallery.map((image, index) => (
              <div
                key={image.id || index}
                className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                onClick={() => setSelectedImage(image)}
              >
                <img
                  src={image.url}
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
        ) : (
          <div className="text-center py-8 text-gray-500">
            <i className="fas fa-images text-3xl text-gray-300 mb-2"></i>
            <p>Nu sunt disponibile imagini în galerie</p>
          </div>
        )}
      </StandardCard>
    );
  }

  // Management interface for admins/editors
  return (
    <>
      <StandardCard>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700 flex items-center">
            <i className="fas fa-images text-indigo-500 mr-2"></i>
            Management galerie imagini ({localGallery.length})
          </h3>
          <StandardButton
            onClick={() => setShowUploadModal(true)}
            variant="primary"
            size="sm"
            icon="fas fa-plus"
          >
            Adaugă imagini
          </StandardButton>
        </div>

        {/* Status messages */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
            <i className="fas fa-exclamation-circle mr-2"></i>
            <span>{error}</span>
          </div>
        )}
        
        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center">
            <i className="fas fa-check-circle mr-2"></i>
            <span>{success}</span>
          </div>
        )}

        {localGallery.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {localGallery.map((image, index) => (
              <div
                key={image.id || index}
                className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                  currentMainImage?.id === image.id ? 'border-blue-500 shadow-lg' : 'border-gray-200'
                }`}
              >
                <img
                  src={image.url}
                  alt={image.title || `Gallery image ${index + 1}`}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setSelectedImage(image)}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage(entityType);
                  }}
                />
                
                {/* Main image indicator */}
                {currentMainImage?.id === image.id && (
                  <div className="absolute top-2 left-2 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                    <i className="fas fa-star mr-1"></i>
                    Principală
                  </div>
                )}
                
                {/* Action overlay */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImage(image);
                    }}
                    className="bg-indigo-500 text-white p-2 rounded-full hover:bg-indigo-600 transition-colors"
                    title="Vezi imagine"
                  >
                    <i className="fas fa-search text-sm"></i>
                  </button>
                  
                  {showMainImageSelector && currentMainImage?.id !== image.id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetMainImage(image);
                      }}
                      className="bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600 transition-colors"
                      title="Setează ca imagine principală"
                    >
                      <i className="fas fa-star text-sm"></i>
                    </button>
                  )}
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteImage(image.id);
                    }}
                    className="bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors"
                    title="Șterge imagine"
                  >
                    <i className="fas fa-trash text-sm"></i>
                  </button>
                </div>

                {/* Image info overlay */}
                {image.title && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="truncate">{image.title}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed border-gray-300 rounded-lg">
            <i className="fas fa-images text-4xl text-gray-300 mb-4"></i>
            <p className="text-lg mb-2">Nu există imagini în galerie</p>
            <p className="text-sm text-gray-400 mb-4">
              Adăugați prima imagine pentru această {getEntityDisplayName()}
            </p>
            <StandardButton
              onClick={() => setShowUploadModal(true)}
              variant="primary"
              icon="fas fa-plus"
            >
              Adaugă imagini
            </StandardButton>
          </div>
        )}
      </StandardCard>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Încarcă imagini noi
                </h3>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  disabled={uploading}
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors">
                <input
                  type="file"
                  id="gallery-upload"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                  disabled={uploading}
                />
                <label
                  htmlFor="gallery-upload"
                  className={`cursor-pointer flex flex-col items-center gap-4 ${
                    uploading ? 'pointer-events-none opacity-50' : ''
                  }`}
                >
                  <i className="fas fa-cloud-upload-alt text-4xl text-gray-400"></i>
                  <div>
                    <p className="text-lg font-medium text-gray-900 mb-1">
                      {uploading ? 'Se încarcă...' : 'Selectează sau trage imagini aici'}
                    </p>
                    <p className="text-sm text-gray-500">
                      PNG, JPG, GIF • Maxim 10MB per imagine • Multiple imagini acceptate
                    </p>
                  </div>
                </label>

                {uploading && (
                  <div className="mt-4">
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      Încărcare: {uploadProgress}%
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <StandardButton
                  onClick={() => setShowUploadModal(false)}
                  variant="secondary"
                  disabled={uploading}
                >
                  Anulează
                </StandardButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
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
                e.target.src = externalImageService.getFallbackImage(entityType);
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
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default GalleryManager;
