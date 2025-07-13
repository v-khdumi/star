import React, { useState, useEffect } from 'react';

/**
 * Componenta pentru notificări de confirmare cu acțiuni
 * Implementare fără dependențe externe pentru animații
 */
const ConfirmationNotification = ({ 
  isVisible, 
  title, 
  message, 
  onConfirm, 
  onCancel,
  type = 'info', // 'info', 'success', 'warning', 'error'
  confirmText = 'Confirmă',
  cancelText = 'Anulează',
  data // Date adiționale care pot fi folosite în mesaj sau transmise către handler-uri
}) => {
  // State pentru a gestiona animația
  const [isActive, setIsActive] = useState(false);
  
  useEffect(() => {
    // Când devine vizibilă, activăm animația
    if (isVisible) {
      setIsActive(true);
    } else {
      // Delayed unmount pentru a permite animația de ieșire
      const timer = setTimeout(() => {
        setIsActive(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);
  
  // Nu renderăm nimic dacă nu este vizibilă
  if (!isVisible && !isActive) return null;
  
  // Culori în funcție de tip
  const typeStyles = {
    info: 'bg-blue-100 border-blue-500 text-blue-800',
    success: 'bg-green-100 border-green-500 text-green-800',
    warning: 'bg-yellow-100 border-yellow-500 text-yellow-800',
    error: 'bg-red-100 border-red-500 text-red-800',
  };
  
  // Icoane în funcție de tip
  const typeIcons = {
    info: <i className="fas fa-info-circle text-blue-500 text-xl"></i>,
    success: <i className="fas fa-check-circle text-green-500 text-xl"></i>,
    warning: <i className="fas fa-exclamation-triangle text-yellow-500 text-xl"></i>,
    error: <i className="fas fa-exclamation-circle text-red-500 text-xl"></i>,
  };
  
  // Clasa pentru animație
  const animationClass = isVisible 
    ? 'animate-fadeInUp opacity-100 translate-y-0' 
    : 'animate-fadeOutDown opacity-0 translate-y-10';
  
  return (
    <div 
      className={`fixed bottom-4 right-4 z-50 w-96 shadow-lg transition-all duration-300 ${animationClass}`}
    >
      <div className={`rounded-lg border-l-4 p-4 ${typeStyles[type]}`}>
        <div className="flex items-start">
          <div className="flex-shrink-0 mr-3">
            {typeIcons[type]}
          </div>
          <div className="flex-1">
            {title && <div className="font-bold mb-1">{title}</div>}
            <div className="text-sm mb-3">{message}</div>
            <div className="flex justify-end gap-2">
              {onCancel && (
                <button
                  onClick={() => onCancel(data)}
                  className="px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm"
                >
                  {cancelText}
                </button>
              )}
              {onConfirm && (
                <button
                  onClick={() => onConfirm(data)}
                  className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm"
                >
                  {confirmText}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationNotification;
