import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EntityPageLayout from '../../components/layout/EntityPageLayout';
import PersonForm from '../../components/persons/PersonForm.new';
import apiAdapter from '../../services/apiAdapter';

const AddPersonPage = () => {
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFormSubmit = async (data) => {
    if (!canManageContent()) {
      setError('Nu aveți permisiunea să adăugați persoane.');
      return;
    }

    setIsLoading(true);
    setError('');
    
    try {
      console.log('📝 Submitting new person:', data);
      
      // Create new person - call API directly
      const response = await apiAdapter.createPerson(data);
      console.log('✅ Person created successfully:', response);
      
      // Extract person ID from response
      const personId = response?.data?.id || response?.id;
      
      if (!personId) {
        console.error('❌ No person ID returned from API:', response);
        setError('Persoana a fost salvată dar nu s-a putut naviga la pagina ei.');
        return;
      }
      
      setSuccess('Persoana a fost adăugată cu succes.');
      
      // Redirect to the newly created person's detail page
      setTimeout(() => {
        navigate(`/persoane/${personId}`);
      }, 1500);
      
    } catch (error) {
      console.error('❌ Error creating person:', error);
      
      // Handle duplicate detection
      if (error.status === 409 && error.data) {
        setError(`Persoană similară detectată: ${error.data.message || 'Există deja o persoană cu acest nume.'}`);
      } else {
        setError(error.message || 'Eroare la salvarea persoanei.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/persoane');
  };  return (
    <EntityPageLayout
      title="Adaugă persoană nouă"
      subtitle="Completați informațiile despre noua persoană"
      headerActions={
        <button
          onClick={handleCancel}
          className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors flex items-center gap-2"
        >
          <i className="fas fa-arrow-left"></i>
          Înapoi la persoane
        </button>
      }
    >
      {/* Success Message */}
      {success && (
        <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded-md flex items-center gap-2">
          <i className="fas fa-check-circle"></i>
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-md flex items-center gap-2">
          <i className="fas fa-exclamation-circle"></i>
          {error}
        </div>
      )}

      {/* Person Form - Direct in layout */}
      <PersonForm
        person={null}
        editMode={false}
        onSubmit={handleFormSubmit}
        onCancel={handleCancel}
        buttonText={isLoading ? 'Se salvează...' : 'Adaugă persoana'}
        isFullPage={true}
      />
    </EntityPageLayout>
  );
};

export default AddPersonPage;
