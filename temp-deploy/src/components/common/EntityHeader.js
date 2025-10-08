import React from 'react';
import PropTypes from 'prop-types';
import externalImageService from '../../services/externalImageService';
import SafeImage from './SafeImage';

/**
 * Standardized header component for entity detail pages
 * Features:
 * - Blue background (rgb(44, 82, 130))
 * - Pattern overlay (url(/assets/images/pattern.png)) with 20% opacity
 * - Image/icon positioned at bottom-left with white border and shadow
 * - Title and subtitle text positioned at bottom-right in white text
 * - Responsive design for mobile and desktop
 */
const EntityHeader = ({
  title,
  subtitle,
  image,
  
  imageAlt,
  fallbackIcon,
  entityType = 'general',
  imageShape = 'circle', // 'circle', 'square', or 'poster'
  onImageError
}) => {
  // Clean text function to remove unwanted characters
  const cleanText = (text) => {
    if (!text) return '';
    return text.replace(/[\r\n\t]/g, ' ').trim();
  };

  // Get image dimensions and positioning based on shape
  const getImageClasses = () => {
    switch (imageShape) {
      case 'poster':
        return {
          container: 'absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg',
          textPosition: 'left-36 sm:left-48',
          spacer: 'h-16 sm:h-20'
        };
      case 'square':
        return {
          container: 'absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-lg',
          textPosition: 'left-20 sm:left-32',
          spacer: 'h-8 sm:h-12'
        };
      case 'circle':
      default:
        return {
          container: 'absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full',
          textPosition: 'left-20 sm:left-32',
          spacer: 'h-8 sm:h-12'
        };
    }
  };

  const imageClasses = getImageClasses();

  return (
    <>
      <div className="relative">
        {/* Header Background */}
        <div 
          className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" 
          style={{ background: 'rgb(44, 82, 130)' }}
        >
          {/* Pattern Overlay */}
          <div 
            className="absolute inset-0 opacity-20" 
            style={{ 
              backgroundImage: 'url(/assets/images/pattern.png)',
              backgroundRepeat: 'repeat',
              backgroundSize: '120px',
            }}
          />
          
          {/* Image/Icon Container */}
          <div className={`${imageClasses.container} overflow-hidden border-4 border-white shadow-lg bg-white flex items-center justify-center`}>
            {image ? (
              imageShape === 'poster' ? (
                <SafeImage 
                  src={image}
                  alt={imageAlt || title || 'Entity image'}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                  fallbackSrc={externalImageService.getFallbackImage(entityType)}
                  fallbackIcon={fallbackIcon || externalImageService.getFallbackIcon(entityType)}
                  onError={() => {
                    if (onImageError) {
                      onImageError(image, entityType);
                    }
                  }}
                />
              ) : (
                <img 
                  src={image}
                  alt={imageAlt || title || 'Entity image'}
                  className="w-full h-full object-cover"
                  onError={(e) => { 
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage(entityType);
                    if (onImageError) {
                      onImageError(image, entityType);
                    }
                  }}
                />
              )
            ) : (
              <i className={`${fallbackIcon || externalImageService.getFallbackIcon(entityType)} text-2xl sm:text-4xl text-indigo-600`} />
            )}
          </div>
          
          {/* Title and Subtitle */}
          <div className={`absolute bottom-2 sm:bottom-3 ${imageClasses.textPosition} right-4 sm:right-6 text-white`}>
            <h1 className="text-lg sm:text-xl font-bold truncate">
              {cleanText(title) || 'Entitate'}
            </h1>
            {subtitle && (
              <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">
                {cleanText(subtitle)}
              </p>
            )}
          </div>
        </div>
        
        {/* Space for protruding image */}
        <div className={imageClasses.spacer} />
      </div>
    </>
  );
};

EntityHeader.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  image: PropTypes.string,
  imageAlt: PropTypes.string,
  fallbackIcon: PropTypes.string,
  entityType: PropTypes.oneOf(['production', 'work', 'person', 'institution', 'general']),
  imageShape: PropTypes.oneOf(['circle', 'square', 'poster']),
  onImageError: PropTypes.func
};

export default EntityHeader;
