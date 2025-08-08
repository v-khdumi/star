import React, { useState, useEffect, useRef } from 'react';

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
  timeout = 3000, // Configurable timeout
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
  const timeoutRef = useRef(null);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);
  // Handle initial state and src changes
  useEffect(() => {
    const transformedSrc = transformSrc(src);
    
    // Reset state for new source
    setHasTriedFallback(false);
    setCurrentSrc(transformedSrc);
    
    // Immediate decisions based on src availability
    if (!transformedSrc && !fallbackSrc) {
      setImageState('error');
      return;
    } else if (!transformedSrc && fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      setHasTriedFallback(true);
    }
    
    setImageState('loading');
    
    // Set timeout to prevent infinite loading
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      setImageState(prevState => {
        if (prevState === 'loading') {
          if (fallbackSrc && !hasTriedFallback && transformedSrc) {
            // Try fallback
            setHasTriedFallback(true);
            setCurrentSrc(fallbackSrc);
            return 'loading';
          } else {
            // Give up and show error state
            return 'error';
          }
        }
        return prevState;
      });
    }, timeout);
    
  }, [src, fallbackSrc, timeout]);
  // Check for problematic domains and use fallback immediately
  useEffect(() => {
    if (src && typeof src === 'string' && src.startsWith('http')) {
      const problematicDomains = ['teatrulbulandra.ro', 'orionbalet.ro'];
      const isProblematic = problematicDomains.some(domain => src.includes(domain));
      
      if (isProblematic && fallbackSrc) {
        setCurrentSrc(fallbackSrc);
        setHasTriedFallback(true);
        setImageState('loading');
      }
    }
  }, [src, fallbackSrc]);const handleImageLoad = (e) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setImageState('loaded');
    if (onLoad) {
      onLoad(e);
    }
  };

  const handleImageError = (e) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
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
