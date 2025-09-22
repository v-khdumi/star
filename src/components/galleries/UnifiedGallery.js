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
  labelSizeOverride = null,
  
  // Internal state for communication between UnifiedGallery and GalleryManager
  onAddImagesClick = null,
  setOnAddImagesClick = null
}) => {  const { canManageContent } = useAuth();  const [localGallery, setLocalGallery] = useState(gallery);  const [selectedImage, setSelectedImage] = useState(null);
  const [showLightbox, setShowLightbox] = useState(false);
  
  // State for communication with GalleryManager
  const [addImagesHandler, setAddImagesHandler] = useState(null);

  // Determine if management section should be shown
  const shouldShowManagement = 
    showManagement === 'always' || 
    (showManagement === 'auto' && canManageContent && canManageContent());  // Update local gallery when prop changes
  useEffect(() => {
    console.log('🖼️ UnifiedGallery - Gallery prop changed for', entityType, entityId, ':', {
      entityType,
      entityId,
      galleryLength: gallery?.length || 0,
      galleryImageIds: gallery?.map(img => img.id) || [],
      localGalleryLength: localGallery?.length || 0,
      localGalleryImageIds: localGallery?.map(img => img.id) || [],
      formMode,
      showExtended,
      showManagement
    });
    
    if (JSON.stringify(gallery) !== JSON.stringify(localGallery)) {
      console.log('🔄 UnifiedGallery - Updating localGallery for', entityType, entityId, 'from', localGallery?.length || 0, 'to', gallery?.length || 0, 'images');
      setLocalGallery(gallery);
    } else {
      console.log('🔄 UnifiedGallery - No change in gallery for', entityType, entityId);
    }
  }, [gallery, localGallery, entityType, entityId, formMode, showExtended, showManagement]);
  // Extended images functionality disabled
  // useEffect(() => {
  //   const loadExtendedImages = async () => {
  //     if (!showExtended || entityType !== 'institution') return;
  //     
  //     try {
  //       setLoadingExtended(true);
  //       const endpoint = `/integrated/institutions/${entityId}/additional-images`;
  //       const response = await apiClient.get(endpoint, {
  //         params: { limit: maxImages }
  //       });
  //       
  //       if (response.data?.success && Array.isArray(response.data.data)) {
  //         setExtendedImages(response.data.data);
  //       } else if (Array.isArray(response.data)) {
  //         setExtendedImages(response.data);
  //       }
  //     } catch (error) {
  //       console.warn('Could not load extended images:', error);
  //       setExtendedImages([]);
  //     } finally {
  //       setLoadingExtended(false);
  //     }
  //   };

  //   if (entityId && showExtended) {
  //     loadExtendedImages();
  //   }
  // }, [entityId, entityType, showExtended, maxImages]);  // Handle gallery updates
  const handleGalleryUpdate = useCallback((newGallery) => {
    console.log('🔄 UnifiedGallery handleGalleryUpdate called for', entityType, entityId, ':', {
      newGalleryLength: newGallery?.length || 0,
      newGalleryImageIds: newGallery?.map(img => img.id) || []
    });
    setLocalGallery(newGallery);
    if (onGalleryUpdate) {
      onGalleryUpdate(newGallery);
    }
  }, [onGalleryUpdate, entityType, entityId]);

  // Handle main image changes
  const handleMainImageChange = useCallback((imageData) => {
    if (onMainImageChange) {
      onMainImageChange(imageData);
    }
  }, [onMainImageChange]);
  // Open lightbox for image viewing
  const openLightbox = (image, index, isExtended = false) => {
    const imageList = localGallery;
    setSelectedImage({ ...image, index, imageList, isExtended: false });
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
  // Upload functionality is now integrated into GalleryManager component

  // Handle delete from gallery (for form mode)
  const handleDeleteFromGallery = async (imageId) => {
    if (!formMode || !shouldShowManagement) return;    try {
      await apiClient.delete(`/images/gallery/${imageId}`);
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
  };  // Get image URL with fallback
  const getImageUrl = (image) => {
    let url = null;
    if (image.image_url) url = image.image_url;
    else if (image.url) url = image.url;
    else if (image.src) url = image.src;
    else if (image.image_id) url = `/api/files/${image.image_id}`;
    
    console.log('🖼️ UnifiedGallery getImageUrl DEBUG:', { 
      entityType, 
      entityId, 
      image: { id: image.id, image_url: image.image_url, url: image.url, src: image.src, image_id: image.image_id }, 
      finalUrl: url 
    });
    return url;
  };// Combine all images for display - no extended images
  const allImages = [...localGallery];
  const hasImages = allImages.length > 0;
  const mainGalleryCount = localGallery.length;
  const extendedCount = 0; // No extended images
    console.log('🔍 UnifiedGallery - Display variables:', {
    localGallery: localGallery,
    allImages: allImages,
    hasImages,
    mainGalleryCount,
    extendedCount,
    formMode,
    shouldShowManagement,
    'formMode && !hasImages': formMode && !hasImages,
    '!hasImages && !shouldShowManagement': !hasImages && !shouldShowManagement
  });
  // Don't render anything if no images and no management access
  // EXCEPT in form mode where we always want to show the gallery (even if empty)
  if (!hasImages && !shouldShowManagement && !formMode) {
    console.log('⚠️ UnifiedGallery - Not rendering: no images and no management access and not in form mode');
    return null;
  }
  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <i className="fas fa-images text-gray-500 text-sm"></i>
        <span className="text-sm text-gray-600">
          {allImages.length} {allImages.length === 1 ? 'imagine' : 'imagini'}
        </span>
      </div>
    );
  }return (
    <>{/* Upload functionality is now integrated into GalleryManager */}      {/* Main Gallery Display - Show when there are images OR in form mode */}
      {(hasImages || formMode) && (
        <StandardCard className={className}>
          {console.log('✅ UnifiedGallery - Rendering main gallery with', mainGalleryCount, 'images', 'formMode:', formMode)}
          {showTitle && (            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center justify-between">
              <span className="flex items-center">                <i className="fas fa-images text-indigo-500 mr-2"></i>
                Galerie imagini ({allImages.length})
              </span>
            </h3>
          )}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">            {/* Main Gallery Images */}
            {localGallery.map((image, index) => (              <div
                key={image.id || `main-${index}`}
                className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                onClick={() => {
                  // In form mode with gallery selection, select the image for profile
                  if (formMode && imageSourceType === 'gallery' && handleSelectFromGallery) {
                    handleSelectFromGallery(image);
                  }
                  // In non-form mode, open lightbox
                  else if (!formMode) {
                    openLightbox(image, index, false);
                  }
                  // In form mode without gallery selection active, just show lightbox
                  else {
                    openLightbox(image, index, false);
                  }
                }}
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
                
                {/* Overlay for form mode (non-selection) */}
                {formMode && imageSourceType !== 'gallery' && (
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                    <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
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
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFromGallery(image.id);
                      }}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-600 z-10"
                      title="Șterge imagine"
                    >
                      <i className="fas fa-times text-xs"></i>
                    </button>
                    
                    {/* Profile selection button for form mode */}
                    {handleSelectFromGallery && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectFromGallery(image);
                        }}
                        className="absolute top-2 right-10 bg-green-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-green-600 z-10"
                        title="Selectează ca imagine de profil"
                      >
                        <i className="fas fa-user text-xs"></i>
                      </button>
                    )}
                  </>                )}
              </div>            ))}            {/* Add Images Tile - Always show in form mode */}
            {formMode && (
              <div
                className="relative aspect-square rounded-lg border-2 border-dashed border-gray-300 hover:border-indigo-400 transition-all duration-200 cursor-pointer flex items-center justify-center bg-gray-50 hover:bg-gray-100"
                onClick={() => {
                  // Call the handler provided by GalleryManager
                  if (addImagesHandler) {
                    addImagesHandler();
                  }
                }}
              >
                <div className="text-center text-gray-500 hover:text-indigo-600">
                  <i className="fas fa-plus text-2xl mb-2"></i>
                  <p className="text-sm font-medium">Adaugă imagini</p>
                </div>
              </div>
            )}
          </div>
        </StandardCard>
      )}      {/* Gallery Management Section - Show for admins/editors OR in form mode */}      {(shouldShowManagement || formMode) && (        <GalleryManager
          entityType={entityType}
          entityId={entityId}
          gallery={localGallery}
          currentMainImage={currentMainImage}
          onGalleryUpdate={handleGalleryUpdate}
          onMainImageChange={handleMainImageChange}
          formMode={formMode}
          showMainImageSelector={formMode}
          imageSourceType={imageSourceType}
          setImageSourceType={setImageSourceType}
          selectedGalleryImage={selectedGalleryImage}
          handleSelectFromGallery={handleSelectFromGallery}
          handleSwitchToUrl={handleSwitchToUrl}
          previewImage={previewImage}
          formData={formData}
          handleChange={handleChange}
          errors={errors}
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          setAddImagesHandler={setAddImagesHandler}
        />      )}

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