import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EntityPageLayout from '../../components/layout/EntityPageLayout';
import { StandardAlert } from '../../components/common';
import ProductionForm from '../../components/productions/ProductionForm';
import apiAdapter from '../../services/apiAdapter';

const AddProductionPage = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSuccess = (newProduction) => {
    setMessage({ 
      type: 'success', 
      text: `Spectacolul "${newProduction.title}" a fost adăugat cu succes!` 
    });
      // Redirect after 2 seconds
    setTimeout(() => {
      navigate('/spectacole');
    }, 2000);
  };

  const handleError = (error) => {
    setMessage({ 
      type: 'error', 
      text: error.message || 'Eroare la adăugarea spectacolului' 
    });
  };
  const handleCancel = () => {
    navigate(-1); // Go back to previous page
  };

  const clearMessage = () => {
    setMessage(null);
  };

  // Handle form submission - CRITICAL FIX for onSubmit issue
  const handleFormSubmit = async (formData) => {
    console.log('🎭 AddProductionPage - handleFormSubmit called with:', formData);
    
    try {
      setSaving(true);
      
      // Call API to create new production
      const response = await apiAdapter.createProduction(formData);
      
      console.log('✅ AddProductionPage - Production creation response:', response);
      
      if (response.success && response.data) {
        // Success - call the success handler
        handleSuccess(response.data);
      } else {
        // Handle API error response
        throw new Error(response.error || 'Failed to create production');
      }
      
    } catch (error) {
      console.error('❌ AddProductionPage - Error creating production:', error);
      handleError(error);
    } finally {
      setSaving(false);
    }
  };return (
    <EntityPageLayout
      title="Adăugare Spectacol Nou"
      subtitle="Completați informațiile pentru a adăuga un spectacol nou în baza de date"
      headerActions={
        <button
          onClick={handleCancel}
          className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors"
        >
          <i className="fas fa-arrow-left mr-2"></i>
          Înapoi
        </button>
      }
    >
      {/* Message display */}
      {message && (
        <StandardAlert 
          type={message.type} 
          message={message.text}
          onClose={clearMessage}
        />
      )}      {/* Form - Direct in layout, no extra cards */}
      <ProductionForm 
        onSubmit={handleFormSubmit}
        onSuccess={handleSuccess}
        onError={handleError}
        onCancel={handleCancel}
        saving={saving}
        setSaving={setSaving}
        isFullPage={true}
      />
    </EntityPageLayout>
  );
};

export default AddProductionPage;
