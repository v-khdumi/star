import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import ProductionForm from '../../components/productions/ProductionForm';
import apiAdapter from '../../services/apiAdapter';

const EditProductionPage = () => {
  console.log('🚀 EditProductionPage - Starting component render');
  console.log('📝 EditProductionPage - Component loaded');
  console.log('📝 EditProductionPage - Local storage token:', localStorage.getItem('token'));
  const navigate = useNavigate();
  const { id } = useParams();
  console.log('📝 EditProductionPage - Params:', { id });
  console.log('🔍 EditProductionPage - Current URL:', window.location.href);
  console.log('🔍 EditProductionPage - React Router match:', { id });
  
  const [production, setProduction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const fetchProduction = async () => {
      try {
        setLoading(true);
        const response = await apiAdapter.getProduction(id);
        if (response.success) {
          setProduction(response.data);
        } else {
          setMessage({ 
            type: 'error', 
            text: 'Spectacolul nu a putut fi găsit' 
          });
        }
      } catch (error) {
        console.error('Error fetching production:', error);
        setMessage({ 
          type: 'error', 
          text: 'Eroare la încărcarea datelor spectacolului' 
        });
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProduction();
    }  }, [id]);

  if (loading) {
    return (
      <StandardPageLayout 
        title="Editează spectacolul"
        subtitle="Se încarcă datele..."
        icon="fas fa-theater-masks"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Spectacole', to: '/spectacole' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
            <p className="text-gray-600">Se încarcă datele spectacolului...</p>
          </div>
        </div>
      </StandardPageLayout>
    );
  }

  if (!production) {
    return (
      <StandardPageLayout 
        title="Editează spectacolul"
        subtitle="Eroare"
        icon="fas fa-theater-masks"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Spectacole', to: '/spectacole' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
            <p className="text-red-600 mb-4">Spectacolul nu a putut fi găsit</p>
            <button
              onClick={() => navigate('/spectacole')}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Înapoi la spectacole
            </button>
          </div>
        </div>
      </StandardPageLayout>    );
  }  // Handle successful form submission
  const handleFormSubmit = async (formData) => {
    try {
      console.log('📝 Updating production:', formData);
      const response = await apiAdapter.updateProduction(id, formData);
      
      if (response.success) {
        setMessage({ 
          type: 'success', 
          text: 'Spectacolul a fost actualizat cu succes!' 
        });
        // Clear success message after 5 seconds
        setTimeout(() => {
          setMessage(null);
        }, 5000);
      } else {
        setMessage({ 
          type: 'error', 
          text: response.error || 'Eroare la actualizare' 
        });
      }
    } catch (error) {
      console.error('Error updating production:', error);
      setMessage({ 
        type: 'error', 
        text: 'Eroare la actualizarea spectacolului' 
      });
    }
  };

  // Handle form cancellation
  const handleFormCancel = () => {
    navigate('/spectacole');
  };

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Editează spectacolul" 
      subtitle={production?.title || production?.data?.title || ''}
      icon="fas fa-theater-masks"
      breadcrumbs={[
        { label: 'Acasă', to: '/' },
        { label: 'Spectacole', to: '/spectacole' },
        { label: production?.title || production?.data?.title || 'Editează', to: null }
      ]}
      showBackButton={true}
    >
      <div className="max-w-7xl mx-auto">
        {/* Message display */}
        {message && (
          <div className={`mb-6 p-4 rounded-md flex items-center gap-2 ${
            message.type === 'success' 
              ? 'bg-green-100 border border-green-400 text-green-700' 
              : 'bg-red-100 border border-red-400 text-red-700'
          }`}>
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`}></i>
            {message.text}
          </div>
        )}

        {/* Production Form */}
        <div className="bg-white shadow-lg rounded-lg">
          <ProductionForm
            production={production?.data || production}
            editMode={true}
            onSubmit={handleFormSubmit}
            onCancel={handleFormCancel}
            buttonText="Actualizează spectacolul"
            isFullPage={true}
          />        </div>
      </div>
    </StandardPageLayout>
  );
};

export default EditProductionPage;
