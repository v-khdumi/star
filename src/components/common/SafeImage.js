import React, { useState, useEffect } from 'react';

/**
 * SafeImage component with comprehensive error handling for external images
 * Provides fallback mechanisms for failed image loads
 */
const SafeImage = ({ 
  src, 
  alt, 
  className = '', 
  fallbackSrc = null, 
  fallbackIcon = 'fas fa-image', 
  onError = null,
  onLoad = null,
  showErrorMessage = false,
  errorMessage = 'Imagine indisponibilă',
  style = {},
  ...props 
}) => {
  const [imageState, setImageState] = useState('loading'); // 'loading', 'loaded', 'error'
  const [currentSrc, setCurrentSrc] = useState(null);
  const [hasTriedFallback, setHasTriedFallback] = useState(false);
  // Transform relative API URLs to absolute URLs pointing to backend
  const transformSrc = (srcUrl) => {
    if (!srcUrl) return srcUrl;
    
    console.log('🔧 SafeImage transformSrc input:', srcUrl);
      // If it's a relative URL that starts with /api/
    if (srcUrl.startsWith('/api/')) {
      // In development, point to backend on port 3002
      if (process.env.NODE_ENV === 'development') {
        const transformedUrl = `http://localhost:3002${srcUrl}`;
        console.log('🔧 SafeImage transformed URL:', transformedUrl);
        return transformedUrl;
      }
      // In production, keep relative (assuming same origin)
      return srcUrl;
    }
    
    return srcUrl;
  };  // Initialize and handle src changes
  useEffect(() => {    console.log('🖼️ SafeImage: useEffect triggered', { 
      src, 
      fallbackSrc, 
      'src is falsy': !src,
      'fallbackSrc exists': !!fallbackSrc 
    });
    
    // Reset state for new src
    setHasTriedFallback(false);
    setImageState('loading');
    
    // If no src and no fallback, show error immediately
    if (!src && !fallbackSrc) {
      console.log('🖼️ SafeImage: No src and no fallback - setting error state');
      setImageState('error');
      setCurrentSrc(null);
      return;
    }

    // If no src but have fallback, use fallback immediately
    if (!src && fallbackSrc) {
      console.log('🖼️ SafeImage: No src but have fallback - using fallback immediately', fallbackSrc);
      setCurrentSrc(fallbackSrc);
      setHasTriedFallback(true);
      // Set to loaded state immediately for fallback images (especially data URLs)
      setImageState('loaded');
      return;
    }

    // Check for problematic domains and force fallback immediately
    if (src && typeof src === 'string' && src.startsWith('http')) {
      const problematicDomains = ['teatrulbulandra.ro', 'orionbalet.ro'];
      const isProblematic = problematicDomains.some(domain => src.includes(domain));
      
      if (isProblematic && fallbackSrc) {
        console.log('SafeImage: Problematic domain detected - using fallback', src);
        setCurrentSrc(fallbackSrc);
        setHasTriedFallback(true);
        return;
      }
    }

    // Use the provided src
    const transformedSrc = transformSrc(src);
    console.log('SafeImage: Using transformed src', { original: src, transformed: transformedSrc });
    setCurrentSrc(transformedSrc);
  }, [src, fallbackSrc]); // Remove hasTriedFallback from logging  // Add a timeout to force error state if image doesn't load within reasonable time
  useEffect(() => {
    if (imageState === 'loading' && currentSrc) {
      // Shorter timeout for data URLs since they should load instantly
      const timeout = currentSrc.startsWith('data:') ? 1000 : 5000;
      
      const timer = setTimeout(() => {
        if (fallbackSrc && !hasTriedFallback) {
          setHasTriedFallback(true);
          setCurrentSrc(fallbackSrc);
          setImageState('loading');
        } else {
          setImageState('error');
        }
      }, timeout);

      return () => clearTimeout(timer);
    }
  }, [imageState, currentSrc, fallbackSrc, hasTriedFallback]);
  const handleImageLoad = (e) => {
    setImageState('loaded');
    if (onLoad) {
      onLoad(e);
    }
  };
  const handleImageError = (e) => {
    console.log('🚨 SafeImage error:', { currentSrc, originalSrc: src, hasTriedFallback, error: e.target?.src });
    
    // Try fallback image if we have one and haven't tried it yet
    if (fallbackSrc && !hasTriedFallback) {
      console.log('🔄 SafeImage: Trying fallback src:', fallbackSrc);
      setHasTriedFallback(true);
      setCurrentSrc(fallbackSrc);
      setImageState('loading');
      
      // If fallback is a data URL (SVG), it should load immediately
      if (fallbackSrc.startsWith('data:')) {
        setTimeout(() => setImageState('loaded'), 100);
      }
      return;
    }
    
    // No fallback or fallback also failed
    console.log('❌ SafeImage: Final error - no fallback or fallback failed');
    setImageState('error');
    
    if (onError) {
      onError(e);
    }
  };

  // Special handling for data URLs (like SVG placeholders)
  useEffect(() => {
    if (currentSrc && currentSrc.startsWith('data:') && imageState === 'loading') {
      // Data URLs should load immediately
      const timer = setTimeout(() => {
        setImageState('loaded');
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [currentSrc, imageState]);

  // Show loading state
  if (imageState === 'loading') {
    return (
      <div 
        className={`flex items-center justify-center bg-gray-100 ${className}`} 
        style={style}
        {...props}
      >
        <div className="animate-pulse">
          <i className="fas fa-spinner fa-spin text-gray-400"></i>
        </div>
      </div>
    );
  }

  // Show error state with fallback icon
  if (imageState === 'error') {
    return (
      <div 
        className={`flex flex-col items-center justify-center bg-gray-100 text-gray-400 ${className}`} 
        style={style}
        {...props}
      >
        <i className={`${fallbackIcon} text-2xl mb-1`}></i>
        {showErrorMessage && (
          <span className="text-xs text-center px-2">{errorMessage}</span>
        )}
      </div>
    );
  }

  // Show loaded image
  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      style={style}
      onLoad={handleImageLoad}
      onError={handleImageError}
      {...props}
    />
  );
};

export default SafeImage;