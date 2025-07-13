import React from 'react';

const Modal = ({ open, onClose, title, children, maxWidth = 'max-w-xl' }) => {
  if (!open) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 p-4">
      <div className={`bg-white rounded-lg shadow-lg w-full ${maxWidth} max-h-[95vh] relative animate-fade-in overflow-hidden`}>
        <div className="p-6 overflow-y-auto max-h-[95vh]">
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 z-10 text-gray-400 hover:text-red-500 text-xl font-bold bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-md hover:shadow-lg transition-all"
          >
            &times;
          </button>
          {title && <h2 className="text-lg font-bold mb-4 pr-10">{title}</h2>}
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
