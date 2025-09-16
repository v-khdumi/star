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

  // Handle form submission - this is what ProductionForm expects
  const handleSubmit = async (productionData) => {
    try {
      setSaving(true);
      console.log('🎭 Submitting production data:', productionData);
      
      const newProduction = await apiAdapter.createProduction(productionData);
      
      setMessage({ 
        type: 'success', 
        text: `Spectacolul "${newProduction.title}" a fost adăugat cu succes!` 
      });
      
      // Redirect after 2 seconds
      setTimeout(() => {
        navigate('/spectacole');
      }, 2000);
      
      return newProduction;
    } catch (error) {
      console.error('❌ Error creating production:', error);
      
      // Handle different error types
      let errorMessage = 'Eroare la adăugarea spectacolului';
      
      if (error.response?.status === 401) {
        errorMessage = 'Nu aveți permisiunea să adăugați spectacole. Vă rugăm să vă autentificați din nou.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Nu aveți drepturile necesare pentru a adăuga spectacole.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({ 
        type: 'error', 
        text: errorMessage 
      });
      
      throw error; // Re-throw so ProductionForm can handle it too
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate(-1); // Go back to previous page
  };

  const clearMessage = () => {
    setMessage(null);
  };  return (
    <EntityPageLayout
      title="Adăugare Spectacol Nou"
      subtitle="Completați informațiile pentru a adăuga un spectacol nou în baza de date"
      headerActions={
        <button
          onClick={handleCancel}
          className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors"
          disabled={saving}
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
      )}

      {/* Form - Now using proper onSubmit prop */}
      <ProductionForm 
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        buttonText={saving ? 'Se salvează...' : 'Adaugă Spectacol'}
        editMode={false}
      />
    </EntityPageLayout>
  );
};

export default AddProductionPage;
