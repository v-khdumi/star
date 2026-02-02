import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EntityPageLayout from '../../components/layout/EntityPageLayout';
import InstitutionForm from '../../components/institutions/InstitutionForm';
import apiAdapter from '../../services/apiAdapter';

const AddInstitutionPage = () => {
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFormSubmit = async (data) => {
    if (!canManageContent()) {
      setError('Nu aveți permisiunea să adăugați instituții.');
      return;
    }

    setIsLoading(true);
    setError('');
      try {
      console.log('📝 Submitting new institution:', data);
      
      // Create new institution - call API directly
      const response = await apiAdapter.createInstitution(data);
      console.log('✅ Institution created successfully:', response);
      
      // Extract institution ID from response
      const institutionId = response?.data?.id || response?.id;
      
      if (!institutionId) {
        console.error('❌ No institution ID returned from API:', response);
        setError('Instituția a fost salvată dar nu s-a putut naviga la pagina ei.');
        return;
      }
      
      setSuccess('Instituția a fost adăugată cu succes.');
      
      // Redirect to the newly created institution's detail page
      setTimeout(() => {
        navigate(`/institutii/${institutionId}`);
      }, 1500);
      
    } catch (error) {
      console.error('❌ Error creating institution:', error);
      
      // Handle duplicate detection
      if (error.status === 409 && error.data) {
        setError(`Instituție similară detectată: ${error.data.message || 'Există deja o instituție cu acest nume.'}`);
      } else {
        setError(error.message || 'Eroare la salvarea instituției.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/institutii');
  };  return (
    <EntityPageLayout
      title="Adaugă instituție nouă"
      subtitle="Completați informațiile despre noua instituție"
      headerActions={
        <button
          onClick={handleCancel}
          className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors flex items-center gap-2"
        >
          <i className="fas fa-arrow-left"></i>
          Înapoi la instituții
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

      {/* Institution Form - Direct in layout */}
      <InstitutionForm
        institution={null}
        editMode={false}
        onSubmit={handleFormSubmit}
        onCancel={handleCancel}
        buttonText={isLoading ? 'Se salvează...' : 'Adaugă instituția'}
        isFullPage={true}
      />
    </EntityPageLayout>
  );
};

export default AddInstitutionPage;
