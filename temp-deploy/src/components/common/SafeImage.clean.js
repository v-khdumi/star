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
  // Transform relative API URLs to absolute URLs pointing to backend
  const transformSrc = (srcUrl) => {
    if (!srcUrl) return srcUrl;
    
    // If it's a relative URL that starts with /api/
    if (srcUrl.startsWith('/api/')) {
      // In development, point to backend on port 3001
      if (process.env.NODE_ENV === 'development') {
        return `http://localhost:3001${srcUrl}`;
      }
      // In production, keep relative (assuming same origin)
      return srcUrl;
    }
    
    return srcUrl;
  };
  
  const [imageState, setImageState] = useState('loading'); // 'loading', 'loaded', 'error'
  const [currentSrc, setCurrentSrc] = useState(() => transformSrc(src));
  const [hasTriedFallback, setHasTriedFallback] = useState(false);

  // Handle case where src is null/undefined from the start
  useEffect(() => {
    if (!src && !fallbackSrc) {
      setImageState('error');
    } else if (!src && fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      setImageState('loading');
    }
  }, [src, fallbackSrc]);

  // Check for problematic domains and force fallback immediately
  useEffect(() => {
    if (src && typeof src === 'string') {
      // Only check external domains, not local API endpoints
      if (src.startsWith('http')) {
        const problematicDomains = ['teatrulbulandra.ro', 'orionbalet.ro'];
        const isProblematic = problematicDomains.some(domain => src.includes(domain));
        
        if (isProblematic && fallbackSrc) {
          setCurrentSrc(fallbackSrc);
          setHasTriedFallback(true);
          setImageState('loading');
          return;
        }
      }
    }
  }, [src, fallbackSrc]);

  // Reset state when src changes
  useEffect(() => {
    const transformedSrc = transformSrc(src);
    if (transformedSrc !== currentSrc) {
      setImageState('loading');
      setCurrentSrc(transformedSrc);
      setHasTriedFallback(false);
    }
  }, [src, currentSrc]);

  // Add a timeout to force error state if image doesn't load within reasonable time
  useEffect(() => {
    if (imageState === 'loading' && currentSrc) {
      const timer = setTimeout(() => {
        if (fallbackSrc && !hasTriedFallback) {
          setHasTriedFallback(true);
          setCurrentSrc(fallbackSrc);
          setImageState('loading');
        } else {
          setImageState('error');
        }
      }, 8000); // 8 seconds timeout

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
    // Try fallback image if we have one and haven't tried it yet
    if (fallbackSrc && !hasTriedFallback) {
      setHasTriedFallback(true);
      setCurrentSrc(fallbackSrc);
      setImageState('loading');
      return;
    }
    
    // No fallback or fallback also failed
    setImageState('error');
    
    if (onError) {
      onError(e);
    }
  };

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
