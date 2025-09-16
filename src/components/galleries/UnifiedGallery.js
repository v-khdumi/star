import React, { useState, useEffect, useCallback } from 'react';
import { StandardCard } from '../common';
import { useAuth } from '../../context/AuthContext';
import GalleryManager from './GalleryManager';
import apiClient from '../../services/apiClient';

/**
 * UnifiedGallery - Soluție unificată pentru afișarea și managementul galeriilor
 * Combină funcționalitatea EnhancedGalleryManager cu ExtendedGallery
 * Elimină duplicarea și oferă o experiență consistentă
 * 
 * Mod de funcționare:
 * - Pagina publică (/lucrari/123): doar afișare, fără management (showManagement='never')
 * - Pagina admin (/entities/works/edit-inline/123): cu management complet (showManagement='auto')
 */
const UnifiedGallery = ({ 
  entityType, 
  entityId, 
  gallery = [], 
  onGalleryUpdate = () => {},
  currentMainImage = null,
  onMainImageChange = () => {},
  
  // Display options
  showTitle = true,
  showExtended = true, // Pentru instituții - arată imagini suplimentare din __institution_image
  showManagement = 'auto', // 'auto' = doar pentru admin/editor, 'always', 'never'
  maxImages = 12,
  
  // Layout options  
  className = "",
  compact = false,
  
  // Form integration props (pentru paginile de editare)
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
  labelSizeOverride = null
}) => {
  const { canManageContent } = useAuth();
  const [localGallery, setLocalGallery] = useState(gallery);  const [extendedImages, setExtendedImages] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showLightbox, setShowLightbox] = useState(false);
  const [loadingExtended, setLoadingExtended] = useState(false);
  
  // Upload states for form mode
  const [uploadingToGallery, setUploadingToGallery] = useState(false);
  const [galleryUploadProgress, setGalleryUploadProgress] = useState(0);

  // Determine if management section should be shown
  const shouldShowManagement = 
    showManagement === 'always' || 
    (showManagement === 'auto' && canManageContent && canManageContent());
  // Update local gallery when prop changes
  useEffect(() => {
    if (JSON.stringify(gallery) !== JSON.stringify(localGallery)) {
      setLocalGallery(gallery);
    }
  }, [gallery, localGallery]);

  // Load extended images for institutions
  useEffect(() => {
    const loadExtendedImages = async () => {
      if (!showExtended || entityType !== 'institution') return;
      
      try {
        setLoadingExtended(true);
        const endpoint = `/integrated/institutions/${entityId}/additional-images`;
        const response = await apiClient.get(endpoint, {
          params: { limit: maxImages }
        });
        
        if (response.data?.success && Array.isArray(response.data.data)) {
          setExtendedImages(response.data.data);
        } else if (Array.isArray(response.data)) {
          setExtendedImages(response.data);
        }
      } catch (error) {
        console.warn('Could not load extended images:', error);
        setExtendedImages([]);
      } finally {
        setLoadingExtended(false);
      }
    };

    if (entityId && showExtended) {
      loadExtendedImages();
    }
  }, [entityId, entityType, showExtended, maxImages]);
  // Handle gallery updates
  const handleGalleryUpdate = useCallback((newGallery) => {
    setLocalGallery(newGallery);
    if (onGalleryUpdate) {
      onGalleryUpdate(newGallery);
    }
  }, [onGalleryUpdate]);

  // Handle main image changes
  const handleMainImageChange = useCallback((imageData) => {
    if (onMainImageChange) {
      onMainImageChange(imageData);
    }
  }, [onMainImageChange]);

  // Open lightbox for image viewing
  const openLightbox = (image, index, isExtended = false) => {
    const imageList = isExtended ? extendedImages : localGallery;
    setSelectedImage({ ...image, index, imageList, isExtended });
    setShowLightbox(true);
  };

  // Close lightbox
  const closeLightbox = () => {
    setShowLightbox(false);
    setSelectedImage(null);
  };
  // Navigate in lightbox
  const navigateLightbox = (direction) => {
    if (!selectedImage) return;
    
    const currentIndex = selectedImage.index;
    const imageList = selectedImage.imageList;
    let newIndex;
    
    if (direction === 'next') {
      newIndex = currentIndex < imageList.length - 1 ? currentIndex + 1 : 0;
    } else {
      newIndex = currentIndex > 0 ? currentIndex - 1 : imageList.length - 1;
    }
    
    setSelectedImage({ 
      ...imageList[newIndex], 
      index: newIndex, 
      imageList, 
      isExtended: selectedImage.isExtended 
    });
  };

  // Handle gallery image upload (for form mode)
  const handleGalleryImageUpload = async (files) => {
    if (!formMode || !shouldShowManagement || !files || files.length === 0) return;

    setUploadingToGallery(true);
    setGalleryUploadProgress(0);

    try {
      const uploadPromises = Array.from(files).map(async (file, index) => {
        // 1. Upload image to directus_files
        const formData = new FormData();
        formData.append('image', file);
        
        try {
          const uploadResponse = await apiClient.post('/api/images/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });

          if (!uploadResponse.data.success || !uploadResponse.data.file?.id) {
            throw new Error('Upload failed');
          }

          // 2. Associate with entity if we have an ID
          if (entityId) {
            await apiClient.post(`/${entityType}/${entityId}/images`, {
              image_id: uploadResponse.data.file.id,
              title: file.name.replace(/\.[^/.]+$/, ''),
              description: ''
            });
            
            return {
              id: uploadResponse.data.file.id,
              url: `/api/files/${uploadResponse.data.file.id}`,
              filename: file.name,
              title: file.name.replace(/\.[^/.]+$/, ''),
              size: file.size,
              type: file.type,
              success: true,
              associated: true
            };
          } else {
            // Store for later association when entity is created
            return {
              id: uploadResponse.data.file.id,
              url: `/api/files/${uploadResponse.data.file.id}`,
              filename: file.name,
              title: file.name.replace(/\.[^/.]+$/, ''),
              size: file.size,
              type: file.type,
              success: true,
              pendingAssociation: true
            };
          }
        } catch (error) {
          console.error(`Failed to upload file ${file.name}:`, error);
          return { success: false, error: error.message };
        }
      });

      const results = await Promise.all(uploadPromises);
      setGalleryUploadProgress(100);

      // Add successful uploads to gallery
      const newImages = results.filter(result => result.success);
      const updatedGallery = [...localGallery, ...newImages];
      setLocalGallery(updatedGallery);
      
      if (onGalleryUpdate) {
        onGalleryUpdate(updatedGallery);
      }
      
      const associatedCount = newImages.filter(img => img.associated).length;
      const pendingCount = newImages.filter(img => img.pendingAssociation).length;
      
      console.log(`✅ Gallery images uploaded: ${newImages.length}, associated: ${associatedCount}, pending: ${pendingCount}`);
      
    } catch (error) {
      console.error('Error uploading to gallery:', error);
    } finally {
      setUploadingToGallery(false);
      setGalleryUploadProgress(0);
    }
  };

  // Handle delete from gallery (for form mode)
  const handleDeleteFromGallery = async (imageId) => {
    if (!formMode || !shouldShowManagement) return;

    try {
      await apiClient.delete(`/api/images/gallery/${imageId}`);
      const updatedGallery = localGallery.filter(img => img.id !== imageId);
      setLocalGallery(updatedGallery);
      
      if (onGalleryUpdate) {
        onGalleryUpdate(updatedGallery);
      }
      
      // If this was the selected profile image, reset selection
      if (selectedGalleryImage?.id === imageId && handleSwitchToUrl) {
        handleSwitchToUrl();
      }
      
      console.log('✅ Image deleted from gallery:', imageId);
    } catch (error) {
      console.error('❌ Failed to delete gallery image:', error);
    }
  };

  // Get image URL with fallback
  const getImageUrl = (image) => {
    if (image.image_url) return image.image_url;
    if (image.url) return image.url;
    if (image.src) return image.src;
    if (image.image_id) return `/api/files/${image.image_id}`;
    return null;
  };

  // Combine all images for display
  const allImages = [...localGallery, ...extendedImages];
  const hasImages = allImages.length > 0;
  const mainGalleryCount = localGallery.length;
  const extendedCount = extendedImages.length;

  // Don't render anything if no images and no management access
  if (!hasImages && !shouldShowManagement) {
    return null;
  }

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <i className="fas fa-images text-gray-500 text-sm"></i>
        <span className="text-sm text-gray-600">
          {allImages.length} {allImages.length === 1 ? 'imagine' : 'imagini'}
          {extendedCount > 0 && ` (${mainGalleryCount} principale, ${extendedCount} suplimentare)`}
        </span>
      </div>
    );
  }
  return (
    <>
      {/* Form Mode: Image Profile Section (replica from WorkGalleryTab) */}
      {formMode && shouldShowManagement && (
        <StandardCard className={className}>
          <h4 className={`font-medium text-gray-700 mb-2 flex items-center gap-1 ${labelSizeOverride || 'text-xs'}`}>
            <i className="fas fa-image text-gray-500"></i>
            Imagine principală
          </h4>
          
          <div className="flex gap-3 items-start">
            {/* Image preview */}
            <div className="relative w-20 h-28 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
              <img
                src={previewImage || '/images/profile-placeholder.jpg'}
                alt={`Imagine ${entityType}`}
                className={`w-full h-full object-cover transition-opacity duration-200 ${
                  previewImage === '/images/profile-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
                }`}
                onError={(e) => { e.target.src = '/images/profile-placeholder.jpg'; }}
              />
              {selectedGalleryImage && (
                <div className="absolute top-1 right-1 bg-blue-500 text-white rounded-full w-4 h-4 flex items-center justify-center">
                  <i className="fas fa-images text-xs"></i>
                </div>
              )}
            </div>
            
            <div className="flex-1">
              {/* URL input mode */}
              {imageSourceType === 'url' && (
                <div>
                  <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
                    URL imagine
                  </label>
                  <input
                    type="url"
                    name="image_url"
                    value={formData?.image_url || ''}
                    onChange={handleChange}
                    placeholder="https://example.com/image.jpg"
                    className={`w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 ${textSizeOverride || 'text-xs'}`}
                  />
                </div>
              )}
                
              {/* Gallery selection mode */}
              {imageSourceType === 'gallery' && (
                <div>
                  <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
                    Selectează din galerie
                  </label>
                  {selectedGalleryImage ? (
                    <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-md">
                      <i className="fas fa-check-circle text-green-600 text-xs"></i>
                      <span className="text-xs text-green-700 flex-1">
                        Imagine selectată din galerie
                      </span>
                      <button
                        type="button"
                        onClick={handleSwitchToUrl}
                        className="text-xs text-green-600 hover:text-green-800"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500 p-2 border border-dashed border-gray-300 rounded-md text-center">
                      Selectează o imagine din galeria de mai jos
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          
          {/* Source type toggle */}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setImageSourceType && setImageSourceType('url')}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                imageSourceType === 'url'
                  ? 'bg-blue-100 text-blue-700 border border-blue-300'
                  : 'bg-gray-100 text-gray-600 border border-gray-300 hover:bg-gray-200'
              }`}
            >
              <i className="fas fa-link mr-1"></i>
              URL
            </button>
            <button
              type="button"
              onClick={() => setImageSourceType && setImageSourceType('gallery')}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                imageSourceType === 'gallery'
                  ? 'bg-blue-100 text-blue-700 border border-blue-300'
                  : 'bg-gray-100 text-gray-600 border border-gray-300 hover:bg-gray-200'
              }`}
            >
              <i className="fas fa-images mr-1"></i>
              Galerie
            </button>
          </div>
        </StandardCard>
      )}

      {/* Upload Section (for form mode) */}
      {formMode && shouldShowManagement && (
        <StandardCard className={className}>
          <h4 className={`font-medium text-gray-700 mb-2 flex items-center gap-1 ${labelSizeOverride || 'text-xs'}`}>
            <i className="fas fa-cloud-upload-alt text-gray-500"></i>
            Încarcă imagini noi
          </h4>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 transition-colors">
            <input
              type="file"
              id="gallery-upload"
              multiple
              accept="image/*"
              onChange={(e) => handleGalleryImageUpload(e.target.files)}
              className="hidden"
              disabled={uploadingToGallery}
            />
            <label
              htmlFor="gallery-upload"
              className={`cursor-pointer flex flex-col items-center gap-2 ${
                uploadingToGallery ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <i className="fas fa-images text-2xl text-gray-400"></i>
              <div className="text-xs text-gray-600">
                <p className="font-medium">
                  {uploadingToGallery ? 'Se încarcă...' : 'Faceți clic pentru a selecta imagini'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Acceptă: JPG, PNG, GIF • Maxim 5MB per imagine • Multiple imagini
                </p>
              </div>
            </label>
            
            {uploadingToGallery && (
              <div className="mt-3">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${galleryUploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-600 mt-1">{galleryUploadProgress}% încărcat</p>
              </div>
            )}
          </div>
          
          {errors?.galleryUpload && (
            <div className="mt-2 text-red-600 text-xs flex items-center gap-1">
              <i className="fas fa-exclamation-circle"></i>
              <span>{errors.galleryUpload}</span>
            </div>
          )}
        </StandardCard>
      )}

      {/* Main Gallery Display */}
      {hasImages && (
        <StandardCard className={className}>
          {showTitle && (
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center justify-between">
              <span className="flex items-center">
                <i className="fas fa-images text-indigo-500 mr-2"></i>
                {formMode ? `Galerie imagini (${allImages.length})` : `Galerie imagini (${allImages.length})`}
              </span>
              {extendedCount > 0 && (
                <span className="text-xs text-gray-500">
                  {mainGalleryCount} principale • {extendedCount} suplimentare
                </span>
              )}
            </h3>
          )}
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">            {/* Main Gallery Images */}
            {localGallery.map((image, index) => (
              <div
                key={image.id || `main-${index}`}
                className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                onClick={() => formMode && imageSourceType === 'gallery' && handleSelectFromGallery ? handleSelectFromGallery(image) : openLightbox(image, index, false)}
              >
                <img
                  src={getImageUrl(image)}
                  alt={image.title || `Imagine ${index + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  loading="lazy"
                />
                
                {/* Overlay for gallery selection mode */}
                {formMode && imageSourceType === 'gallery' && (
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-center">
                      <i className="fas fa-hand-pointer text-white text-lg mb-1"></i>
                      <p className="text-white text-xs">Selectează</p>
                    </div>
                  </div>
                )}
                
                {/* Overlay for public view mode */}
                {!formMode && (
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                    <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                  </div>
                )}
                
                {/* Selected indicator for gallery selection mode */}
                {formMode && selectedGalleryImage?.id === image.id && (
                  <div className="absolute inset-0 border-2 border-green-500 bg-green-500 bg-opacity-20 rounded-lg">
                    <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                      <i className="fas fa-check text-xs"></i>
                    </div>
                  </div>
                )}
                
                {/* Image title overlay */}
                {image.title && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="truncate">{image.title}</p>
                  </div>
                )}
                
                {/* Main gallery indicator */}
                <div className="absolute top-2 left-2">
                  <span className="bg-indigo-500 text-white text-xs px-2 py-1 rounded-full">
                    {index + 1}
                  </span>
                </div>
                
                {/* Delete button for form mode */}
                {formMode && shouldShowManagement && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFromGallery(image.id);
                    }}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-600"
                    title="Șterge imagine"
                  >
                    <i className="fas fa-times text-xs"></i>
                  </button>
                )}
              </div>
            ))}
            
            {/* Extended Gallery Images (for institutions) */}
            {extendedImages.map((image, index) => (
              <div
                key={image.id || `ext-${index}`}
                className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-green-300 transition-colors cursor-pointer group"
                onClick={() => openLightbox(image, index, true)}
              >
                <img
                  src={getImageUrl(image)}
                  alt={image.title || `Imagine suplimentară ${index + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                  <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                </div>
                {image.title && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="truncate">{image.title}</p>
                  </div>
                )}
                {/* Extended gallery indicator */}
                <div className="absolute top-2 left-2">
                  <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                    +{index + 1}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Gallery Statistics */}
          {(mainGalleryCount > 0 || extendedCount > 0) && (
            <div className="mt-4 pt-4 border-t border-gray-200 text-center">
              <p className="text-xs text-gray-500">
                {mainGalleryCount > 0 && (
                  <span className="inline-flex items-center gap-1 mr-4">
                    <span className="w-3 h-3 bg-indigo-500 rounded-full"></span>
                    {mainGalleryCount} {mainGalleryCount === 1 ? 'imagine principală' : 'imagini principale'}
                  </span>
                )}
                {extendedCount > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    {extendedCount} {extendedCount === 1 ? 'imagine suplimentară' : 'imagini suplimentare'}
                  </span>
                )}
              </p>
            </div>
          )}
        </StandardCard>
      )}

      {/* Gallery Management Section - Only for admins/editors */}
      {shouldShowManagement && (
        <GalleryManager
          entityType={entityType}
          entityId={entityId}
          gallery={localGallery}
          currentMainImage={currentMainImage}
          onGalleryUpdate={handleGalleryUpdate}
          onMainImageChange={handleMainImageChange}
        />
      )}

      {/* Loading Extended Images */}
      {loadingExtended && showExtended && (
        <StandardCard>
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3 text-gray-500">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-500"></div>
              <span className="text-sm">Se încarcă imagini suplimentare...</span>
            </div>
          </div>
        </StandardCard>
      )}

      {/* Lightbox Modal */}
      {showLightbox && selectedImage && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-full w-full h-full flex items-center justify-center">
            {/* Close Button */}
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 z-60 text-white hover:text-gray-300 transition-colors bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
            >
              <i className="fas fa-times text-lg"></i>
            </button>

            {/* Navigation Buttons */}
            {selectedImage.imageList && selectedImage.imageList.length > 1 && (
              <>
                <button
                  onClick={() => navigateLightbox('prev')}
                  className="absolute left-4 z-60 text-white hover:text-gray-300 transition-colors bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
                >
                  <i className="fas fa-chevron-left text-lg"></i>
                </button>
                <button
                  onClick={() => navigateLightbox('next')}
                  className="absolute right-4 z-60 text-white hover:text-gray-300 transition-colors bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
                >
                  <i className="fas fa-chevron-right text-lg"></i>
                </button>
              </>
            )}

            {/* Main Image */}
            <div className="flex flex-col items-center justify-center max-w-full max-h-full">
              <img
                src={getImageUrl(selectedImage)}
                alt={selectedImage.title || `Imagine ${selectedImage.index + 1}`}
                className="max-w-full max-h-[80vh] object-contain rounded-lg"
              />

              {/* Image Info */}
              {(selectedImage.title || selectedImage.description) && (
                <div className="mt-4 text-center text-white max-w-2xl">
                  {selectedImage.title && (
                    <h4 className="text-lg font-medium mb-2">{selectedImage.title}</h4>
                  )}
                  {selectedImage.description && (
                    <p className="text-sm text-gray-300 mb-2">{selectedImage.description}</p>
                  )}
                  <p className="text-xs text-gray-400">
                    {selectedImage.index + 1} din {selectedImage.imageList?.length || 1}
                    {selectedImage.isExtended && (
                      <span className="ml-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs">
                        Suplimentară
                      </span>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UnifiedGallery;