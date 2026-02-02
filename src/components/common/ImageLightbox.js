import React, { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

/**
 * ImageLightbox - Component for displaying images in a fullscreen lightbox
 * Supports navigation between multiple images, keyboard controls, and touch gestures
 */
const ImageLightbox = ({ images, currentIndex, onClose, onNavigate }) => {
  const currentImage = images[currentIndex];
  const hasMultiple = images.length > 1;

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e) => {
    switch (e.key) {
      case 'Escape':
        onClose();
        break;
      case 'ArrowLeft':
        if (hasMultiple && currentIndex > 0) {
          onNavigate(currentIndex - 1);
        }
        break;
      case 'ArrowRight':
        if (hasMultiple && currentIndex < images.length - 1) {
          onNavigate(currentIndex + 1);
        }
        break;
      default:
        break;
    }
  }, [currentIndex, images.length, hasMultiple, onClose, onNavigate]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [handleKeyDown]);

  const handlePrevious = (e) => {
    e.stopPropagation();
    if (currentIndex > 0) {
      onNavigate(currentIndex - 1);
    }
  };

  const handleNext = (e) => {
    e.stopPropagation();
    if (currentIndex < images.length - 1) {
      onNavigate(currentIndex + 1);
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const lightboxContent = (
    <div 
      className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center"
      onClick={handleBackdropClick}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        title="Închide (Esc)"
      >
        <i className="fas fa-times text-2xl"></i>
      </button>

      {/* Counter */}
      {hasMultiple && (
        <div className="absolute top-4 left-4 z-10 px-4 py-2 rounded-full bg-white/10 text-white text-sm">
          {currentIndex + 1} / {images.length}
        </div>
      )}

      {/* Previous Button */}
      {hasMultiple && currentIndex > 0 && (
        <button
          onClick={handlePrevious}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-14 h-14 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="Imaginea anterioară (←)"
        >
          <i className="fas fa-chevron-left text-2xl"></i>
        </button>
      )}

      {/* Next Button */}
      {hasMultiple && currentIndex < images.length - 1 && (
        <button
          onClick={handleNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-14 h-14 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="Imaginea următoare (→)"
        >
          <i className="fas fa-chevron-right text-2xl"></i>
        </button>
      )}

      {/* Image Container */}
      <div className="max-w-[95vw] max-h-[90vh] flex flex-col items-center">
        <img
          src={currentImage?.url}
          alt={currentImage?.caption || `Imagine ${currentIndex + 1}`}
          className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />
        
        {/* Caption */}
        {currentImage?.caption && (
          <div className="mt-4 px-6 py-3 bg-white/10 rounded-lg text-white text-center max-w-2xl">
            {currentImage.caption}
          </div>
        )}
      </div>

      {/* Thumbnail Strip */}
      {hasMultiple && images.length <= 20 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-2 px-4 py-2 bg-black/50 rounded-full overflow-x-auto max-w-[90vw]">
          {images.map((img, index) => (
            <button
              key={index}
              onClick={(e) => {
                e.stopPropagation();
                onNavigate(index);
              }}
              className={`w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-all ${
                index === currentIndex 
                  ? 'border-white scale-110' 
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={img.url}
                alt=""
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Instructions */}
      <div className="absolute bottom-4 right-4 z-10 text-white/50 text-xs hidden sm:block">
        <span className="mr-4"><i className="fas fa-keyboard mr-1"></i> ← → pentru navigare</span>
        <span><i className="fas fa-sign-out-alt mr-1"></i> Esc pentru închidere</span>
      </div>
    </div>
  );

  // Use portal to render at document root
  return createPortal(lightboxContent, document.body);
};

export default ImageLightbox;
