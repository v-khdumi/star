import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EntityPageLayout from '../../components/layout/EntityPageLayout';
import { StandardAlert } from '../../components/common';
import PersonForm from '../../components/persons/PersonForm.new';

const AddPersonPage = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSuccess = (newPerson) => {
    setMessage({ 
      type: 'success', 
      text: `Persoana "${newPerson.first_name} ${newPerson.last_name}" a fost adăugată cu succes!` 
    });
      // Redirect after 2 seconds
    setTimeout(() => {
      navigate('/persoane');
    }, 2000);
  };

  const handleError = (error) => {
    setMessage({ 
      type: 'error', 
      text: error.message || 'Eroare la adăugarea persoanei' 
    });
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
        >
          <i className="fas fa-arrow-left mr-2"></i>
          Înapoi
        </button>
      }
    >      {/* Message display */}
      {message && (
        <StandardAlert 
          type={message.type} 
          message={message.text}
          onClose={clearMessage}
        />
      )}

      {/* Form - Direct in layout, no extra cards */}
      <PersonForm 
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

export default AddPersonPage;
