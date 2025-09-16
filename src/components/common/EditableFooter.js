import React, { useState } from 'react';
import { StandardAlert } from '../common';

const EditableFooter = ({ 
  onSave, 
  onCancel, 
  saving = false, 
  hasChanges = false,
  saveButtonText = "Salvează",
  cancelButtonText = "Anulează",
  autoSaveMessage = "Modificările sunt salvate automat când faceți clic pe \"Salvează\".",
  className = ""
}) => {
  const [showMessage, setShowMessage] = useState(false);
  const [messageType, setMessageType] = useState('info');
  const [message, setMessage] = useState('');
  // Show auto-save message initially - DISABLED to avoid duplicate message
  // useEffect(() => {
  //   if (hasChanges && !showMessage) {
  //     setMessage(autoSaveMessage);
  //     setMessageType('info');
  //     setShowMessage(true);
  //   }
  // }, [hasChanges, autoSaveMessage, showMessage]);
  const handleSave = async () => {
    if (!onSave || saving) return;
    
    try {
      await onSave();
      // Don't show generic success message - parent components handle their own success messages
      // setMessage('Modificările au fost salvate cu succes.');
      // setMessageType('success');
      // setShowMessage(true);
      
      // // Hide success message after 3 seconds
      // setTimeout(() => {
      //   setShowMessage(false);
      // }, 3000);
    } catch (error) {
      console.error('Error saving:', error);
      setMessage(error.message || 'Eroare la salvarea modificărilor.');
      setMessageType('error');
      setShowMessage(true);
      
      // Hide error message after 5 seconds
      setTimeout(() => {
        setShowMessage(false);
      }, 5000);
    }
  };

  const handleCancel = () => {
    if (onCancel && !saving) {
      onCancel();
      setShowMessage(false);
    }
  };

  if (!hasChanges && !showMessage) {
    return null;
  }

  return (
    <div className={`fixed bottom-0 left-0 right-0 z-40 ${className}`}>
      {/* Message Bar */}
      {showMessage && (
        <div className="bg-white border-t border-gray-200 shadow-lg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <StandardAlert 
              type={messageType}
              message={message}
              className="mb-0"
            />
          </div>
        </div>
      )}
      
      {/* Action Buttons */}
      {hasChanges && (
        <div className="bg-white border-t border-gray-300 shadow-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                <i className="fas fa-info-circle text-blue-500 mr-2"></i>
                {autoSaveMessage}
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={handleCancel}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {cancelButtonText}
                </button>
                
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
                >
                  {saving ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Se salvează...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-save mr-2"></i>
                      {saveButtonText}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditableFooter;
