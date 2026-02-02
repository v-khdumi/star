import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EntityPageLayout from '../../components/layout/EntityPageLayout';
import ProductionForm from '../../components/productions/ProductionForm';
import apiAdapter from '../../services/apiAdapter';

const AddProductionPage = () => {
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFormSubmit = async (data) => {
    if (!canManageContent()) {
      setError('Nu aveți permisiunea să adăugați spectacole.');
      return;
    }

    setIsLoading(true);
    setError('');
    
    try {
      console.log('📝 Submitting new production:', data);
      
      // Create new production - call API directly
      const response = await apiAdapter.createProduction(data);
      console.log('✅ Production created successfully:', response);
      
      // Extract production ID from response
      const productionId = response?.data?.id || response?.id;
      
      if (!productionId) {
        console.error('❌ No production ID returned from API:', response);
        setError('Spectacolul a fost salvat dar nu s-a putut naviga la pagina lui.');
        return;
      }
      
      // Handle spectacol coupé - save coupe parts if any
      if (data.coupe_part_ids && data.coupe_part_ids.length > 0) {
        console.log('🎭 Saving coupe parts:', data.coupe_part_ids);
        try {
          await apiAdapter.put(`/productions/${productionId}/coupe-parts`, {
            part_ids: data.coupe_part_ids
          });
          console.log('✅ Coupe parts saved successfully');
        } catch (coupeError) {
          console.error('⚠️ Error saving coupe parts:', coupeError);
          // Don't fail the whole operation, just log the error
        }
      }
      
      setSuccess('Spectacolul a fost adăugat cu succes. Puteți continua editarea.');
      
      // Redirect to the edit page so user can continue filling in other tabs
      setTimeout(() => {
        navigate(`/spectacole/${productionId}/edit`);
      }, 1500);
      
    } catch (error) {
      console.error('❌ Error creating production:', error);
      
      // Handle duplicate detection
      if (error.status === 409 && error.data) {
        setError(`Spectacol similar detectat: ${error.data.message || 'Există deja un spectacol cu acest nume.'}`);
      } else {
        setError(error.message || 'Eroare la salvarea spectacolului.');
      }
    } finally {
      setIsLoading(false);
    }
  };
  const handleCancel = () => {
    navigate('/spectacole');
  };

  return (
    <EntityPageLayout
      title="Adaugă spectacol nou"
      subtitle="Completați informațiile despre noul spectacol"
      headerActions={
        <button
          onClick={handleCancel}
          className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors flex items-center gap-2"
        >
          <i className="fas fa-arrow-left"></i>
          Înapoi la spectacole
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

      {/* Production Form */}
      <ProductionForm
        production={null}
        editMode={false}
        onSubmit={handleFormSubmit}
        onCancel={handleCancel}
        buttonText={isLoading ? 'Se salvează...' : 'Adaugă spectacolul'}
        isFullPage={true}
      />
    </EntityPageLayout>
  );
};

export default AddProductionPage;
