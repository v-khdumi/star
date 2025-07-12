import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert } from '../components/common';
import ProductionHierarchyViewer from '../components/productions/ProductionHierarchyViewer';

const ProductionDetailPage = () => {
  const { id } = useParams();
  const [production, setProduction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProduction = async () => {
      try {
        const res = await axios.get(`/api/productions/${id}`);
        setProduction(res.data);
      } catch (err) {
        setError('Eroare la încărcarea detaliilor spectacolului.');
      }
      setLoading(false);
    };
    fetchProduction();
  }, [id]);  if (loading) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Detalii' },
    ];

    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Spectacol" 
        subtitle="Vizualizează informațiile complete despre acest spectacol"
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Încărcăm detaliile spectacolului...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
  if (error) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Detalii' },
    ];

    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Spectacol" 
        subtitle="Vizualizează informațiile complete despre acest spectacol"
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <StandardAlert variant="error" dismissible onDismiss={() => setError(null)}>
          {error}
        </StandardAlert>
      </StandardPageLayout>
    );
  }

  if (!production) {
    return null;
  }  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole', to: '/spectacole' },
    { label: production.title },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={production.title} 
      subtitle="Detalii complete despre spectacol"
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <div className="space-y-6">
        <StandardCard>
          <div className="flex flex-col md:flex-row gap-8">
            {/* Left column - Poster image */}
            <div className="w-full md:w-1/3 lg:w-1/4">
              {production.images && production.images.length > 0 ? (
                <div className="aspect-[3/4] rounded-lg border border-gray-300 overflow-hidden bg-gray-100">
                  <img 
                    src={production.images[0].url} 
                    alt={`Afiș pentru ${production.title}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/images/profile-placeholder.jpg';
                      e.target.className = "w-full h-full object-contain opacity-50";
                    }}
                  />
                </div>
              ) : (
                <div className="aspect-[3/4] rounded-lg border border-gray-300 bg-gray-100 flex items-center justify-center">
                  <i className="fas fa-theater-masks text-gray-300 text-5xl"></i>
                </div>
              )}
            </div>
            
            {/* Right column - Production details */}
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-2 text-gray-800">{production.title}</h2>
              {production.originalTitle && (
                <h3 className="text-lg text-gray-600 mb-4">{production.originalTitle}</h3>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Data premierei</label>
                  <p className="text-gray-900">
                    {production.premiereDate 
                      ? new Date(production.premiereDate).toLocaleDateString('ro-RO', { 
                          day: 'numeric', 
                          month: 'long', 
                          year: 'numeric' 
                        })
                      : '-'
                    }
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Sala premierei</label>
                  <p className="text-gray-900">{production.salaPremierei || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Instituție</label>
                  <p className="text-gray-900">{production.institution?.name || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Tip spectacol</label>
                  <p className="text-gray-900">{production.type || '-'}</p>
                </div>
              </div>
              
              {production.description && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-600 mb-2">Descriere</label>
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <p className="text-gray-900">{production.description}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </StandardCard>
        
        {/* Additional images section (if there are more than one) */}
        {production.images && production.images.length > 1 && (
          <StandardCard>
            <h3 className="text-xl font-semibold mb-4 text-gray-800">Galerie imagini</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {production.images.slice(1).map(img => (
                <div key={img.id || img.url} className="border rounded-lg overflow-hidden bg-gray-50">
                  <div className="h-48 overflow-hidden">
                    <img 
                      src={img.url} 
                      alt={img.caption || ''}
                      className="w-full h-full object-cover" 
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/profile-placeholder.jpg';
                        e.target.className = "w-full h-full object-contain opacity-50";
                      }}
                    />
                  </div>
                  <div className="p-3">
                    {img.caption && (
                      <p className="text-sm text-gray-700 mb-1">{img.caption}</p>
                    )}
                    {img.source && (
                      <p className="text-xs text-gray-500 italic">Sursă: {img.source}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </StandardCard>
        )}
        
        {/* Production Hierarchy Viewer */}
        <StandardCard>
          <h3 className="text-xl font-semibold mb-4 text-gray-800">Structura spectacolului</h3>
          <ProductionHierarchyViewer productionId={id} />
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default ProductionDetailPage;