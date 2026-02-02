import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { StandardCard, StandardButton } from '../common';
import apiClient from '../../services/apiClient';
import externalImageService from '../../services/externalImageService';
import FileUpload from '../common/FileUpload';
import VideoUrlInput from '../common/VideoUrlInput';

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
  labelSizeOverride = null
}) => {  
  const { canManageContent } = useAuth();
  const [localGallery, setLocalGallery] = useState(gallery);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadType, setUploadType] = useState('image'); // 'image' or 'video'
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // NEW: State pentru editarea metadatelor
  const [editingItem, setEditingItem] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);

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

        // Upload image using the correct endpoint format
        const formData = new FormData();
        formData.append('images', file); // Note: 'images' plural to match FileUpload component
        
        try {
          const uploadResponse = await apiClient.post(
            `/images/upload/${entityType}/${entityId}`, 
            formData, 
            {
              headers: { 'Content-Type': 'multipart/form-data' },
              onUploadProgress: (progressEvent) => {
                const fileProgress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                const totalProgress = Math.round(((i + fileProgress / 100) / files.length) * 100);
                setUploadProgress(totalProgress);
              }
            }
          );

          if (uploadResponse.data.success) {
            // Backend already handles association automatically
            console.log('✅ Upload successful:', uploadResponse.data);
            
            const uploadedFiles = Array.isArray(uploadResponse.data.files) 
              ? uploadResponse.data.files 
              : [uploadResponse.data.file];
            
            uploadedFiles.forEach(file => {
              uploadedImages.push({
                id: file.id,
                url: file.url,
                title: file.title || file.filename?.replace(/\.[^/.]+$/, ''),
                filename: file.filename,
                size: file.size
              });
            });
          }
        } catch (uploadError) {
          console.error(`Error uploading ${file.name}:`, uploadError);
          setError(`Eroare la încărcarea fișierului ${file.name}`);
        }
      }

      // Update gallery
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
  };

  // Helper to check if an item is a video
  const isVideo = (item) => {
    return item.type === 'video' || 
           item.platform || 
           item.video_id || 
           (item.url && (item.url.includes('youtube') || item.url.includes('vimeo') || item.url.includes('dailymotion')));
  };

  // Get video thumbnail URL
  const getVideoThumbnail = (video) => {
    if (video.thumbnail_url) return video.thumbnail_url;
    if (video.video_id) {
      // YouTube thumbnail
      return `https://img.youtube.com/vi/${video.video_id}/mqdefault.jpg`;
    }
    if (video.url) {
      // Try to extract video ID from URL
      const youtubeMatch = video.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
      if (youtubeMatch) {
        return `https://img.youtube.com/vi/${youtubeMatch[1]}/mqdefault.jpg`;
      }
    }
    return '/images/video-placeholder.jpg';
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

  // Handle deleting a video
  const handleDeleteVideo = async (videoId) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sunteți sigur că doriți să ștergeți acest video?')) return;

    try {
      await apiClient.delete(`/videos/${videoId}`);
      
      const updatedGallery = localGallery.filter(item => item.id !== videoId);
      setLocalGallery(updatedGallery);
      onGalleryUpdate(updatedGallery);
      
      setSuccess('Video șters cu succes!');
    } catch (error) {
      console.error('Delete video error:', error);
      setError('Eroare la ștergerea video-ului. Vă rugăm încercați din nou.');
    }
  };

  // Handle deleting an item (image or video)
  const handleDeleteItem = async (item) => {
    if (isVideo(item)) {
      await handleDeleteVideo(item.id);
    } else {
      await handleDeleteImage(item.id);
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

  // Handle opening edit modal
  const handleOpenEditModal = (item) => {
    setEditingItem(item);
    setEditTitle(item.title || '');
    setEditDescription(item.description || '');
  };

  // Handle saving metadata
  const handleSaveMetadata = async () => {
    if (!editingItem || !canManageContent()) return;
    
    setSaving(true);
    setError(null);
    
    try {
      const isVideo = editingItem.type === 'video' || editingItem.platform;
      const endpoint = isVideo 
        ? `/videos/gallery/${editingItem.id}/metadata`
        : `/images/gallery/${editingItem.id}/metadata`;
      
      console.log('💾 Saving metadata:', { 
        id: editingItem.id, 
        title: editTitle, 
        description: editDescription,
        isVideo 
      });
      
      const response = await apiClient.put(endpoint, {
        title: editTitle.trim() || null,
        description: editDescription.trim() || null
      });
      
      if (response.data.success) {
        // Update local gallery with new metadata
        const updatedGallery = localGallery.map(item => {
          if (item.id === editingItem.id) {
            return {
              ...item,
              title: editTitle.trim() || null,
              description: editDescription.trim() || null
            };
          }
          return item;
        });
        
        setLocalGallery(updatedGallery);
        onGalleryUpdate(updatedGallery);
        
        setSuccess('Metadate actualizate cu succes!');
        setEditingItem(null);
        setEditTitle('');
        setEditDescription('');
      }
    } catch (err) {
      console.error('❌ Error saving metadata:', err);
      setError(err.response?.data?.error || 'Eroare la salvarea metadatelor');
    } finally {
      setSaving(false);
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

        {/* Quick Upload Buttons in Form Mode */}
        <div className="mb-4 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <i className="fas fa-cloud-upload-alt text-indigo-600"></i>
            Adaugă conținut multimedia
          </h4>
          <div className="flex flex-wrap gap-3">
            <StandardButton
              onClick={() => {
                setUploadType('image');
                setShowUploadModal(true);
              }}
              variant="secondary"
              size="sm"
              icon="fas fa-image"
            >
              Încarcă imagini
            </StandardButton>
            <StandardButton
              onClick={() => {
                setUploadType('video');
                setShowUploadModal(true);
              }}
              variant="secondary"
              size="sm"
              icon="fas fa-video"
            >
              Adaugă video (YouTube, Vimeo)
            </StandardButton>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            <i className="fas fa-info-circle mr-1"></i>
            Pentru video-uri, introduceți URL-ul de pe YouTube, Vimeo sau altă platformă
          </p>
        </div>        {/* Upload Modal - Supports both images and videos */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {uploadType === 'video' ? 'Adaugă video' : 'Încarcă imagini noi'}
                  </h3>
                  <button
                    onClick={() => setShowUploadModal(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                    disabled={uploading}
                  >
                    <i className="fas fa-times text-xl"></i>
                  </button>
                </div>
              </div>              <div className="p-6">
                {uploadType === 'video' ? (
                  /* Video URL Input */
                  <VideoUrlInput
                    entityType={entityType}
                    entityId={entityId}
                    onVideoAdded={async (videoData) => {
                      setUploading(true);
                      try {
                        const response = await apiClient.post(
                          `/videos/upload/${entityType}/${entityId}`,
                          videoData
                        );
                        
                        if (response.data.success) {
                          const newVideo = {
                            id: response.data.video.id,
                            url: response.data.video.url,
                            title: response.data.video.title,
                            description: response.data.video.description,
                            platform: response.data.video.platform,
                            thumbnail_url: response.data.video.thumbnail_url,
                            type: 'video'
                          };
                          
                          const updatedGallery = [...localGallery, newVideo];
                          setLocalGallery(updatedGallery);
                          onGalleryUpdate(updatedGallery);
                          
                          setSuccess('Video adăugat cu succes!');
                          setShowUploadModal(false);
                        }
                      } catch (error) {
                        console.error('❌ Video upload error:', error);
                        setError(error.response?.data?.error || 'Eroare la adăugarea video-ului');
                      } finally {
                        setUploading(false);
                      }
                    }}
                    onVideoFileUpload={async (fileData, onProgress) => {
                      setUploading(true);
                      setUploadProgress(0);
                      try {
                        const formData = new FormData();
                        formData.append('video', fileData.file);
                        formData.append('title', fileData.title || '');
                        formData.append('description', fileData.description || '');
                        
                        const response = await apiClient.post(
                          `/videos/file/${entityType}/${entityId}`,
                          formData,
                          {
                            headers: { 'Content-Type': 'multipart/form-data' },
                            onUploadProgress: (progressEvent) => {
                              const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                              setUploadProgress(progress);
                              if (onProgress) onProgress(progress);
                            }
                          }
                        );
                        
                        if (response.data.success) {
                          const newVideo = {
                            id: response.data.video.id,
                            url: response.data.video.url,
                            title: response.data.video.title,
                            description: response.data.video.description,
                            platform: response.data.video.platform,
                            thumbnail_url: response.data.video.thumbnail_url,
                            type: 'video'
                          };
                          
                          const updatedGallery = [...localGallery, newVideo];
                          setLocalGallery(updatedGallery);
                          onGalleryUpdate(updatedGallery);
                          
                          setSuccess('Video încărcat cu succes!');
                          setShowUploadModal(false);
                        }
                      } catch (error) {
                        console.error('❌ Video file upload error:', error);
                        setError(error.response?.data?.error || 'Eroare la încărcarea video-ului');
                        throw error;
                      } finally {
                        setUploading(false);
                        setUploadProgress(0);
                      }
                    }}
                    onError={(errorMsg) => {
                      setError(errorMsg);
                    }}
                  />
                ) : (
                  /* Image Upload */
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
                )}

                {uploading && uploadType === 'image' && (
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
                    className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm hover:border-gray-400 transition-colors ${textSizeOverride || 'text-sm'}`}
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
            {localGallery.map((item, index) => (
              <div
                key={item.id || index}
                className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer ${
                  formMode && imageSourceType === 'gallery' && selectedGalleryImage?.id === item.id ? 
                    'border-green-500 shadow-lg ring-2 ring-green-200' : 
                  currentMainImage?.id === item.id ? 
                    'border-blue-500 shadow-lg' : 
                  isVideo(item) ?
                    'border-purple-300 hover:border-purple-500' :
                    'border-gray-200 hover:border-indigo-300'
                }`}
                onClick={() => {
                  if (formMode && imageSourceType === 'gallery' && handleSelectFromGallery && !isVideo(item)) {
                    handleSelectFromGallery(item);
                  } else {
                    setSelectedImage(item);
                  }
                }}
              >
                {/* Video or Image thumbnail */}
                {isVideo(item) ? (
                  <>
                    <img
                      src={getVideoThumbnail(item)}
                      alt={item.title || `Video ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/video-placeholder.jpg';
                      }}
                    />
                    {/* Video icon overlay */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="bg-black bg-opacity-50 rounded-full w-12 h-12 flex items-center justify-center">
                        <i className="fas fa-play text-white text-lg ml-1"></i>
                      </div>
                    </div>
                    {/* Video badge */}
                    <div className="absolute top-2 right-2 bg-purple-600 text-white px-2 py-1 rounded text-xs font-medium">
                      <i className="fas fa-video mr-1"></i>
                      {item.platform || 'Video'}
                    </div>
                  </>
                ) : (
                  <img
                    src={item.url}
                    alt={item.title || `Gallery image ${index + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = externalImageService.getFallbackImage(entityType);
                    }}
                  />
                )}
                
                {/* Selected for profile indicator in form mode */}
                {formMode && imageSourceType === 'gallery' && selectedGalleryImage?.id === item.id && (
                  <div className="absolute inset-0 bg-green-500 bg-opacity-20 flex items-center justify-center">
                    <div className="bg-green-500 text-white rounded-full w-12 h-12 flex items-center justify-center">
                      <i className="fas fa-check text-lg"></i>
                    </div>
                  </div>
                )}
                
                {/* Form mode selection overlay - only for images, not videos */}
                {formMode && imageSourceType === 'gallery' && !isVideo(item) && (
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-center text-white">
                      <i className="fas fa-hand-pointer text-xl mb-1"></i>
                      <p className="text-xs">Selectează ca imagine principală</p>
                    </div>
                  </div>
                )}
                
                {/* Main image indicator */}
                {!formMode && currentMainImage?.id === item.id && (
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
                        setSelectedImage(item);
                      }}
                      className="bg-indigo-500 text-white p-2 rounded-full hover:bg-indigo-600 transition-colors"
                      title={isVideo(item) ? "Vezi video" : "Vezi imagine"}
                    >
                      <i className={isVideo(item) ? "fas fa-play" : "fas fa-search"}></i>
                    </button>
                  )}                  {showMainImageSelector && !isVideo(item) && currentMainImage?.id !== item.id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Format image data correctly for the callback
                        const imageData = {
                          image_url: item.url || item.image_url,
                          selectedGalleryImageId: item.id
                        };
                        onMainImageChange(imageData);
                      }}
                      className="bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600 transition-colors"
                      title="Setează ca imagine principală"
                    >
                      <i className="fas fa-star"></i>
                    </button>
                  )}
                  
                  {/* Edit metadata button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditModal(item);
                    }}
                    className="bg-yellow-500 text-white p-2 rounded-full hover:bg-yellow-600 transition-colors"
                    title={isVideo(item) ? "Editează titlu și descriere video" : "Editează titlu și descriere"}
                  >
                    <i className="fas fa-edit"></i>
                  </button>
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteItem(item);
                    }}
                    className="bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors"
                    title={isVideo(item) ? "Șterge video" : "Șterge imagine"}
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>{/* Item info overlay */}
                {item.title && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="truncate">{item.title}</p>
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
      </StandardCard>      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Încarcă fișiere multimedia
                </h3>
                <button
                  onClick={() => !uploading && setShowUploadModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  disabled={uploading}
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
              
              {/* Type selector */}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setUploadType('image')}
                  className={`flex-1 px-4 py-2 text-sm rounded-md transition-colors flex items-center justify-center gap-2 ${
                    uploadType === 'image'
                      ? 'bg-indigo-100 text-indigo-700 border-2 border-indigo-500'
                      : 'bg-gray-100 text-gray-600 border-2 border-gray-300 hover:bg-gray-200'
                  }`}
                >
                  <i className="fas fa-image"></i>
                  Imagini
                </button>
                <button
                  type="button"
                  onClick={() => setUploadType('video')}
                  className={`flex-1 px-4 py-2 text-sm rounded-md transition-colors flex items-center justify-center gap-2 ${
                    uploadType === 'video'
                      ? 'bg-indigo-100 text-indigo-700 border-2 border-indigo-500'
                      : 'bg-gray-100 text-gray-600 border-2 border-gray-300 hover:bg-gray-200'
                  }`}
                >
                  <i className="fas fa-video"></i>
                  Video
                </button>
              </div>
            </div>            <div className="p-6">
              {uploadType === 'image' ? (
                <FileUpload
                  entityType={entityType}
                  entityId={entityId}
                  onUploadComplete={(uploadedFiles) => {
                    console.log('✅ FileUpload complete:', uploadedFiles);
                    // Update gallery with uploaded files
                    const newImages = uploadedFiles.map(file => ({
                      id: file.id,
                      url: file.url,
                      title: file.title || file.filename?.replace(/\.[^/.]+$/, ''),
                      filename: file.filename,
                      size: file.size,
                      type: 'image'
                    }));
                    
                    const updatedGallery = [...localGallery, ...newImages];
                    setLocalGallery(updatedGallery);
                    onGalleryUpdate(updatedGallery);
                    
                    setSuccess(`${newImages.length} imagini încărcate cu succes!`);
                    setShowUploadModal(false);
                  }}
                  onError={(errorMsg) => {
                    console.error('❌ FileUpload error:', errorMsg);
                    setError(errorMsg);
                  }}
                  maxFiles={20}
                  maxFileSize={10}
                  accept="image/*"
                  multiple={true}
                />
              ) : (
                <VideoUrlInput
                  onVideoAdded={async (videoData) => {
                    setUploading(true);
                    try {
                      const response = await apiClient.post(
                        `/videos/upload/${entityType}/${entityId}`,
                        videoData
                      );
                      
                      if (response.data.success) {
                        const newVideo = {
                          id: response.data.video.id,
                          url: response.data.video.url,
                          title: response.data.video.title,
                          description: response.data.video.description,
                          platform: response.data.video.platform,
                          thumbnail_url: response.data.video.thumbnail_url,
                          type: 'video'
                        };
                        
                        const updatedGallery = [...localGallery, newVideo];
                        setLocalGallery(updatedGallery);
                        onGalleryUpdate(updatedGallery);
                        
                        setSuccess('Video adăugat cu succes!');
                        setShowUploadModal(false);
                      }
                    } catch (err) {
                      console.error('❌ Video add error:', err);
                      throw new Error(err.response?.data?.message || 'Eroare la adăugarea video');
                    } finally {
                      setUploading(false);
                    }
                  }}
                  onError={(errorMsg) => {
                    console.error('❌ VideoUrlInput error:', errorMsg);
                    setError(errorMsg);
                  }}
                />
              )}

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
      )}      {/* Image Preview Modal */}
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

      {/* Edit Metadata Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-lg shadow-xl">
            <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-edit text-yellow-500"></i>
                Editare {editingItem.type === 'video' || editingItem.platform ? 'video' : 'imagine'}
              </h3>
              <button
                onClick={() => {
                  setEditingItem(null);
                  setEditTitle('');
                  setEditDescription('');
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                disabled={saving}
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <div className="p-6">
              {/* Preview */}
              <div className="mb-4 flex items-start gap-4">
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                  {editingItem.type === 'video' || editingItem.platform ? (
                    <div className="w-full h-full flex items-center justify-center bg-gray-800">
                      <i className="fas fa-play-circle text-white text-3xl"></i>
                    </div>
                  ) : (
                    <img
                      src={editingItem.url || editingItem.image_url}
                      alt={editingItem.title || 'Preview'}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = externalImageService.getFallbackImage(entityType);
                      }}
                    />
                  )}
                </div>
                <div className="flex-1 text-sm text-gray-500">
                  <p className="mb-1">
                    <span className="font-medium">ID:</span> {editingItem.id}
                  </p>
                  {editingItem.filename && (
                    <p className="truncate">
                      <span className="font-medium">Fișier:</span> {editingItem.filename}
                    </p>
                  )}
                </div>
              </div>

              {/* Title input */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <i className="fas fa-heading mr-1 text-gray-400"></i>
                  Titlu
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Introduceți un titlu descriptiv..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  disabled={saving}
                />
                <p className="mt-1 text-xs text-gray-400">
                  Titlul va fi afișat în galerie când utilizatorul face hover
                </p>
              </div>

              {/* Description input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <i className="fas fa-align-left mr-1 text-gray-400"></i>
                  Descriere
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Introduceți o descriere detaliată..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                  disabled={saving}
                />
                <p className="mt-1 text-xs text-gray-400">
                  Descrierea apare în lightbox când imaginea este deschisă la dimensiune completă
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-3">
                <StandardButton
                  onClick={() => {
                    setEditingItem(null);
                    setEditTitle('');
                    setEditDescription('');
                  }}
                  variant="secondary"
                  disabled={saving}
                >
                  Anulează
                </StandardButton>
                <StandardButton
                  onClick={handleSaveMetadata}
                  variant="primary"
                  icon={saving ? "fas fa-spinner fa-spin" : "fas fa-save"}
                  disabled={saving}
                >
                  {saving ? 'Se salvează...' : 'Salvează'}
                </StandardButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GalleryManager;
