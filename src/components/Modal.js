import React from 'react';

const Modal = ({ 
  open, 
  onClose, 
  title, 
  children, 
  maxWidth = 'max-w-xl',
  zIndex = 'z-50',
  isSecondary = false, // New prop to indicate if this is a secondary modal
  blurBackground = false // New prop to blur the background when secondary modals are open
}) => {
  if (!open) return null;
  
  return (
    <div className={`
      fixed inset-0 ${zIndex} flex items-center justify-center p-4
      ${isSecondary 
        ? 'bg-black bg-opacity-75 backdrop-blur-sm' // Stronger backdrop for secondary modal
        : 'bg-black bg-opacity-40'                  // Normal backdrop for primary modal
      }
    `}>
      <div className={`
        bg-white rounded-lg w-full ${maxWidth} max-h-[95vh] relative animate-fade-in overflow-hidden
        ${blurBackground ? 'blur-sm' : ''}  // Blur the modal content if requested
        ${isSecondary 
          ? 'shadow-2xl border-2 border-blue-500 ring-4 ring-blue-200 animate-scale-in' // Special styling for secondary modal
          : 'shadow-lg'                                                                  // Normal styling for primary modal
        }
      `}>
        <div className="p-6 overflow-y-auto max-h-[95vh]">
          <button 
            onClick={onClose} 
            className={`
              absolute top-4 right-4 z-10 text-xl font-bold rounded-full w-8 h-8 
              flex items-center justify-center shadow-md hover:shadow-lg transition-all
              ${isSecondary 
                ? 'text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600' // Blue theme for secondary
                : 'text-gray-400 hover:text-red-500 bg-white hover:bg-red-50'     // Normal theme for primary
              }
            `}
          >
            &times;
          </button>
          {title && (
            <h2 className={`
              text-lg font-bold mb-4 pr-10
              ${isSecondary 
                ? 'text-blue-800 border-b-2 border-blue-200 pb-2' // Blue theme for secondary
                : 'text-gray-800'                                  // Normal theme for primary
              }
            `}>
              {title}
            </h2>
          )}
          {children}
        </div>
      </div>
      
      {/* Add styles for animations */}
      <style jsx>{`
        @keyframes scale-in {
          from {
            transform: scale(0.95);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};

export default Modal;
