import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EntityPageLayout from '../../components/layout/EntityPageLayout';
import { StandardAlert } from '../../components/common';
import PersonForm from '../../components/persons/PersonForm.new';
import apiAdapter from '../../services/apiAdapter';

const AddPersonPage = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Handle form submission - this is what PersonForm expects
  const handleSubmit = async (personData) => {
    try {
      setSaving(true);
      console.log('👤 Submitting person data:', personData);
      
      const newPerson = await apiAdapter.createPerson(personData);
      
      setMessage({ 
        type: 'success', 
        text: `Persoana "${newPerson.first_name} ${newPerson.last_name}" a fost adăugată cu succes!` 
      });
      
      // Redirect after 2 seconds
      setTimeout(() => {
        navigate('/persoane');
      }, 2000);
      
      return newPerson;
    } catch (error) {
      console.error('❌ Error creating person:', error);
      
      // Handle different error types
      let errorMessage = 'Eroare la adăugarea persoanei';
      
      if (error.response?.status === 401) {
        errorMessage = 'Nu aveți permisiunea să adăugați persoane. Vă rugăm să vă autentificați din nou.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Nu aveți drepturile necesare pentru a adăuga persoane.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({ 
        type: 'error', 
        text: errorMessage 
      });
      
      throw error; // Re-throw so PersonForm can handle it too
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
      title="Adăugare Persoană Nouă"
      subtitle="Completați informațiile pentru a adăuga o persoană nouă în baza de date"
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
      <PersonForm 
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        buttonText={saving ? 'Se salvează...' : 'Adaugă Persoană'}
        editMode={false}
      />
    </EntityPageLayout>
  );
};

export default AddPersonPage;
