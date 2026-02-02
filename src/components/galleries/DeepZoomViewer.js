import React, { useEffect, useRef, useState } from 'react';
import OpenSeadragon from 'openseadragon';

/**
 * DeepZoomViewer - Advanced image viewer using OpenSeadragon
 * Similar to star.cimec.ro DeepZoom implementation
 * 
 * Features:
 * - Pan and zoom
 * - Full screen mode
 * - Rotation
 * - Home/reset button
 * - Keyboard shortcuts
 */
const DeepZoomViewer = ({ 
  image, 
  onClose,
  className = ""
}) => {
  const viewerRef = useRef(null);
  const containerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!containerRef.current || !image) return;

    // Reset loading state when image changes
    setIsLoading(true);

    // Cleanup previous viewer
    if (viewerRef.current) {
      viewerRef.current.destroy();
      viewerRef.current = null;
    }    // Build DZI URL or simple image URL
    // If backend supports DZI, use: `/api/deepzoom/${image.id}.dzi`
    // Otherwise, fallback to direct image
    let imageSource;
    
    // Try to extract image ID from various sources
    const imageId = image.image_id || image.id;
    
    // Check if we can use DZI format (for TIFF or large images)
    const canUseDZI = imageId && (
      image.type?.includes('tiff') || 
      image.type?.includes('tif') ||
      image.filename?.toLowerCase().endsWith('.tif') ||
      image.filename?.toLowerCase().endsWith('.tiff')
    );
    
    if (canUseDZI) {
      // Use DZI for TIFF images
      imageSource = `/api/deepzoom/${imageId}.dzi`;
      console.log('🔍 DeepZoomViewer - Using DZI format:', imageSource);
    } else {
      // Use direct image for other formats
      imageSource = getImageUrl(image);
      console.log('🔍 DeepZoomViewer - Using direct image:', imageSource);
    }

    console.log('🔍 DeepZoomViewer - Initializing with:', {
      imageId: image.id,
      imageSource,
      hasDziUrl: !!image.dziUrl
    });    try {
      // Initialize OpenSeadragon viewer
      viewerRef.current = OpenSeadragon({
        id: 'deepzoom-container',
        prefixUrl: 'https://cdnjs.cloudflare.com/ajax/libs/openseadragon/4.1.0/images/',
        
        // Image source - can be DZI or simple image
        tileSources: canUseDZI ? imageSource : {
          type: 'image',
          url: imageSource
        },
        
        // Viewer settings
        animationTime: 0.5,
        blendTime: 0.1,
        constrainDuringPan: false,
        maxZoomPixelRatio: 2,
        minZoomLevel: 0.8,
        visibilityRatio: 1,
        zoomPerScroll: 2,
        
        // UI controls
        showNavigationControl: true,
        showZoomControl: true,
        showHomeControl: true,
        showFullPageControl: true,
        showRotationControl: true,
        
        // Gestures
        gestureSettingsMouse: {
          scrollToZoom: true,
          clickToZoom: false,
          dblClickToZoom: true,
          pinchToZoom: true,
          flickEnabled: true,
          flickMinSpeed: 120,
          flickMomentum: 0.25
        },
        
        // Performance
        immediateRender: false,
        imageLoaderLimit: 5,
        timeout: 120000,
        
        // Debug
        debugMode: false
      });      // Event listeners
      viewerRef.current.addHandler('full-screen', (event) => {
        setIsFullscreen(event.fullScreen);
      });

      // Handle rotation from viewer
      viewerRef.current.addHandler('rotate', (event) => {
        setRotation(event.degrees);
      });

      // Handle when image is loaded - hide loading indicator
      viewerRef.current.addHandler('open', () => {
        console.log('✅ DeepZoomViewer - Image loaded');
        setIsLoading(false);
      });

      // Handle loading errors
      viewerRef.current.addHandler('open-failed', (event) => {
        console.error('❌ DeepZoomViewer - Failed to load image:', event);
        setIsLoading(false);
      });

      console.log('✅ DeepZoomViewer - Initialized successfully');

    } catch (error) {
      console.error('❌ DeepZoomViewer - Initialization failed:', error);
    }

    // Cleanup on unmount
    return () => {
      if (viewerRef.current) {
        try {
          viewerRef.current.destroy();
          viewerRef.current = null;
        } catch (error) {
          console.warn('DeepZoomViewer cleanup error:', error);
        }
      }
    };
  }, [image]);

  // Helper to get image URL
  const getImageUrl = (img) => {
    if (img.image_url) return img.image_url;
    if (img.url) return img.url;
    if (img.src) return img.src;
    if (img.image_id) return `/api/files/${img.image_id}`;
    return null;
  };

  // Rotate image
  const handleRotate = (degrees) => {
    if (viewerRef.current) {
      const newRotation = (rotation + degrees) % 360;
      viewerRef.current.viewport.setRotation(newRotation);
      setRotation(newRotation);
    }
  };

  // Reset view
  const handleReset = () => {
    if (viewerRef.current) {
      viewerRef.current.viewport.goHome();
      viewerRef.current.viewport.setRotation(0);
      setRotation(0);
    }
  };

  // Toggle fullscreen
  const handleToggleFullscreen = () => {
    if (viewerRef.current) {
      viewerRef.current.setFullScreen(!isFullscreen);
    }
  };

  // Close viewer
  const handleClose = () => {
    if (onClose) {
      onClose();
    }
  };

  if (!image) return null;

  return (
    <div className={`fixed inset-0 z-50 bg-black ${className}`}>
      {/* Header with controls */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/80 to-transparent p-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          {/* Title */}
          <div className="text-white">
            <h3 className="text-lg font-semibold">
              {image.title || 'Imagine'}
            </h3>
            <p className="text-sm text-gray-300 mt-1">
              Folosește scroll pentru zoom, drag pentru panoramare
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {/* Rotate left */}
            <button
              onClick={() => handleRotate(-90)}
              className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors"
              title="Rotește stânga (90°)"
            >
              <i className="fas fa-undo text-lg"></i>
            </button>

            {/* Rotate right */}
            <button
              onClick={() => handleRotate(90)}
              className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors"
              title="Rotește dreapta (90°)"
            >
              <i className="fas fa-redo text-lg"></i>
            </button>

            {/* Reset view */}
            <button
              onClick={handleReset}
              className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors"
              title="Resetează vedere"
            >
              <i className="fas fa-home text-lg"></i>
            </button>

            {/* Fullscreen toggle */}
            <button
              onClick={handleToggleFullscreen}
              className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors"
              title={isFullscreen ? 'Ieșire fullscreen' : 'Fullscreen'}
            >
              <i className={`fas ${isFullscreen ? 'fa-compress' : 'fa-expand'} text-lg`}></i>
            </button>

            {/* Close button */}
            <button
              onClick={handleClose}
              className="p-2 rounded-lg bg-red-500/80 hover:bg-red-600/80 text-white transition-colors ml-2"
              title="Închide"
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>
        </div>
      </div>

      {/* OpenSeadragon viewer container */}
      <div
        id="deepzoom-container"
        ref={containerRef}
        className="w-full h-full"
        style={{ 
          backgroundColor: '#000',
          position: 'relative'
        }}
      />

      {/* Keyboard shortcuts help */}
      <div className="absolute bottom-4 left-4 z-10 bg-black/70 text-white text-xs p-3 rounded-lg">
        <p className="font-semibold mb-2">Scurtături tastatură:</p>
        <ul className="space-y-1">
          <li><kbd className="px-1 py-0.5 bg-white/20 rounded">+/-</kbd> Zoom in/out</li>
          <li><kbd className="px-1 py-0.5 bg-white/20 rounded">←→↑↓</kbd> Panoramare</li>
          <li><kbd className="px-1 py-0.5 bg-white/20 rounded">Home</kbd> Resetează</li>
          <li><kbd className="px-1 py-0.5 bg-white/20 rounded">F</kbd> Fullscreen</li>
          <li><kbd className="px-1 py-0.5 bg-white/20 rounded">R</kbd> Rotește</li>
        </ul>
      </div>      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-white text-center">
            <i className="fas fa-spinner fa-spin text-4xl mb-4"></i>
            <p>Se încarcă imaginea...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeepZoomViewer;
