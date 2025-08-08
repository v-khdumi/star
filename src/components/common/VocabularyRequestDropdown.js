import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../services/apiClient';

const VocabularyRequestDropdown = ({
  label = "Item", // Default value to prevent undefined errors
  name,
  value,
  onChange,
  options = [],
  placeholder = "Selectează...",
  error = '',
  entityType = 'work', // work, person, institution, production
  requestType = 'genre', // genre, category, language, profession, etc.
  disabled = false,
  required = false,
  compact = false,
  textSizeOverride,
  labelSizeOverride,
  hideLabel = false // New prop to hide the internal label
}) => {
  const { isEditor, isAdmin } = useAuth();
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestValue, setRequestValue] = useState('');
  const [requestDescription, setRequestDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState(false);  // Submit vocabulary request
  const handleSubmitRequest = async () => {
    if (!requestValue.trim()) return;

    setSubmitting(true);
    try {
      const response = await apiClient.post('/vocabulary-request', {
        entity_type: entityType,
        request_type: requestType,
        requested_value: requestValue.trim(),
        description: requestDescription.trim(),
      });

      if (response?.data?.success) {
        setRequestSuccess(true);        setTimeout(() => {
          setShowRequestModal(false);
          setRequestValue('');
          setRequestDescription('');
          setRequestSuccess(false);
        }, 2000);
      } else {
        alert(`Eroare la trimiterea cererii: ${response?.data?.message || 'Eroare necunoscută'}`);
      }
    } catch (error) {
      console.error('Error submitting vocabulary request:', error);
      
      // Handle specific error types
      if (error.response?.status === 409) {
        const errorMessage = error.response?.data?.error || 'Acest item există deja sau este în așteptarea aprobării';
        alert(`⚠️ ${errorMessage}`);
      } else if (error.response?.status === 400) {
        alert('❌ Date invalide. Vă rugăm completați toate câmpurile obligatorii.');
      } else if (error.response?.status === 401) {
        alert('❌ Nu sunteți autentificat. Vă rugăm să vă logați din nou.');
      } else if (error.response?.status === 403) {
        alert('❌ Nu aveți permisiuni pentru această acțiune.');
      } else {
        alert('❌ Eroare la trimiterea cererii. Încercați din nou.');
      }
    } finally {
      setSubmitting(false);
    }
  };  return (
    <div>
      {!hideLabel && (
        <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || (compact ? 'text-xs' : 'text-sm')}`}>
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      
      <div className="relative">
        <select
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          className={`w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent ${textSizeOverride || (compact ? 'text-xs' : 'text-sm')} ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        
        {/* Request new vocabulary button - only show for editors/admins */}
        {(isEditor() || isAdmin()) && !disabled && (
          <button
            type="button"
            onClick={() => setShowRequestModal(true)}
            className="absolute right-8 top-1/2 transform -translate-y-1/2 text-blue-600 hover:text-blue-800 text-xs"
            title={`Cere ${label ? label.toLowerCase() : 'item'} nou`}
          >
            <i className="fas fa-plus-circle"></i>
          </button>
        )}
      </div>
      
      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}

      {/* Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              {requestSuccess ? (
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-check text-green-600 text-2xl"></i>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Cerere trimisă cu succes!
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Cererea pentru "{requestValue}" a fost trimisă către administrator pentru aprobare.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-4">                    <h3 className="text-lg font-semibold text-gray-900">
                      Cere {label ? label.toLowerCase() : 'item'} nou
                    </h3>
                    <button
                      onClick={() => setShowRequestModal(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    <div>                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {label} nou *
                      </label>
                      <input
                        type="text"
                        value={requestValue}
                        onChange={(e) => setRequestValue(e.target.value)}
                        placeholder={`Introdu ${label.toLowerCase()} nou...`}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        autoFocus
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Descriere (opțional)
                      </label>
                      <textarea
                        value={requestDescription}
                        onChange={(e) => setRequestDescription(e.target.value)}
                        placeholder="Descriere sau justificare pentru această cerere..."
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent resize-none"
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      type="button"
                      onClick={() => setShowRequestModal(false)}
                      className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
                      disabled={submitting}
                    >
                      Anulează
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitRequest}
                      disabled={!requestValue.trim() || submitting}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                    >
                      {submitting ? (
                        <>
                          <i className="fas fa-spinner fa-spin mr-2"></i>
                          Trimite...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-paper-plane mr-2"></i>
                          Trimite cererea
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VocabularyRequestDropdown;
