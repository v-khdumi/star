import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';
import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
import SocialShareButtons from '../components/common/SocialShareButtons';

const InstitutionDetailPage = () => {
  const { id } = useParams();
  const [institution, setInstitution] = useState(null);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    const fetchInstitutionDetails = async () => {
      try {
        setLoading(true);
        console.log('Fetching institution with ID:', id);
        
        // Use apiAdapter to get all institutions and filter by ID
        const response = await apiAdapter.getInstitutions();
        console.log('All institutions response:', response);
        
        if (response.data && Array.isArray(response.data)) {
          // Find the institution with matching ID
          const foundInstitution = response.data.find(inst => 
            String(inst.id) === String(id)
          );
          
          console.log('Found institution:', foundInstitution);
          console.log('Institution fields:', Object.keys(foundInstitution || {}));
          
          if (foundInstitution) {
            setInstitution(foundInstitution);
          } else {
            setError('Instituția nu a fost găsită.');
          }
        } else {
          setError('Eroare la încărcarea datelor.');
        }        // Fetch related persons using same endpoint as ProfileModal
        try {
          console.log('🔍 InstitutionDetailPage: Fetching related persons for institution ID:', id);
          const personsResponse = await apiClient.get(`/institutions/${id}/persons`);
          console.log('👥 InstitutionDetailPage: Related persons response:', personsResponse.data);
          if (personsResponse.data && personsResponse.data.success) {
            setRelatedPersons(personsResponse.data.persons || []);
            console.log('✅ InstitutionDetailPage: Set related persons:', personsResponse.data.persons?.length || 0, 'items');
          }
        } catch (personsError) {
          console.warn('❌ InstitutionDetailPage: Could not load related persons:', personsError);
        }

        // Fetch related productions using same endpoint as ProfileModal
        try {
          console.log('🔍 InstitutionDetailPage: Fetching related productions for institution ID:', id);
          const productionsResponse = await apiClient.get(`/institutions/${id}/productions`);
          console.log('🎭 InstitutionDetailPage: Related productions response:', productionsResponse.data);
          if (productionsResponse.data && productionsResponse.data.success) {
            setRelatedProductions(productionsResponse.data.productions || []);
            console.log('✅ InstitutionDetailPage: Set related productions:', productionsResponse.data.productions?.length || 0, 'items');
          }
        } catch (productionsError) {
          console.warn('❌ InstitutionDetailPage: Could not load related productions:', productionsError);
        }
        
      } catch (err) {
        console.error('Error fetching institution details:', err);
        setError('Eroare la încărcarea detaliilor instituției.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchInstitutionDetails();
  }, [id]);

  if (loading) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Instituție" 
        subtitle="Încărcăm informațiile instituției..."
        icon="fas fa-building"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Detalii', to: null },
        ]}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-gray-500">Se încarcă detaliile instituției...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }

  if (error || !institution) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare" 
        subtitle="Nu s-au putut încărca informațiile"
        icon="fas fa-exclamation-triangle"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Eroare', to: null },
        ]}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
            </div>
            <p className="text-gray-600 mb-2">{error || 'Instituția nu a fost găsită.'}</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Instituții', to: '/institutii' },
    { label: institution.name || 'Detalii', to: null },  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={institution.name || 'Instituție'}
      subtitle={institution.type || 'Detalii instituție'}
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      showBackButton={true}    >
      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">
        {/* Profile Header Card */}
        <StandardCard>
          <div className="relative">
            {/* Header Background */}            <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{ 
              background: 'rgb(44, 82, 130)'
            }}>
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
              
              {/* Institution Icon or Image */}
              <div className="absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
                {(institution.image || institution.image_url || (institution.images && institution.images.length > 0)) ? (
                  <img 
                    src={institution.image || institution.image_url || (institution.images && institution.images[0]?.url)} 
                    alt={institution.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div className={`w-full h-full ${(institution.image || institution.image_url || (institution.images && institution.images.length > 0)) ? 'hidden' : 'flex'} items-center justify-center`}>
                  <i className="fas fa-building text-2xl sm:text-4xl text-indigo-600"></i>
                </div>
              </div>
              
              {/* Name and Type */}
              <div className="absolute bottom-2 sm:bottom-3 left-20 sm:left-32 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">{institution.name || 'Instituție'}</h1>
                {institution.type && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">{institution.type}</p>
                )}
              </div>
            </div>
            
            {/* Space for institution icon */}
            <div className="h-8 sm:h-12"></div>
          </div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            {/* Basic Information */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-3 text-sm">
                {institution.code && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Cod:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.code}</div>
                  </div>
                )}
                
                {institution.type_id && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Tip:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {(() => {
                        const types = {
                          '1': 'Teatru',
                          '2': 'Operă',
                          '3': 'Filarmonică',
                          '4': 'Universitate',
                          '5': 'Școală',
                          '6': 'Conservator',
                          '7': 'Centru Cultural',
                          '8': 'Muzeu',
                          '9': 'Altele'
                        };
                        return types[institution.type_id] || `Tip ${institution.type_id}`;
                      })()}
                    </div>
                  </div>
                )}
                
                {(institution.short_name || institution.shortName || institution.abbreviation) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nume scurt:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.short_name || institution.shortName || institution.abbreviation}
                    </div>
                  </div>
                )}
                
                {(institution.english_name || institution.englishName || institution.name_en) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nume englezesc:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.english_name || institution.englishName || institution.name_en}
                    </div>
                  </div>
                )}
                
                {(institution.founded_year || institution.foundedYear || institution.yearFounded) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An înființare:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.founded_year || institution.foundedYear || institution.yearFounded}
                    </div>
                  </div>
                )}
                
                {(institution.legal_status || institution.legalStatus) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Statut juridic:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.legal_status || institution.legalStatus}
                    </div>
                  </div>                )}
                
                {institution.subordination && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Subordonare:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.subordination}</div>
                  </div>
                )}

                {(institution.capacity || institution.theatre_capacity) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Capacitate:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.capacity || institution.theatre_capacity} locuri
                    </div>
                  </div>
                )}

                {(institution.budget || institution.annual_budget) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Buget:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.budget || institution.annual_budget}
                    </div>
                  </div>
                )}

                {(institution.dissolved_year || institution.closed_year) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An desființare:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.dissolved_year || institution.closed_year}
                    </div>
                  </div>
                )}
              </div>
            </StandardCard>
            
            {/* Location Information - Only show if has location data */}
            {(institution.address || institution.city || institution.county || institution.country || institution.postal_code) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-map-marker-alt text-indigo-500 mr-2"></i>
                  Locație
                </h3>
                
                <div className="space-y-3 text-sm">
                  {institution.address && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Adresă:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.address}</div>
                    </div>
                  )}
                  
                  {institution.city && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Oraș:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.city}</div>
                    </div>
                  )}
                  
                  {institution.county && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Județ:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.county}</div>
                    </div>
                  )}
                  
                  {institution.country && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Țară:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.country}</div>
                    </div>
                  )}
                  
                  {(institution.postal_code || institution.postalCode || institution.zip) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Cod poștal:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        {institution.postal_code || institution.postalCode || institution.zip}
                      </div>
                    </div>
                  )}
                  
                  {(institution.latitude && institution.longitude) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Coordonate:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        {institution.latitude}, {institution.longitude}
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}
            
            {/* Contact Information - Only show if has contact data */}
            {(institution.telephone || institution.phone || institution.fax || institution.email || institution.website) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-address-card text-indigo-500 mr-2"></i>
                  Informații de contact
                </h3>
                
                <div className="space-y-3 text-sm">
                  {(institution.telephone || institution.phone) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Telefon:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={`tel:${institution.telephone || institution.phone}`} className="text-indigo-600 hover:text-indigo-800">
                          {institution.telephone || institution.phone}
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {institution.fax && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Fax:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.fax}</div>
                    </div>
                  )}
                  
                  {institution.email && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Email:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={`mailto:${institution.email}`} className="text-indigo-600 hover:text-indigo-800">
                          {institution.email}
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {institution.website && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Website:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a 
                          href={institution.website.startsWith('http') ? institution.website : `https://${institution.website}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-center"
                        >
                          {institution.website}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}
            
            {/* Awards */}
            {institution.awards && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.awards}
                </div>
              </StandardCard>
            )}

            {/* Activities */}
            {institution.activities && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                  Activități
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.activities}
                </div>
              </StandardCard>
            )}

            {/* Achievements */}
            {institution.achievements && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.achievements}
                </div>
              </StandardCard>
            )}

            {/* Social Media */}
            {(institution.facebook_url || institution.instagram_url || institution.youtube_url || institution.social_media) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Rețele sociale
                </h3>
                <div className="space-y-2">
                  {institution.facebook_url && (
                    <a 
                      href={institution.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-facebook text-lg w-6 text-blue-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {institution.instagram_url && (
                    <a 
                      href={institution.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-instagram text-lg w-6 text-pink-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {institution.youtube_url && (
                    <a 
                      href={institution.youtube_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-lg w-6 text-red-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {institution.social_media && (
                    <div className="p-2 rounded-md bg-gray-50">
                      <p className="text-sm text-gray-700 whitespace-pre-line">{institution.social_media}</p>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}


          </div>
          
          {/* Right Column - Detailed Information */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">
            {/* Narrative/Description - Primary content field */}
            {(institution.narrative || institution.description || institution.descriere || institution.content || institution.about) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.narrative || institution.description || institution.descriere || institution.content || institution.about}
                </div>
              </StandardCard>
            )}
            
            {/* English Name */}
            {institution.name_en && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Nume în engleză
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed">
                  {institution.name_en}
                </div>
              </StandardCard>
            )}

            {/* English Narrative */}
            {institution.narrative_en && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Descriere în engleză
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.narrative_en}
                </div>
              </StandardCard>
            )}

            {/* Awards */}
            {institution.awards && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.awards}
                </div>
              </StandardCard>
            )}

            {/* Activities */}
            {institution.activities && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                  Activități
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.activities}
                </div>
              </StandardCard>
            )}

            {/* Achievements */}
            {institution.achievements && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.achievements}
                </div>
              </StandardCard>
            )}

            {/* Social Media */}
            {(institution.facebook_url || institution.instagram_url || institution.youtube_url || institution.social_media) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Rețele sociale
                </h3>
                <div className="space-y-2">
                  {institution.facebook_url && (
                    <a 
                      href={institution.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-facebook text-lg w-6 text-blue-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {institution.instagram_url && (
                    <a 
                      href={institution.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-instagram text-lg w-6 text-pink-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {institution.youtube_url && (
                    <a 
                      href={institution.youtube_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-lg w-6 text-red-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {institution.social_media && (
                    <div className="p-2 rounded-md bg-gray-50">
                      <p className="text-sm text-gray-700 whitespace-pre-line">{institution.social_media}</p>
                    </div>
                  )}
                </div>              </StandardCard>
            )}

            {/* Stages */}
            {institution.stages && institution.stages.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Săli / Scene
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {institution.stages.map((stage, index) => (
                    <div key={index} className="p-3 border border-gray-200 rounded-lg bg-white">
                      <h4 className="font-medium text-indigo-600">{stage.name}</h4>
                      {stage.capacity && (
                        <p className="text-sm text-gray-600 mt-1">
                          <i className="fas fa-chair text-gray-500 mr-1"></i> 
                          {stage.capacity} locuri
                        </p>
                      )}
                      {stage.description && (
                        <p className="text-sm text-gray-600 mt-1">{stage.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </StandardCard>
            )}

            {/* Facilities */}
            {institution.facilities && institution.facilities.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-concierge-bell text-indigo-500 mr-2"></i>
                  Facilități
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {institution.facilities.map((facility, index) => (
                    <div key={index} className="p-3 border border-gray-200 rounded-lg bg-white">
                      <h4 className="font-medium text-indigo-600">{facility.name}</h4>
                      {facility.description && (
                        <p className="text-sm text-gray-600 mt-1">{facility.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </StandardCard>
            )}

            {/* Awards & Recognition */}
            {institution.awards && institution.awards.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Premii și recunoașteri
                </h3>
                <div className="space-y-3">
                  {institution.awards.map((award, index) => (
                    <div key={index} className="p-3 border border-gray-200 rounded-lg bg-white">
                      <h4 className="font-medium text-indigo-600">{award.name}</h4>
                      {award.year && (
                        <p className="text-sm text-gray-600 mt-1">
                          <i className="fas fa-calendar text-gray-500 mr-1"></i>
                          {award.year}
                        </p>
                      )}
                      {award.description && (
                        <p className="text-sm text-gray-600 mt-1">{award.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </StandardCard>
            )}

            {/* Key Personnel */}
            {institution.key_personnel && institution.key_personnel.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-user-tie text-indigo-500 mr-2"></i>
                  Personal cheie
                </h3>
                <div className="space-y-3">
                  {institution.key_personnel.map((person, index) => (
                    <div key={index} className="p-3 border border-gray-200 rounded-lg bg-white">
                      <h4 className="font-medium text-indigo-600">{person.name}</h4>
                      {person.position && (
                        <div className="flex items-center text-sm text-gray-600 mt-1">
                          <i className="fas fa-briefcase text-gray-500 mr-1"></i>
                          <span>{person.position}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </StandardCard>
            )}

            {/* Related Persons */}
            {relatedPersons.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Persoane asociate ({relatedPersons.length})
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {relatedPersons.slice(0, 5).map((person, index) => (
                    <Link
                      key={person.id || index}
                      to={`/persoane/${person.id}`}
                      className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-user text-indigo-600 text-sm"></i>
                      </div>
                      <div className="ml-3 flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {person.first_name && person.last_name
                            ? `${person.first_name} ${person.last_name}`
                            : person.name || person.full_name || 'Persoană necunoscută'}
                        </p>
                        {person.role && (
                          <p className="text-xs text-gray-500 truncate">{person.role}</p>
                        )}
                      </div>
                      <i className="fas fa-chevron-right text-gray-400 text-xs"></i>
                    </Link>
                  ))}
                  {relatedPersons.length > 5 && (
                    <div className="text-center pt-2">
                      <p className="text-sm text-gray-500">
                        și încă {relatedPersons.length - 5} persoane...
                      </p>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Related Productions */}
            {relatedProductions.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Spectacole asociate ({relatedProductions.length})
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {relatedProductions.slice(0, 5).map((production, index) => (
                    <Link
                      key={production.id || index}
                      to={`/spectacole/${production.id}`}
                      className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-theater-masks text-indigo-600 text-sm"></i>
                      </div>
                      <div className="ml-3 flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {production.title || production.name || 'Spectacol necunoscut'}
                        </p>
                        {production.year && (
                          <p className="text-xs text-gray-500">{production.year}</p>
                        )}
                        {production.director && (
                          <p className="text-xs text-gray-500 truncate">Regia: {production.director}</p>
                        )}
                      </div>
                      <i className="fas fa-chevron-right text-gray-400 text-xs"></i>
                    </Link>
                  ))}
                  {relatedProductions.length > 5 && (
                    <div className="text-center pt-2">
                      <p className="text-sm text-gray-500">
                        și încă {relatedProductions.length - 5} spectacole...
                      </p>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            {/* Actions */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-tools text-indigo-500 mr-2"></i>
                Acțiuni
              </h3>
              <div className="space-y-2">
                <Link
                  to="/institutii"
                  className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <i className="fas fa-arrow-left mr-2"></i>
                  Înapoi la instituții
                </Link>
              </div>
              
              {/* Social Share Buttons */}
              <SocialShareButtons 
                type="institution"
                id={institution.id}
                title={institution.name || institution.title || ''}
                description={institution.description || institution.address || ''}
              />
            </StandardCard>
          </div>
        </div>
      </div>
    </StandardPageLayout>
  );
};

export default InstitutionDetailPage;