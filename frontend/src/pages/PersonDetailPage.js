import React from 'react';
import { useParams } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';
import PersonPerformanceManager from '../components/persons/PersonPerformanceManager';

const PersonDetailPage = () => {
  const { id } = useParams();
  
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: '/persoane' },
    { label: 'Detalii' },
  ];
  
  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Detalii Persoană" 
      subtitle="Vizualizează informațiile complete despre această persoană"
      icon="fas fa-user"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <div className="space-y-8">
        <StandardCard>
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Informații generale</h2>
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-user text-primary-600 text-2xl"></i>
            </div>
            <p className="text-gray-600 mb-2">ID Persoană: <strong>{id}</strong></p>
            <p className="text-gray-500">Încărcăm detaliile persoanei...</p>
          </div>
        </StandardCard>
        
        {/* Person Performance Management */}
        <StandardCard>
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Managementul reprezentațiilor</h2>
          <PersonPerformanceManager personId={id} />
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default PersonDetailPage;