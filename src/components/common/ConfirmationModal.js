import React from 'react';
import Modal from '../Modal';

const ConfirmationModal = ({ 
  show, 
  title, 
  message, 
  onConfirm, 
  onCancel,
  confirmText = "Da",
  cancelText = "Nu",
  confirmVariant = "danger" 
}) => {
  if (!show) return null;

  const confirmButtonClasses = confirmVariant === 'danger' 
    ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
    : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500';

  return (
    <Modal 
      open={show} 
      onClose={onCancel}
      maxWidth="max-w-md"
    >
      <div className="p-6">
        {title && (
          <div className="flex items-center mb-4">
            <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100">
              <i className="fas fa-exclamation-triangle text-red-600 text-xl"></i>
            </div>
          </div>
        )}
        
        <div className="text-center">
          {title && (
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {title}
            </h3>
          )}
          
          {message && (
            <p className="text-sm text-gray-500 mb-6">
              {message}
            </p>
          )}
        </div>
        
        <div className="flex space-x-3 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
          >
            {cancelText}
          </button>
          
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${confirmButtonClasses}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmationModal;
