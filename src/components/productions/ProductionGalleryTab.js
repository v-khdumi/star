import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import externalImageService from '../../services/externalImageService';
import FileUpload from '../common/FileUpload';
import VideoUrlInput from '../common/VideoUrlInput';
import apiClient from '../../services/apiClient';

const ProductionGalleryTab = ({
  imageGallery,
  selectedGalleryImage,
  uploadingToGallery,
  galleryUploadProgress,
  handleGalleryImageUpload,
  handleSelectFromGallery,
  handleDeleteFromGallery,
  handleSwitchToUrl,
  errors,
  // Image profile props
  formData,
  handleChange,
  previewImage,
  imageSourceType,
  setImageSourceType,
  textSizeOverride,
  labelSizeOverride
}) => {
  const { isAdmin, isEditor } = useAuth();
  
  // Video gallery state
  const [videoGallery, setVideoGallery] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [showAddVideo, setShowAddVideo] = useState(false);
  
  // Load videos when production ID is available
  const loadVideos = useCallback(async () => {
    if (!formData?.id) return;
    
    setLoadingVideos(true);
    try {
      const response = await apiClient.get(`/videos/production/${formData.id}`);
      if (response.data.success) {
        // Backend returns 'videos' array
        setVideoGallery(response.data.videos || []);
      }
    } catch (error) {
      console.error('Error loading videos:', error);
      // Don't show error if table doesn't exist yet
      if (!error.response?.data?.error?.includes('does not exist')) {
        setVideoError('Eroare la încărcarea video-urilor');
      }
    } finally {
      setLoadingVideos(false);
    }
  }, [formData?.id]);
  
  useEffect(() => {
    loadVideos();
  }, [loadVideos]);
  
  // Add video handler
  const handleAddVideo = async (videoData) => {
    if (!formData?.id) {
      setVideoError('Salvați mai întâi spectacolul pentru a adăuga video-uri.');
      return;
    }
    
    try {
      // Backend route is /videos/upload/:entityType/:entityId
      const response = await apiClient.post(`/videos/upload/production/${formData.id}`, {
        videoUrl: videoData.videoUrl,
        title: videoData.title,
        description: videoData.description
      });
      
      if (response.data.success) {
        await loadVideos();
        setShowAddVideo(false);
        setVideoError('');
      }
    } catch (error) {
      console.error('Error adding video:', error);
      throw new Error(error.response?.data?.error || 'Eroare la adăugarea video-ului');
    }
  };
  
  // Delete video handler
  const handleDeleteVideo = async (videoId) => {
    if (!window.confirm('Ștergeți acest video din galerie?')) return;
    
    try {
      const response = await apiClient.delete(`/videos/${videoId}`);
      if (response.data.success) {
        await loadVideos();
      }
    } catch (error) {
      console.error('Error deleting video:', error);
      setVideoError('Eroare la ștergerea video-ului');
    }
  };
  
  // Extract YouTube video ID from URL
  const extractYouTubeId = (url) => {
    if (!url) return null;
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/watch\?.*v=([^&\n?#]+)/
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) return match[1];
    }
    return null;
  };
  
  // Extract Vimeo video ID from URL
  const extractVimeoId = (url) => {
    if (!url) return null;
    const match = url.match(/vimeo\.com\/(\d+)/);
    return match ? match[1] : null;
  };
  
  // Get video thumbnail URL
  const getVideoThumbnail = (video) => {
    if (video.thumbnail_url) return video.thumbnail_url;
    
    const videoUrl = video.url || video.video_url;
    
    // YouTube thumbnail
    if (video.platform === 'youtube') {
      const videoId = extractYouTubeId(videoUrl);
      if (videoId) return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
    }
    
    // Default gray placeholder - will be handled by onError
    return 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMjAiIGhlaWdodD0iMTgwIiB2aWV3Qm94PSIwIDAgMzIwIDE4MCI+PHJlY3Qgd2lkdGg9IjMyMCIgaGVpZ2h0PSIxODAiIGZpbGw9IiMzMzMiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iIzY2NiIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiPuKWtiDnoK48L3RleHQ+PC9zdmc+';
  };
  
  // Get embed URL for video
  const getEmbedUrl = (video) => {
    const videoUrl = video.url || video.video_url;
    
    if (video.platform === 'youtube') {
      const videoId = extractYouTubeId(videoUrl);
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    }
    if (video.platform === 'vimeo') {
      const videoId = extractVimeoId(videoUrl);
      if (videoId) return `https://player.vimeo.com/video/${videoId}`;
    }
    return videoUrl;
  };
  
  // Get platform icon
  const getPlatformIcon = (platform) => {
    switch (platform) {
      case 'youtube': return { icon: 'fab fa-youtube', color: 'text-red-600' };
      case 'vimeo': return { icon: 'fab fa-vimeo', color: 'text-blue-500' };
      case 'dailymotion': return { icon: 'fas fa-video', color: 'text-blue-600' };
      case 'facebook': return { icon: 'fab fa-facebook', color: 'text-blue-700' };
      default: return { icon: 'fas fa-link', color: 'text-gray-600' };
    }
  };

  if (!isAdmin() && !isEditor()) {
    return (
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
          <i className="fas fa-lock text-3xl text-gray-300 mb-3"></i>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Acces restricționat
          </h4>
          <p className="text-xs text-gray-500">
            Funcționalitatea galeriei de imagini este disponibilă doar pentru editori sau admini.
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Pentru a obține acces, contactați un administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 bg-gray-50 rounded-lg p-0" style={{overflow: 'visible', maxHeight: 'none'}}>
      
      {/* Profile Image Section - moved from BasicInfoTab */}
      <div className="bg-white p-3 rounded-lg border border-gray-200">
        <h4 className={`font-medium text-gray-700 mb-2 flex items-center gap-1 ${labelSizeOverride || 'text-xs'}`}>
          <i className="fas fa-image text-gray-500"></i>
          Imagine de profil (afiș)
        </h4>
          
        {/* Image source type selector */}
        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={() => {
              setImageSourceType('url');
              handleSwitchToUrl();
            }}
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
              imageSourceType === 'url' 
                ? 'bg-blue-100 border-blue-300 text-blue-700' 
                : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <i className="fas fa-link text-xs mr-1"></i>
            URL
          </button>
          <button
            type="button"
            onClick={() => setImageSourceType('gallery')}
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
              imageSourceType === 'gallery' 
                ? 'bg-blue-100 border-blue-300 text-blue-700' 
                : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <i className="fas fa-images text-xs mr-1"></i>
            Galerie
          </button>
        </div>
        
        <div className="flex gap-3 items-start">
          {/* Image preview */}          <div className="relative w-20 h-20 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
            <img
              src={previewImage}
              alt="Poster spectacol"
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                previewImage === '/images/profile-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
              }`}
              onError={(e) => { e.target.src = externalImageService.getFallbackImage('production'); }}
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
                  URL imagine de profil (afiș)
                </label>
                <input
                  type="url"
                  name="poster_url"
                  value={formData.poster_url || ''}
                  onChange={handleChange}
                  placeholder="https://example.com/poster.jpg"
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
      </div>      {/* Upload section with FileUpload component */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <h4 className="text-xs font-medium text-gray-700 mb-3 flex items-center gap-1">
          <i className="fas fa-cloud-upload-alt text-gray-500"></i>
          Încarcă imagini noi
        </h4>

        <FileUpload
          entityType="production"
          entityId={formData.id}
          accept="image/*"
          multiple={true}
          maxSize={5242880}
          label=""
          onUploadSuccess={(response) => {
            console.log('✅ Image uploaded successfully:', response);
            // Refresh gallery after upload
            if (handleGalleryImageUpload) {
              // Trigger a gallery reload or add the new image to the gallery
              window.location.reload(); // Temporary - should be replaced with proper state update
            }
          }}
          onUploadError={(error) => {
            console.error('❌ Upload error:', error);
          }}
        />
        
        {errors?.galleryUpload && (
          <div className="mt-2 text-red-600 text-xs flex items-center gap-1">
            <i className="fas fa-exclamation-circle"></i>
            <span>{errors.galleryUpload}</span>
          </div>
        )}
      </div>

      {/* Gallery grid */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <h4 className="text-xs font-medium text-gray-700 mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1">
            <i className="fas fa-th text-gray-500"></i>
            Galeria imaginilor ({imageGallery?.length || 0})
          </span>
          <div className="flex items-center gap-2">
            {selectedGalleryImage && (
              <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                <i className="fas fa-check-circle text-xs mr-1"></i>
                Imagine de afiș selectată
              </span>
            )}
            {selectedGalleryImage && (
              <button
                type="button"
                onClick={handleSwitchToUrl}
                className="text-xs text-gray-600 hover:text-gray-800 underline"
                title="Reveniți la URL manual"
              >
                Folosește URL manual
              </button>
            )}
          </div>
        </h4>
        
        {imageGallery && imageGallery.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {imageGallery.map((image) => (
              <div
                key={image.id}
                className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer ${
                  selectedGalleryImage?.id === image.id
                    ? 'border-blue-500 shadow-lg'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
                onClick={() => handleSelectFromGallery(image)}                title={`${selectedGalleryImage?.id === image.id ? 'Imagine de afiș activă' : 'Faceți clic pentru a selecta ca imagine de afiș'} - ${image.name || image.filename}`}
              >
                <img
                  src={image.url}
                  alt={image.title || "Gallery image"}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.target.src = externalImageService.getFallbackImage('production'); }}
                />
                
                {/* Selection indicator */}
                {selectedGalleryImage?.id === image.id && (
                  <div className="absolute inset-0 bg-blue-500 bg-opacity-20 flex items-center justify-center">
                    <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                      <i className="fas fa-check text-xs"></i>
                    </div>
                  </div>
                )}
                  {/* Hover overlay with actions */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectFromGallery(image);
                    }}
                    className="bg-blue-500 text-white p-1.5 rounded-full hover:bg-blue-600 transition-colors"
                    title="Selectează ca imagine de afiș"
                  >
                    <i className="fas fa-check text-xs"></i>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm('Ștergeți această imagine din galerie?')) {
                        handleDeleteFromGallery(image.id);
                      }
                    }}                    className="bg-red-500 text-white px-2 py-1 rounded-full hover:bg-red-600 transition-colors flex items-center text-xs"
                    title="Șterge din galerie"
                  >
                    <i className="fas fa-trash text-xs mr-1"></i>
                    Șterge
                  </button>
                </div>
                
                {/* Image info overlay */}
                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="truncate" title={image.name || image.filename}>
                    {image.name || image.filename || 'Imagine'}
                  </p>
                  {image.size && (
                    <p className="text-xs opacity-75">
                      {(image.size / 1024).toFixed(1)} KB
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <i className="fas fa-images text-3xl text-gray-300 mb-2"></i>
            <p className="text-xs">Nu există imagini în galerie</p>
            <p className="text-xs text-gray-400 mt-1">
              Încărcați prima imagine folosind zona de mai sus
            </p>
          </div>
        )}
        
        {errors?.galleryDelete && (
          <div className="mt-3 text-red-600 text-xs flex items-center gap-1">
            <i className="fas fa-exclamation-circle"></i>
            <span>{errors.galleryDelete}</span>
          </div>
        )}
      </div>

      {/* Gallery instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <h4 className="text-xs font-medium text-blue-800 mb-2 flex items-center gap-1">
          <i className="fas fa-info-circle text-blue-600"></i>
          Cum să folosești galeria
        </h4>
        <ul className="text-xs text-blue-700 space-y-1">
          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>Încărcați multiple imagini deodată pentru a crea o galerie</span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong>Faceți clic pe oricare imagine</strong> pentru a o selecta ca imagine de afiș</span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>Prima imagine încărcată este setată automat, dar <strong>puteți schimba oricând</strong></span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>Imaginea selectată (cu bifa albastră) va fi folosită ca imagine de afiș</span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>Puteți include imagini din spectacol, afișe, programul de sală etc.</span>
          </li>          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>Alternativ, puteți introduce manual URL-ul unei imagini externe</span>
          </li>
        </ul>
      </div>

      {/* ============ VIDEO GALLERY SECTION ============ */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 mt-6">
        <h4 className="text-sm font-medium text-gray-700 mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <i className="fas fa-video text-red-500"></i>
            Galeria video ({videoGallery?.length || 0})
          </span>
          <button
            type="button"
            onClick={() => setShowAddVideo(!showAddVideo)}
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
              showAddVideo 
                ? 'bg-red-100 border-red-300 text-red-700' 
                : 'bg-blue-100 border-blue-300 text-blue-700 hover:bg-blue-200'
            }`}
          >
            {showAddVideo ? (
              <>
                <i className="fas fa-times mr-1"></i>
                Anulează
              </>
            ) : (
              <>
                <i className="fas fa-plus mr-1"></i>
                Adaugă Video
              </>
            )}
          </button>
        </h4>

        {/* Add Video Form */}
        {showAddVideo && (
          <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <VideoUrlInput
              onVideoAdded={handleAddVideo}
              onError={(err) => setVideoError(err)}
            />
          </div>
        )}

        {/* Video Error Message */}
        {videoError && (
          <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-md text-red-600 text-xs flex items-center gap-2">
            <i className="fas fa-exclamation-circle"></i>
            {videoError}
            <button
              type="button"
              onClick={() => setVideoError('')}
              className="ml-auto hover:text-red-800"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        )}

        {/* Loading State */}
        {loadingVideos && (
          <div className="text-center py-6">
            <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
            <p className="text-xs text-gray-500">Se încarcă video-urile...</p>
          </div>
        )}

        {/* Video Grid */}
        {!loadingVideos && videoGallery && videoGallery.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {videoGallery.map((video) => {
              const platform = getPlatformIcon(video.platform);
              const thumbnail = getVideoThumbnail(video);
              const embedUrl = getEmbedUrl(video);
              
              return (
                <div
                  key={video.id}
                  className="relative group bg-gray-50 rounded-lg border border-gray-200 overflow-hidden"
                >
                  {/* Thumbnail / Embed */}
                  <div className="aspect-video relative bg-black">
                    {video.platform === 'youtube' || video.platform === 'vimeo' ? (
                      <iframe
                        src={embedUrl}
                        title={video.title || 'Video'}
                        className="w-full h-full"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <a 
                        href={video.url || video.video_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block w-full h-full"
                      >
                        <img
                          src={thumbnail}
                          alt={video.title || 'Video thumbnail'}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                          <div className="w-16 h-16 rounded-full bg-white bg-opacity-90 flex items-center justify-center">
                            <i className="fas fa-play text-2xl text-gray-800 ml-1"></i>
                          </div>
                        </div>
                      </a>
                    )}
                    
                    {/* Platform badge */}
                    <div className="absolute top-2 left-2 px-2 py-1 bg-black bg-opacity-70 rounded-md flex items-center gap-1">
                      <i className={`${platform.icon} ${platform.color} text-sm`}></i>
                      <span className="text-white text-xs capitalize">{video.platform || 'Video'}</span>
                    </div>
                  </div>
                  
                  {/* Video Info */}
                  <div className="p-3">
                    <h5 className="text-sm font-medium text-gray-800 truncate">
                      {video.title || 'Video fără titlu'}
                    </h5>
                    {video.description && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {video.description}
                      </p>
                    )}
                    
                    {/* Actions */}
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-200">
                      <a
                        href={video.url || video.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        <i className="fas fa-external-link-alt"></i>
                        Deschide original
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteVideo(video.id)}
                        className="text-xs text-red-600 hover:text-red-800 flex items-center gap-1"
                      >
                        <i className="fas fa-trash"></i>
                        Șterge
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : !loadingVideos ? (
          <div className="text-center py-8 text-gray-500">
            <i className="fas fa-video text-3xl text-gray-300 mb-2"></i>
            <p className="text-sm">Nu există video-uri în galerie</p>
            <p className="text-xs text-gray-400 mt-1">
              Adăugați primul video folosind butonul de mai sus
            </p>
          </div>
        ) : null}
      </div>

      {/* Video Instructions */}
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
        <h4 className="text-xs font-medium text-purple-800 mb-2 flex items-center gap-1">
          <i className="fas fa-info-circle text-purple-600"></i>
          Cum să adaugi video-uri
        </h4>
        <ul className="text-xs text-purple-700 space-y-1">
          <li className="flex items-start gap-1">
            <span className="text-purple-500 mt-0.5">•</span>
            <span>Suportăm <strong>YouTube, Vimeo, Dailymotion, Facebook Video</strong></span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-purple-500 mt-0.5">•</span>
            <span>Copiază URL-ul video din bara de adrese a browser-ului</span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-purple-500 mt-0.5">•</span>
            <span>Video-urile de pe YouTube și Vimeo vor fi afișate embedded direct</span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-purple-500 mt-0.5">•</span>
            <span>Ideal pentru trailer, interviuri, materiale din culise, etc.</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default ProductionGalleryTab;
