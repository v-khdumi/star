import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EntityPageLayout from '../../components/layout/EntityPageLayout';
import WorkForm from '../../components/works/WorkForm';
import apiAdapter from '../../services/apiAdapter';

const AddWorkPage = () => {
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFormSubmit = async (data) => {
    if (!canManageContent()) {
      setError('Nu aveți permisiunea să adăugați lucrări.');
      return;
    }

    setIsLoading(true);
    setError('');
      try {
      console.log('📝 Submitting new work:', data);
      
      // Create new work - call API directly (no approval flow)
      const response = await apiAdapter.createWork(data);
        console.log('✅ Work created successfully:', response);
      console.log('🔍 Full response structure:', JSON.stringify(response, null, 2));
      console.log('🔍 response.data:', response.data);
      console.log('🔍 response.data.id:', response?.data?.id);
      
      // Extract work ID from response
      const workId = response?.data?.id || response?.id;
      
      console.log('🎯 Extracted workId:', workId);
      
      if (!workId) {
        console.error('❌ No work ID returned from API:', response);
        console.error('❌ Full response dump:', JSON.stringify(response, null, 2));
        setError('Lucrarea a fost salvată dar nu s-a putut naviga la pagina ei.');
        return;
      }
      
      setSuccess('Lucrarea a fost adăugată cu succes.');
      
      // Redirect to the newly created work's detail page
      setTimeout(() => {
        navigate(`/lucrari/${workId}`);
      }, 1500);
      
    } catch (error) {
      console.error('❌ Error creating work:', error);
      
      // Handle duplicate detection
      if (error.status === 409 && error.data) {
        setError(`Lucrare similară detectată: ${error.data.message || 'Există deja o lucrare cu acest nume.'}`);
      } else {
        setError(error.message || 'Eroare la salvarea lucrării.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/lucrari');
  };  return (
    <EntityPageLayout
      title="Adaugă lucrare nouă"
      subtitle="Completați informațiile despre noua lucrare"
      headerActions={
        <button
          onClick={handleCancel}
          className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors flex items-center gap-2"
        >
          <i className="fas fa-arrow-left"></i>
          Înapoi la lucrări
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

      {/* Work Form - Direct in layout */}
      <WorkForm
        work={null}
        editMode={false}
        onSubmit={handleFormSubmit}
        onCancel={handleCancel}
        buttonText={isLoading ? 'Se salvează...' : 'Adaugă lucrarea'}
        isFullPage={true}
      />
    </EntityPageLayout>
  );
};

export default AddWorkPage;
