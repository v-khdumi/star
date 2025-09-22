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
  onMainImageChange = () => {},
  // NEW: Form integration props for profile image selection
  formMode = false, // true pentru pagini de add/edit
  imageSourceType = 'url',
  setImageSourceType = null,
  selectedGalleryImage = null,
  handleSelectFromGallery = null,
  handleSwitchToUrl = null,
  previewImage = null,
  formData = null,
  handleChange = null,
  errors = {},
  textSizeOverride = null,
  labelSizeOverride = null,
  // Communication with UnifiedGallery
  setAddImagesHandler = null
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

  // Set up communication with UnifiedGallery
  useEffect(() => {
    if (setAddImagesHandler) {
      setAddImagesHandler(() => () => setShowUploadModal(true));
    }
    return () => {
      if (setAddImagesHandler) {
        setAddImagesHandler(null);
      }
    };
  }, [setAddImagesHandler]);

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
          });          if (uploadResponse.data.success) {
            // Backend already handles association automatically
            console.log('✅ Upload successful:', uploadResponse.data);
            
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
      }      // Update gallery
      const updatedGallery = [...localGallery, ...uploadedImages];
      console.log('🔄 GalleryManager - Updating gallery:', {
        localGalleryBefore: localGallery,
        uploadedImages: uploadedImages,
        updatedGallery: updatedGallery
      });
      
      setLocalGallery(updatedGallery);
      console.log('🔄 GalleryManager - Calling onGalleryUpdate with:', updatedGallery);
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
  };  const handleDeleteImage = async (imageId) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sunteți sigur că doriți să ștergeți această imagine?')) return;

    try {
      await apiClient.delete(`/api/images/gallery/${imageId}`);
      
      const updatedGallery = localGallery.filter(img => img.id !== imageId);
      setLocalGallery(updatedGallery);
      onGalleryUpdate(updatedGallery);
      
      setSuccess('Imagine ștearsă cu succes!');
    } catch (error) {
      console.error('Delete error:', error);
      setError('Eroare la ștergerea imaginii. Vă rugăm încercați din nou.');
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
  if (!canManageContent() && !formMode) {
    // Read-only view for regular users (but allow management in form mode)
    return (
      <StandardCard>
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
    );  }
  
  // In formMode, only show upload modal (gallery is handled by UnifiedGallery)
  if (formMode) {
    return (
      <>
        {/* Error and Success Messages */}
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
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-indigo-400 transition-colors">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e.target.files)}
                    className="hidden"
                    id="file-upload-form"
                    disabled={uploading}
                  />
                  <label 
                    htmlFor="file-upload-form" 
                    className={`cursor-pointer ${uploading ? 'opacity-50' : ''}`}
                  >
                    <i className="fas fa-cloud-upload-alt text-4xl text-gray-400 mb-4"></i>
                    <p className="text-lg font-medium text-gray-700 mb-2">
                      {uploading ? 'Se încarcă...' : 'Selectează imagini pentru încărcare'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Fișiere acceptate: JPG, PNG, GIF (max 10MB fiecare)
                    </p>
                  </label>
                </div>

                {uploading && (
                  <div className="mt-4">
                    <div className="bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      Se încarcă: {uploadProgress}%
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
  
  // Management interface for admins/editors
  return (
    <>      {/* Form Mode: Profile Image Section - DISABLED for formMode=false */}
      {false && formMode && (
        <StandardCard className="mb-4">
          <h4 className={`font-medium text-gray-700 mb-3 flex items-center gap-2 ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-image text-indigo-500"></i>
            Imagine principală
          </h4>
          
          <div className="flex gap-4 items-start">
            {/* Image preview */}
            <div className="relative w-24 h-32 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
              <img
                src={previewImage || '/images/profile-placeholder.jpg'}
                alt={`Imagine ${entityType}`}
                className={`w-full h-full object-cover transition-opacity duration-200 ${
                  previewImage === '/images/profile-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
                }`}
                onError={(e) => { e.target.src = '/images/profile-placeholder.jpg'; }}
              />
              {selectedGalleryImage && (
                <div className="absolute top-1 right-1 bg-green-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
                  <i className="fas fa-images text-xs"></i>
                </div>
              )}
            </div>
            
            <div className="flex-1">
              {/* URL input mode */}
              {imageSourceType === 'url' && (
                <div>
                  <label className={`block font-medium text-gray-700 mb-2 ${labelSizeOverride || 'text-sm'}`}>
                    URL imagine
                  </label>
                  <input
                    type="url"
                    name="image_url"
                    value={formData?.image_url || ''}
                    onChange={handleChange}
                    placeholder="https://example.com/image.jpg"
                    className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 ${textSizeOverride || 'text-sm'}`}
                  />
                  {errors?.image_url && (
                    <p className="mt-1 text-red-600 text-xs">{errors.image_url}</p>
                  )}
                </div>
              )}
                
              {/* Gallery selection mode */}
              {imageSourceType === 'gallery' && (
                <div>
                  <label className={`block font-medium text-gray-700 mb-2 ${labelSizeOverride || 'text-sm'}`}>
                    Selectează din galerie
                  </label>
                  {selectedGalleryImage ? (
                    <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md">
                      <i className="fas fa-check-circle text-green-600"></i>
                      <span className="text-sm text-green-700 flex-1">
                        Imagine selectată din galerie
                      </span>
                      <button
                        type="button"
                        onClick={handleSwitchToUrl}
                        className="text-sm text-green-600 hover:text-green-800 hover:bg-green-100 rounded p-1"
                        title="Comută la URL"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500 p-3 border border-dashed border-gray-300 rounded-md text-center bg-gray-50">
                      👆 Selectează o imagine din galeria de mai jos
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          
          {/* Source type toggle */}
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setImageSourceType && setImageSourceType('url')}
              className={`px-4 py-2 text-sm rounded-md transition-colors flex items-center gap-2 ${
                imageSourceType === 'url'
                  ? 'bg-indigo-100 text-indigo-700 border border-indigo-300'
                  : 'bg-gray-100 text-gray-600 border border-gray-300 hover:bg-gray-200'
              }`}
            >
              <i className="fas fa-link"></i>
              URL
            </button>
            <button
              type="button"
              onClick={() => setImageSourceType && setImageSourceType('gallery')}
              className={`px-4 py-2 text-sm rounded-md transition-colors flex items-center gap-2 ${
                imageSourceType === 'gallery'
                  ? 'bg-indigo-100 text-indigo-700 border border-indigo-300'
                  : 'bg-gray-100 text-gray-600 border border-gray-300 hover:bg-gray-200'
              }`}
            >
              <i className="fas fa-images"></i>
              Galerie
            </button>
          </div>
        </StandardCard>
      )}      <StandardCard>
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
        )}        {localGallery.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {localGallery.map((image, index) => (
              <div
                key={image.id || index}
                className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer ${
                  formMode && imageSourceType === 'gallery' && selectedGalleryImage?.id === image.id ? 
                    'border-green-500 shadow-lg ring-2 ring-green-200' : 
                  currentMainImage?.id === image.id ? 
                    'border-blue-500 shadow-lg' : 
                    'border-gray-200 hover:border-indigo-300'
                }`}
                onClick={() => {
                  if (formMode && imageSourceType === 'gallery' && handleSelectFromGallery) {
                    handleSelectFromGallery(image);
                  } else {
                    setSelectedImage(image);
                  }
                }}
              >
                <img
                  src={image.url}
                  alt={image.title || `Gallery image ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage(entityType);
                  }}
                />
                
                {/* Selected for profile indicator in form mode */}
                {formMode && imageSourceType === 'gallery' && selectedGalleryImage?.id === image.id && (
                  <div className="absolute inset-0 bg-green-500 bg-opacity-20 flex items-center justify-center">
                    <div className="bg-green-500 text-white rounded-full w-12 h-12 flex items-center justify-center">
                      <i className="fas fa-check text-lg"></i>
                    </div>
                  </div>
                )}
                
                {/* Form mode selection overlay */}
                {formMode && imageSourceType === 'gallery' && (
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-center text-white">
                      <i className="fas fa-hand-pointer text-xl mb-1"></i>
                      <p className="text-xs">Selectează ca imagine principală</p>
                    </div>
                  </div>
                )}
                
                {/* Main image indicator */}
                {!formMode && currentMainImage?.id === image.id && (
                  <div className="absolute top-2 left-2 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                    <i className="fas fa-star mr-1"></i>
                    Principală
                  </div>
                )}                  {/* Action overlay - Always show for management */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  {!formMode && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedImage(image);
                      }}
                      className="bg-indigo-500 text-white p-2 rounded-full hover:bg-indigo-600 transition-colors"
                      title="Vezi imagine"
                    >
                      <i className="fas fa-search"></i>
                    </button>
                  )}
                    {showMainImageSelector && currentMainImage?.id !== image.id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Format image data correctly for the callback
                        const imageData = {
                          image_url: image.url || image.image_url,
                          selectedGalleryImageId: image.id
                        };
                        onMainImageChange(imageData);
                      }}
                      className="bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600 transition-colors"
                      title="Setează ca imagine principală"
                    >
                      <i className="fas fa-star"></i>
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
                    <i className="fas fa-trash"></i>
                  </button>
                </div>{/* Image info overlay */}
                {image.title && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="truncate">{image.title}</p>
                  </div>
                )}
              </div>
            ))}
            
            {/* Add Images Tile */}
            <div
              className="relative aspect-square rounded-lg border-2 border-dashed border-gray-300 hover:border-indigo-400 transition-all duration-200 cursor-pointer flex items-center justify-center bg-gray-50 hover:bg-gray-100"
              onClick={() => setShowUploadModal(true)}
            >
              <div className="text-center text-gray-500 hover:text-indigo-600">
                <i className="fas fa-plus text-2xl mb-2"></i>
                <p className="text-sm font-medium">Adaugă imagini</p>
              </div>
            </div>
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
