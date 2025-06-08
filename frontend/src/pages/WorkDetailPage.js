import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert } from '../components/common';
import WorkPerformanceManager from '../components/works/WorkPerformanceManager';

const WorkDetailPage = () => {
  const { id } = useParams();
  const [work, setWork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchWork = async () => {
      try {
        const res = await axios.get(`/api/works/${id}`);
        setWork(res.data);
      } catch (err) {
        setError('Eroare la încărcarea detaliilor lucrării.');
      }
      setLoading(false);
    };
    fetchWork();
  }, [id]);  if (loading) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Lucrări', to: '/lucrari' },
      { label: 'Detalii' },
    ];

    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Lucrare" 
        subtitle="Vizualizează informațiile complete despre această lucrare"
        icon="fas fa-book"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Încărcăm detaliile lucrării...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
  if (error) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Lucrări', to: '/lucrari' },
      { label: 'Detalii' },
    ];

    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Lucrare" 
        subtitle="Vizualizează informațiile complete despre această lucrare"
        icon="fas fa-book"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <StandardAlert variant="error" dismissible onDismiss={() => setError(null)}>
          {error}
        </StandardAlert>
      </StandardPageLayout>
    );
  }

  if (!work) {
    return null;
  }  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări', to: '/lucrari' },
    { label: work.title },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={work.title} 
      subtitle="Detalii complete despre lucrare"
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <div className="space-y-6">
        <StandardCard>
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Informații generale</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600">Titlu</label>
              <p className="text-gray-900">{work.title}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">Titlu original</label>
              <p className="text-gray-900">{work.originalTitle || '-'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">An publicare</label>
              <p className="text-gray-900">{work.publicationYear || '-'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">Autor(i)</label>
              <p className="text-gray-900">
                {work.authors && work.authors.length > 0 ? work.authors.map(a => a.name).join(', ') : '-'}
              </p>
            </div>
          </div>
          {work.description && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-600 mb-2">Descriere</label>
              <p className="text-gray-900">{work.description}</p>
            </div>
          )}
        </StandardCard>

        {/* Images */}
        {work.images && work.images.length > 0 && (
          <StandardCard>
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Imagini</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {work.images.map(img => (
                <div key={img.id || img.url} className="border rounded-lg overflow-hidden bg-gray-50">
                  <img 
                    src={img.url} 
                    alt={img.caption || ''} 
                    className="w-full h-48 object-cover"
                  />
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
        
        {/* Work Performance Management */}
        <StandardCard>
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Managementul reprezentațiilor</h2>
          <WorkPerformanceManager workId={id} />
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default WorkDetailPage;