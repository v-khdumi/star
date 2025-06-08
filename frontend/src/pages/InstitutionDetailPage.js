import React from 'react';
import { useParams } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';

const InstitutionDetailPage = () => {
  const { id } = useParams();
  
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Instituții', to: '/institutii' },
    { label: 'Detalii' },
  ];
  
  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Detalii Instituție" 
      subtitle="Vizualizează informațiile complete despre această instituție"
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <StandardCard>
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Informații generale</h2>
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-building text-primary-600 text-2xl"></i>
          </div>
          <p className="text-gray-600 mb-2">ID Instituție: <strong>{id}</strong></p>
          <p className="text-gray-500">Încărcăm detaliile instituției...</p>
        </div>
      </StandardCard>
    </StandardPageLayout>
  );
};

export default InstitutionDetailPage;