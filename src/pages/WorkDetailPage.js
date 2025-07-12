import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert } from '../components/common';
import apiClient from '../services/apiClient';

const WorkDetailPage = () => {
  const { id } = useParams();
  const [work, setWork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchWorkDetails = async () => {
      try {
        setLoading(true);
        
        // Fetch work details directly from API endpoint
        const workResponse = await apiClient.get(`/works/${id}`);
        if (workResponse.data && workResponse.data.data) {
          setWork(workResponse.data.data);
        } else {
          setError('Lucrarea nu a fost găsită.');
        }
        
      } catch (err) {
        console.error('Error fetching work details:', err);
        setError('Eroare la încărcarea detaliilor lucrării.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchWorkDetails();
  }, [id]);

  if (loading) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Lucrare" 
        subtitle="Încărcăm informațiile lucrării..."
        icon="fas fa-book"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Lucrări', to: '/lucrari' },
          { label: 'Detalii' },
        ]}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-gray-500">Se încarcă detaliile lucrării...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }

  if (error || !work) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare" 
        subtitle="Nu s-au putut încărca informațiile"
        icon="fas fa-exclamation-triangle"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Lucrări', to: '/lucrari' },
          { label: 'Eroare' },
        ]}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
            </div>
            <p className="text-gray-600 mb-2">{error || 'Lucrarea nu a fost găsită.'}</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări', to: '/lucrari' },
    { label: work.name_ro || work.title || 'Detalii' },
  ];

  // Format dates
  const getFormattedDate = (dateString) => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return dateString;
    }
  };

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={work.name_ro || work.title || 'Lucrare'}
      subtitle={work.author_name || 'Detalii lucrare'}
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <div className="space-y-8">
        {/* Profile Header Card */}
        <StandardCard>
          <div className="relative">
            {/* Header Background */}
            <div className="relative h-32 bg-gradient-to-r from-indigo-700 to-blue-500 -mx-6 -mt-6 rounded-t-lg">
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
              
              {/* Book Icon */}
              <div className="absolute -bottom-12 left-6 w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white flex items-center justify-center">
                <i className="fas fa-book text-4xl text-indigo-600"></i>
              </div>
              
              {/* Title and Author */}
              <div className="absolute bottom-3 left-32 right-6 text-white">
                <h1 className="text-xl font-bold">{work.name_ro || work.title || 'Lucrare'}</h1>
                {work.author_name && (
                  <p className="text-indigo-100 font-medium text-sm">{work.author_name}</p>
                )}
              </div>
            </div>
            
            {/* Space for book icon */}
            <div className="h-12"></div>
          </div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Quick Information */}
          <div className="lg:col-span-1 space-y-6">
            {/* Basic Information */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-3 text-sm">
                {work.name_original && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Titlu original:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.name_original}</div>
                  </div>
                )}
                
                {(work.yearWritten || work.year_written) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An publicare:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.yearWritten || work.year_written}</div>
                  </div>
                )}
                
                {work.type && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Tip lucrare:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.type}</div>
                  </div>
                )}
                
                {work.genre && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Gen:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.genre}</div>
                  </div>
                )}
                
                {work.language && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Limbă:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.language}</div>
                  </div>
                )}
              </div>
            </StandardCard>
            
            {/* Publishing Details */}
            {(work.publisher || work.city || work.country || work.pages || work.isbn) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Detalii publicare
                </h3>
                
                <div className="space-y-3 text-sm">
                  {work.publisher && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Editura:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.publisher}</div>
                    </div>
                  )}
                  
                  {work.country && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Țară:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.country}</div>
                    </div>
                  )}
                  
                  {work.city && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Oraș:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.city}</div>
                    </div>
                  )}
                  
                  {work.pages && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Nr. pagini:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.pages}</div>
                    </div>
                  )}
                  
                  {work.isbn && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">ISBN:</div>
                      <div className="text-gray-900 font-medium flex-1">{work.isbn}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}
            
            {/* Metadata */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-cog text-indigo-500 mr-2"></i>
                Metadata
              </h3>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-start">
                  <div className="text-gray-500 w-28 flex-shrink-0">ID:</div>
                  <div className="text-gray-900 font-medium flex-1">#{work.id}</div>
                </div>
                
                {work.status && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Status:</div>
                    <div className="text-gray-900 font-medium flex-1">{work.status}</div>
                  </div>
                )}
                
                {(work.createdAt || work.created_at) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Creat la:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {getFormattedDate(work.createdAt || work.created_at)}
                    </div>
                  </div>
                )}
                
                {(work.updatedAt || work.updated_at) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Actualizat la:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {getFormattedDate(work.updatedAt || work.updated_at)}
                    </div>
                  </div>
                )}
              </div>
            </StandardCard>
          </div>
          
          {/* Right Column - Detailed Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            {work.description && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {work.description}
                </div>
              </StandardCard>
            )}
            
            {/* Notes */}
            {work.notes && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-sticky-note text-indigo-500 mr-2"></i>
                  Note
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {work.notes}
                </div>
              </StandardCard>
            )}
            
            {/* Actions */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-tools text-indigo-500 mr-2"></i>
                Acțiuni
              </h3>
              <div className="space-y-2">
                <Link
                  to="/lucrari"
                  className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <i className="fas fa-arrow-left mr-2"></i>
                  Înapoi la lucrări
                </Link>
              </div>
            </StandardCard>
          </div>
        </div>
      </div>
    </StandardPageLayout>
  );
};

export default WorkDetailPage;