// 🔥 VERSION 2.0 - TITLE/DESCRIPTION FILTERING - 29 Nov 2025 🔥
// 🔥 VERSION 2.1 - METADATA EDITING IN LIGHTBOX - 29 Nov 2025 🔥
import React, { useState, useEffect, useCallback } from 'react';
import { StandardCard } from '../common';
import { useAuth } from '../../context/AuthContext';
import GalleryManager from './GalleryManager';
import DeepZoomViewer from './DeepZoomViewer';
import apiClient from '../../services/apiClient';

/**
 * Helper function to check if a string looks like a UUID, hash, or technical filename
 * These should not be displayed as titles to users
 */
const isUselessTitle = (title) => {
  if (!title || typeof title !== 'string') return true;
  
  const trimmed = title.trim();
  if (!trimmed) return true;
  
  // UUID pattern (with or without hyphens)
  const uuidPattern = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
  if (uuidPattern.test(trimmed)) return true;
  
  // Hash-like patterns (32+ hex characters, possibly with _original suffix)
  const hashPattern = /^[0-9a-f]{32,}(_original)?$/i;
  if (hashPattern.test(trimmed.replace(/\.(jpg|jpeg|png|gif|tiff?|webp)$/i, ''))) return true;
  
  // Patterns like "6885bdf1b9c94507ac4e85d25a47f31c_original" or similar
  const technicalFilenamePattern = /^[0-9a-f]{20,}[_-]?(original|thumb|small|medium|large)?$/i;
  if (technicalFilenamePattern.test(trimmed.replace(/\.[^.]+$/, ''))) return true;
  
  return false;
};

/**
 * Helper function to check if a description is useless/placeholder
 */
const isUselessDescription = (description) => {
  if (!description || typeof description !== 'string') return true;
  
  const trimmed = description.trim().toLowerCase();
  if (!trimmed) return true;
  
  // Known placeholder descriptions
  const placeholders = [
    'imported from old database',
    'auto-mapped production image',
    'no description',
    'n/a',
    'null',
    'undefined'
  ];
  
  if (placeholders.includes(trimmed)) return true;
  
  return false;
};

/**
 * Get a clean title for display, returning null if useless
 * Also checks filename and name properties and filters them out if they look technical
 */
const getCleanTitle = (image) => {
  console.log('🔍 getCleanTitle called with:', { 
    title: image.title, 
    name: image.name, 
    filename: image.filename,
    id: image.id 
  });
  
  // Check title first
  if (image.title && !isUselessTitle(image.title)) {
    console.log('✅ Using title:', image.title);
    return image.title;
  }
  // Check name as fallback (but filter out technical names)
  if (image.name && !isUselessTitle(image.name)) {
    console.log('✅ Using name:', image.name);
    return image.name;
  }
  // Never use filename as title - it's always technical
  console.log('❌ No valid title found, returning null');
  return null;
};

/**
 * Get a clean description for display, returning null if useless
 */
const getCleanDescription = (image) => {
  if (image.description && !isUselessDescription(image.description)) {
    return image.description;
  }
  return null;
};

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
  const [showDeepZoom, setShowDeepZoom] = useState(false);
  const [deepZoomImage, setDeepZoomImage] = useState(null);
  // State for editing metadata in lightbox
  const [isEditingMetadata, setIsEditingMetadata] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingMetadata, setSavingMetadata] = useState(false);  const [editError, setEditError] = useState(null);
  const [editSuccess, setEditSuccess] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
    // State to track failed/broken images (e.g., placeholder images)
  const [failedImages, setFailedImages] = useState(new Set());

  // Handler for image load errors - hide broken/placeholder images
  const handleImageError = useCallback((imageId) => {
    console.log('⚠️ Image failed to load or is placeholder:', imageId);
    setFailedImages(prev => new Set([...prev, imageId]));
  }, []);

  // Handler for image load - detect placeholder images by their exact dimensions (400x300)
  const handleImageLoad = useCallback((e, imageId) => {
    const img = e.target;
    // Yellow placeholder is exactly 400x300 pixels
    if (img.naturalWidth === 400 && img.naturalHeight === 300) {
      console.log('⚠️ Detected placeholder image (400x300):', imageId);
      setFailedImages(prev => new Set([...prev, imageId]));
    }
  }, []);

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
      galleryDescriptions: gallery?.map(img => ({ id: img.id, title: img.title, description: img.description })) || [],
      localGalleryLength: localGallery?.length || 0,
      localGalleryImageIds: localGallery?.map(img => img.id) || [],
      formMode,
      showExtended,
      showManagement
    });
    
    // Always update when gallery prop changes - remove circular dependency on localGallery
    if (gallery && gallery.length >= 0) {
      console.log('🔄 UnifiedGallery - Updating localGallery for', entityType, entityId, 'from', localGallery?.length || 0, 'to', gallery?.length || 0, 'images');
      setLocalGallery(gallery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gallery, entityType, entityId]);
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
    }  }, [onMainImageChange]);

  // Open lightbox for image viewing
  const openLightbox = (image, index, isExtended = false) => {
    console.log('🔍 UnifiedGallery - Opening lightbox for image:', {
      id: image.id,
      title: image.title,
      description: image.description,
      url: image.url || image.image_url,
      index
    });
    const imageList = localGallery;
    setSelectedImage({ ...image, index, imageList, isExtended: false });
    setShowLightbox(true);
  };

  // Open DeepZoom viewer
  const openDeepZoom = (image) => {
    setDeepZoomImage(image);
    setShowDeepZoom(true);
  };

  // Close lightbox
  const closeLightbox = () => {
    setShowLightbox(false);
    setSelectedImage(null);
  };

  // Close DeepZoom viewer
  const closeDeepZoom = () => {
    setShowDeepZoom(false);
    setDeepZoomImage(null);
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
      isExtended: selectedImage.isExtended    });
  };

  // Open metadata edit mode in lightbox
  const openMetadataEdit = () => {
    if (selectedImage) {
      setEditTitle(selectedImage.title || '');
      setEditDescription(selectedImage.description || '');
      setIsEditingMetadata(true);
      setEditError(null);
      setEditSuccess(null);
    }
  };

  // Close metadata edit mode
  const closeMetadataEdit = () => {
    setIsEditingMetadata(false);
    setEditTitle('');
    setEditDescription('');
    setEditError(null);
    setEditSuccess(null);
  };

  // Save metadata changes
  const saveMetadata = async () => {
    if (!selectedImage) return;
    
    setSavingMetadata(true);
    setEditError(null);
    
    try {
      const itemIsVideo = isVideo(selectedImage);
      const endpoint = itemIsVideo 
        ? `/videos/gallery/${selectedImage.id}/metadata`
        : `/images/gallery/${selectedImage.id}/metadata`;
      
      console.log('💾 Saving metadata from lightbox:', { 
        id: selectedImage.id, 
        title: editTitle, 
        description: editDescription,
        isVideo: itemIsVideo 
      });
      
      const response = await apiClient.put(endpoint, {
        title: editTitle.trim() || null,
        description: editDescription.trim() || null
      });
      
      if (response.data.success) {
        // Update local gallery
        const updatedGallery = localGallery.map(item => {
          if (item.id === selectedImage.id) {
            return {
              ...item,
              title: editTitle.trim() || null,
              description: editDescription.trim() || null
            };
          }
          return item;
        });
        
        setLocalGallery(updatedGallery);
        if (onGalleryUpdate) {
          onGalleryUpdate(updatedGallery);
        }
        
        // Update selectedImage in lightbox
        setSelectedImage({
          ...selectedImage,
          title: editTitle.trim() || null,
          description: editDescription.trim() || null
        });
        
        setEditSuccess('Metadate salvate cu succes!');
        setTimeout(() => {
          setIsEditingMetadata(false);
          setEditSuccess(null);
        }, 1500);
      }
    } catch (err) {
      console.error('❌ Error saving metadata from lightbox:', err);
      setEditError(err.response?.data?.error || 'Eroare la salvarea metadatelor');
    } finally {
      setSavingMetadata(false);
    }
  };
  
  // Upload functionality is now integrated into GalleryManager component
  // Delete functionality is also handled by GalleryManager

  // Get image URL with fallback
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
  };  // Combine all images for display - exclude failed/placeholder images
  const allImages = localGallery.filter(item => !failedImages.has(item.id));
  const hasImages = allImages.length > 0;
  const mainGalleryCount = allImages.length;
  const extendedCount = 0; // No extended images  // Helper function to determine if item is video
  const isVideo = (item) => {
    return item.type === 'video' || item.platform || item.thumbnail_url || item.video_id;
  };

  // Delete an item (image or video)
  const handleDeleteItem = async (item) => {
    if (!canManageContent || !canManageContent()) return;
    
    const itemIsVideo = isVideo(item);
    const confirmMessage = itemIsVideo 
      ? 'Sunteți sigur că doriți să ștergeți acest video?' 
      : 'Sunteți sigur că doriți să ștergeți această imagine?';
    
    if (!window.confirm(confirmMessage)) return;
    
    setDeletingItem(item.id);
    
    try {
      const endpoint = itemIsVideo 
        ? `/videos/${item.id}`
        : `/images/gallery/${item.id}`;
      
      await apiClient.delete(endpoint);
      
      const updatedGallery = localGallery.filter(i => i.id !== item.id);
      setLocalGallery(updatedGallery);
      if (onGalleryUpdate) {
        onGalleryUpdate(updatedGallery);
      }
      
      setEditSuccess(itemIsVideo ? 'Video șters cu succes!' : 'Imagine ștearsă cu succes!');
      setTimeout(() => setEditSuccess(null), 3000);
    } catch (error) {
      console.error('Delete error:', error);
      setEditError('Eroare la ștergere. Vă rugăm încercați din nou.');
      setTimeout(() => setEditError(null), 5000);
    } finally {
      setDeletingItem(null);
    }
  };
  
  // Helper function to check if video is local (uploaded file)
  const isLocalVideo = (video) => {
    return video.platform === 'local' || (video.url && video.url.startsWith('/uploads/videos/'));
  };
  
  // 🔧 Helper function to get video thumbnail URL
  const getVideoThumbnail = (video) => {
    // If thumbnail_url exists, use it
    if (video.thumbnail_url) return video.thumbnail_url;
    
    // Generate YouTube thumbnail from video_id
    if (video.video_id) {
      // If platform is youtube or not specified, assume it's YouTube
      if (!video.platform || video.platform === 'youtube' || video.platform === 'other') {
        return `https://img.youtube.com/vi/${video.video_id}/hqdefault.jpg`;
      }
    }
    
    // Try to extract from URL
    if (video.url) {
      const url = video.url.toLowerCase();
      if (url.includes('youtube.com') || url.includes('youtu.be')) {
        const videoId = video.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)?.[1];
        if (videoId) {
          return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        }
      }
    }
    
    return null;
  };
    // Helper function to get video embed URL
  const getVideoEmbedUrl = (video) => {
    // For local videos, return the direct URL
    if (isLocalVideo(video)) {
      return video.url;
    }
    
    // 🔧 FIX: Check for video_id first (for YouTube videos stored with just the ID)
    if (video.video_id) {
      // If platform is youtube or not specified, assume it's YouTube
      if (!video.platform || video.platform === 'youtube' || video.platform === 'other') {
        return `https://www.youtube.com/embed/${video.video_id}`;
      }
      // If platform is vimeo
      if (video.platform === 'vimeo') {
        return `https://player.vimeo.com/video/${video.video_id}`;
      }
    }
    
    if (!video.url) return null;
    
    const url = video.url.toLowerCase();
    
    // YouTube
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const videoId = video.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)?.[1];
      return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
    }
    
    // Vimeo
    if (url.includes('vimeo.com')) {
      const videoId = video.url.match(/vimeo\.com\/(\d+)/)?.[1];
      return videoId ? `https://player.vimeo.com/video/${videoId}` : null;
    }
    
    // Dailymotion
    if (url.includes('dailymotion.com')) {
      const videoId = video.url.match(/dailymotion\.com\/video\/([^_\s]+)/)?.[1];
      return videoId ? `https://www.dailymotion.com/embed/video/${videoId}` : null;
    }
    
    return video.url;
  };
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
        <StandardCard className={className}>          {console.log('✅ UnifiedGallery - Rendering main gallery with', mainGalleryCount, 'images', 'formMode:', formMode)}          {showTitle && (            <h3 className="text-base font-semibold text-gray-700 mb-3 flex items-start justify-between">
              <span className="flex items-center">                <i className="fas fa-images text-indigo-500 mr-2"></i>
                Galerie ({allImages.length})
              </span>
            </h3>          )}

          {/* Success/Error messages for delete operations */}
          {editSuccess && (
            <div className="mb-3 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg flex items-center text-sm">
              <i className="fas fa-check-circle mr-2"></i>
              <span>{editSuccess}</span>
            </div>
          )}
          {editError && (
            <div className="mb-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg flex items-center text-sm">
              <i className="fas fa-exclamation-circle mr-2"></i>
              <span>{editError}</span>
            </div>
          )}

          <div className={`grid gap-2 ${compact
              ? 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12' 
              : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8'}`}>            {/* Main Gallery Images and Videos - allImages already excludes failed/placeholder images */}
            {allImages.map((item, index) => {
              const itemIsVideo = isVideo(item);
              
              return (
              <div
                key={item.id || `main-${index}`}
                className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                onClick={() => {
                  // In form mode with gallery selection, select the image for profile (videos not selectable)
                  if (formMode && imageSourceType === 'gallery' && handleSelectFromGallery && !itemIsVideo) {
                    handleSelectFromGallery(item);
                  }
                  // In non-form mode, open lightbox
                  else if (!formMode) {
                    openLightbox(item, index, false);
                  }
                  // In form mode without gallery selection active, just show lightbox
                  else {
                    openLightbox(item, index, false);
                  }
                }}              >                {itemIsVideo ? (
                  // Video thumbnail with play icon
                  <>
                    {getVideoThumbnail(item) ? (
                      <img
                        src={getVideoThumbnail(item)}
                        alt={getCleanTitle(item) || `Video ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                      />
                    ) : (
                      // Placeholder for local videos without thumbnail
                      <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center">
                        <i className="fas fa-film text-4xl text-gray-500"></i>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                      <div className="bg-white bg-opacity-90 rounded-full w-16 h-16 flex items-center justify-center group-hover:bg-opacity-100 transition-all duration-200">
                        <i className="fas fa-play text-indigo-600 text-2xl ml-1"></i>
                      </div>
                    </div>
                    {item.platform && (
                      <div className="absolute top-2 left-2 bg-black bg-opacity-75 text-white px-2 py-1 rounded text-xs">
                        <i className={`${item.platform === 'youtube' ? 'fab fa-youtube' : item.platform === 'vimeo' ? 'fab fa-vimeo' : item.platform === 'local' ? 'fas fa-file-video' : 'fas fa-video'} mr-1`}></i>
                        {item.platform === 'local' ? 'Local' : item.platform.charAt(0).toUpperCase() + item.platform.slice(1)}
                      </div>
                    )}
                  </>                ) : (                  // Regular image with error handling for broken/placeholder images
                  <img
                    src={getImageUrl(item)}
                    alt={getCleanTitle(item) || `Imagine ${index + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                    onError={(e) => {
                      // Hide broken images by marking them as failed
                      console.log('⚠️ Image load error for:', item.id, getImageUrl(item));
                      handleImageError(item.id);
                    }}
                    onLoad={(e) => handleImageLoad(e, item.id)}
                  />
                )}

                {/* DeepZoom button - visible on hover for non-form mode, images only */}
                {!formMode && !itemIsVideo && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openDeepZoom(item);
                    }}
                    className="absolute bottom-2 right-2 bg-indigo-600 text-white rounded-lg px-2 py-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-indigo-700 z-10 flex items-center gap-1"
                    title="Vizualizare avansată DeepZoom"
                  >
                    <i className="fas fa-search-plus"></i>
                    <span>DeepZoom</span>
                  </button>
                )}
                {/* Overlay for gallery selection mode (images only) */}
                {formMode && imageSourceType === 'gallery' && !itemIsVideo && (
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-center">
                      <i className="fas fa-hand-pointer text-white text-lg mb-1"></i>
                      <p className="text-white text-xs">Selectează</p>
                    </div>
                  </div>                )}
                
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
                {formMode && selectedGalleryImage?.id === item.id && !itemIsVideo && (
                  <div className="absolute inset-0 border-2 border-green-500 bg-green-500 bg-opacity-20 rounded-lg">
                    <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                      <i className="fas fa-check text-xs"></i>
                    </div>
                  </div>
                )}
                
                {/* Item title overlay */}
                {item.title && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="truncate">{item.title}</p>
                  </div>
                )}
                  {/* Main gallery indicator */}
                <div className="absolute top-2 left-2">
                  <span className="bg-indigo-500 text-white text-xs px-2 py-1 rounded-full">
                    {index + 1}
                  </span>
                </div>

                {/* Edit and Delete buttons - visible on hover for admins/editors or in formMode */}
                {(shouldShowManagement || formMode) && (
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
                    {/* Edit button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openLightbox(item, index, false);
                        // Will open in edit mode via lightbox
                        setTimeout(() => openMetadataEdit(), 100);
                      }}
                      className="bg-yellow-500 hover:bg-yellow-600 text-white rounded-full w-7 h-7 flex items-center justify-center shadow-lg transition-colors"
                      title="Editează titlu și descriere"
                    >
                      <i className="fas fa-edit text-xs"></i>
                    </button>
                    {/* Delete button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteItem(item);
                      }}
                      disabled={deletingItem === item.id}
                      className={`${deletingItem === item.id ? 'bg-gray-400' : 'bg-red-500 hover:bg-red-600'} text-white rounded-full w-7 h-7 flex items-center justify-center shadow-lg transition-colors`}
                      title={itemIsVideo ? 'Șterge video' : 'Șterge imagine'}
                    >
                      {deletingItem === item.id ? (
                        <i className="fas fa-spinner fa-spin text-xs"></i>
                      ) : (
                        <i className="fas fa-trash text-xs"></i>
                      )}
                    </button>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        </StandardCard>
      )}{/* Gallery Management Section - Show for admins/editors OR in form mode */}      {(shouldShowManagement || formMode) && (        <GalleryManager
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
          handleChange={handleChange}          errors={errors}
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}        />      )}      {/* Lightbox Modal */}
      {showLightbox && selectedImage && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-full w-full h-full flex items-center justify-center">            {/* Close Button */}
            <button
              onClick={() => {
                closeMetadataEdit();
                closeLightbox();
              }}
              className="absolute top-4 right-4 z-60 text-white hover:text-gray-300 transition-colors bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
            >
              <i className="fas fa-times text-lg"></i>
            </button>

            {/* Edit Metadata Button - Only for admins/editors */}
            {canManageContent && canManageContent() && !isEditingMetadata && (
              <button
                onClick={openMetadataEdit}
                className="absolute top-4 right-16 z-60 text-white hover:text-yellow-400 transition-colors bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
                title="Editează titlu și descriere"
              >
                <i className="fas fa-edit text-lg"></i>
              </button>
            )}

            {/* DeepZoom Button - Only for images */}
            {!isVideo(selectedImage) && !isEditingMetadata && (
              <button
                onClick={() => {
                  closeLightbox();
                  openDeepZoom(selectedImage);
                }}
                className={`absolute top-4 z-60 text-white hover:text-indigo-400 transition-colors bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center ${canManageContent && canManageContent() ? 'right-28' : 'right-16'}`}
                title="Vizualizare avansată (DeepZoom)"
              >
                <i className="fas fa-search-plus text-lg"></i>
              </button>
            )}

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
            )}            {/* Main Content - Image or Video */}
            <div className="flex flex-col items-center justify-center w-full max-h-full">
              {isVideo(selectedImage) ? (
                // Video Player - using fixed width for proper aspect ratio calculation
                <div 
                  className="bg-black rounded-lg overflow-hidden"
                  style={{ 
                    position: 'relative', 
                    width: 'min(896px, 90vw)', /* max-w-4xl = 896px, but also limit to 90% viewport */
                    paddingBottom: 'min(504px, 50.625vw)', /* 56.25% of width for 16:9 */
                    height: 0
                  }}
                >
                  {isLocalVideo(selectedImage) ? (
                    // Local video - use HTML5 video tag
                    <video
                      src={selectedImage.url}
                      title={getCleanTitle(selectedImage) || 'Video'}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%'
                      }}
                      controls
                      autoPlay
                    >
                      Browserul dvs. nu suportă redarea video.
                    </video>
                  ) : (
                    // External video - use iframe embed
                    <iframe
                      src={getVideoEmbedUrl(selectedImage)}
                      title={getCleanTitle(selectedImage) || 'Video'}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%'
                      }}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )}
                </div>
              ) : (
                // Image
                <img
                  src={getImageUrl(selectedImage)}
                  alt={getCleanTitle(selectedImage) || `Imagine ${selectedImage.index + 1}`}
                  className="max-w-full max-h-[80vh] object-contain rounded-lg"
                />
              )}              {/* Content Info - Using clean title/description (filters out UUIDs, hashes, placeholders) */}
              {isEditingMetadata ? (
                /* Metadata Edit Panel */
                <div className="mt-4 bg-gray-800 rounded-lg p-4 w-full max-w-lg">
                  <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                    <i className="fas fa-edit text-yellow-400"></i>
                    Editare metadate
                  </h4>
                  
                  {editError && (
                    <div className="mb-3 bg-red-900 border border-red-700 text-red-200 px-3 py-2 rounded text-sm">
                      <i className="fas fa-exclamation-circle mr-2"></i>
                      {editError}
                    </div>
                  )}
                  
                  {editSuccess && (
                    <div className="mb-3 bg-green-900 border border-green-700 text-green-200 px-3 py-2 rounded text-sm">
                      <i className="fas fa-check-circle mr-2"></i>
                      {editSuccess}
                    </div>
                  )}
                  
                  <div className="mb-3">
                    <label className="block text-gray-300 text-sm mb-1">Titlu</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Introduceți un titlu..."
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      disabled={savingMetadata}
                    />
                  </div>
                  
                  <div className="mb-4">
                    <label className="block text-gray-300 text-sm mb-1">Descriere</label>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Introduceți o descriere..."
                      rows={3}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                      disabled={savingMetadata}
                    />
                  </div>
                  
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={closeMetadataEdit}
                      className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-500 transition-colors text-sm"
                      disabled={savingMetadata}
                    >
                      Anulează
                    </button>
                    <button
                      onClick={saveMetadata}
                      className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-500 transition-colors text-sm flex items-center gap-2"
                      disabled={savingMetadata}
                    >
                      {savingMetadata ? (
                        <>
                          <i className="fas fa-spinner fa-spin"></i>
                          Se salvează...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-save"></i>
                          Salvează
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                /* Normal Content Info Display */
                (() => {
                  const cleanTitle = getCleanTitle(selectedImage);
                  const cleanDescription = getCleanDescription(selectedImage);
                  return (
                    <div className="mt-4 text-center text-white max-w-2xl">
                      {cleanTitle && (
                        <h4 className="text-lg font-medium mb-2">{cleanTitle}</h4>
                      )}
                      {cleanDescription && (
                        <p className="text-sm text-gray-300 mb-2">{cleanDescription}</p>
                      )}
                      <p className="text-xs text-gray-400">
                        {selectedImage.index + 1} din {selectedImage.imageList?.length || 1}
                        {selectedImage.isExtended && (
                          <span className="ml-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs">
                            Suplimentară
                          </span>
                        )}
                        {isVideo(selectedImage) && selectedImage.platform && (
                          <span className="ml-2 bg-blue-500 text-white px-2 py-1 rounded-full text-xs">
                            <i className={`${selectedImage.platform === 'youtube' ? 'fab fa-youtube' : selectedImage.platform === 'vimeo' ? 'fab fa-vimeo' : selectedImage.platform === 'local' ? 'fas fa-file-video' : 'fas fa-video'} mr-1`}></i>
                            {selectedImage.platform === 'local' ? 'Video Local' : selectedImage.platform.charAt(0).toUpperCase() + selectedImage.platform.slice(1)}
                          </span>
                        )}
                      </p>
                      
                      {/* Edit hint for admins */}
                      {canManageContent && canManageContent() && !cleanTitle && !cleanDescription && (
                        <p className="text-xs text-gray-500 mt-2">
                          <i className="fas fa-info-circle mr-1"></i>
                          Apasă pe <i className="fas fa-edit"></i> pentru a adăuga titlu și descriere
                        </p>
                      )}
                    </div>
                  );
                })()
              )}
            </div>          </div>
        </div>
      )}

      {/* DeepZoom Viewer Modal */}
      {showDeepZoom && deepZoomImage && (
        <DeepZoomViewer
          image={deepZoomImage}
          onClose={closeDeepZoom}
        />
      )}
    </>
  );
};

export default UnifiedGallery;