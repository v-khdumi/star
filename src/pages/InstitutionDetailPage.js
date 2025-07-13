import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert } from '../components/common';
import apiAdapter from '../services/apiAdapter';

const InstitutionDetailPage = () => {
  const { id } = useParams();
  const [institution, setInstitution] = useState(null);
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
        icon="fas fa-building"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Detalii' },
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
        icon="fas fa-exclamation-triangle"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Eroare' },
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
    { label: institution.name || 'Detalii' },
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
      title={institution.name || 'Instituție'}
      subtitle={institution.type || 'Detalii instituție'}
      icon="fas fa-building"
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
              
              {/* Institution Icon or Image */}
              <div className="absolute -bottom-12 left-6 w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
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
                  <i className="fas fa-building text-4xl text-indigo-600"></i>
                </div>
              </div>
              
              {/* Name and Type */}
              <div className="absolute bottom-3 left-32 right-6 text-white">
                <h1 className="text-xl font-bold">{institution.name || 'Instituție'}</h1>
                {institution.type && (
                  <p className="text-indigo-100 font-medium text-sm">{institution.type}</p>
                )}
              </div>
            </div>
            
            {/* Space for institution icon */}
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
                  </div>
                )}
                
                {institution.subordination && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Subordonare:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.subordination}</div>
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
            
            {/* Social Media */}
            {(institution.facebook || institution.instagram || institution.twitter || institution.youtube) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Rețele sociale
                </h3>
                
                <div className="space-y-2">
                  {institution.facebook && (
                    <a 
                      href={institution.facebook.startsWith('http') ? institution.facebook : `https://facebook.com/${institution.facebook}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-facebook text-lg w-6 text-blue-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {institution.instagram && (
                    <a 
                      href={institution.instagram.startsWith('http') ? institution.instagram : `https://instagram.com/${institution.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-instagram text-lg w-6 text-pink-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {institution.twitter && (
                    <a 
                      href={institution.twitter.startsWith('http') ? institution.twitter : `https://twitter.com/${institution.twitter}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-twitter text-lg w-6 text-blue-400"></i>
                      <span className="text-sm text-indigo-600 ml-2">Twitter</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {institution.youtube && (
                    <a 
                      href={institution.youtube.startsWith('http') ? institution.youtube : `https://youtube.com/${institution.youtube}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-lg w-6 text-red-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </StandardCard>
            )}
            
            {/* Facilities */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                Facilități
              </h3>
              
              <div className="space-y-3 text-sm">
                {institution.capacity && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Capacitate:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.capacity} locuri</div>
                  </div>
                )}
                
                {institution.halls_count && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Număr săli:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.halls_count}</div>
                  </div>
                )}
                
                {institution.main_hall_capacity && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Sala principală:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.main_hall_capacity} locuri</div>
                  </div>
                )}
                
                {institution.accessibility && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Accesibilitate:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.accessibility}</div>
                  </div>
                )}
              </div>
            </StandardCard>
            
            {/* Metadata */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-cog text-indigo-500 mr-2"></i>
                Metadata
              </h3>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-start">
                  <div className="text-gray-500 w-28 flex-shrink-0">ID:</div>
                  <div className="text-gray-900 font-medium flex-1">#{institution.id}</div>
                </div>
                
                {institution.status && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Status:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.status}</div>
                  </div>
                )}
                
                {institution.source && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Sursă:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.source}</div>
                  </div>
                )}
                
                {(institution.createdAt || institution.created_at || institution.date_created) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Creat la:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {getFormattedDate(institution.createdAt || institution.created_at || institution.date_created)}
                    </div>
                  </div>
                )}
                
                {(institution.updatedAt || institution.updated_at || institution.date_updated) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Actualizat la:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {getFormattedDate(institution.updatedAt || institution.updated_at || institution.date_updated)}
                    </div>
                  </div>
                )}
              </div>
            </StandardCard>


          </div>
          
          {/* Right Column - Detailed Information */}
          <div className="lg:col-span-2 space-y-6">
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
            
            {/* English Description/Narrative */}
            {(institution.narrative_en || institution.description_en || institution.content_en) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Description (English)
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.narrative_en || institution.description_en || institution.content_en}
                </div>
              </StandardCard>
            )}
            
            {/* History - Check multiple possible field names */}
            {(institution.history || institution.istoric || institution.history_description) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Istoric
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.history || institution.istoric || institution.history_description}
                </div>
              </StandardCard>
            )}
            
            {/* Mission - Check multiple possible field names */}
            {(institution.mission || institution.misiune || institution.mission_statement) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-bullseye text-indigo-500 mr-2"></i>
                  Misiune
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.mission || institution.misiune || institution.mission_statement}
                </div>
              </StandardCard>
            )}
            
            {/* Awards */}
            {(institution.awards || institution.premii) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.awards || institution.premii}
                </div>
              </StandardCard>
            )}
            
            {/* Key People - Check multiple variations */}
            {(institution.director || institution.artistic_director || institution.artisticDirector || institution.manager || institution.director_general) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Conducere
                </h3>
                
                <div className="space-y-3 text-sm">
                  {(institution.director || institution.director_general) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-36 flex-shrink-0">Director general:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.director || institution.director_general}</div>
                    </div>
                  )}
                  
                  {(institution.artistic_director || institution.artisticDirector || institution.director_artistic) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-36 flex-shrink-0">Director artistic:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.artistic_director || institution.artisticDirector || institution.director_artistic}</div>
                    </div>
                  )}
                  
                  {institution.manager && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-36 flex-shrink-0">Manager:</div>
                      <div className="text-gray-900 font-medium flex-1">{institution.manager}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}
            
            {/* Opening Hours */}
            {(institution.opening_hours || institution.openingHours || institution.schedule || institution.program) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-clock text-indigo-500 mr-2"></i>
                  Program de funcționare
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.opening_hours || institution.openingHours || institution.schedule || institution.program}
                </div>
              </StandardCard>
            )}
            
            {/* Ticket Info */}
            {(institution.ticket_info || institution.ticketInfo || institution.bilete) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-ticket-alt text-indigo-500 mr-2"></i>
                  Informații bilete
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.ticket_info || institution.ticketInfo || institution.bilete}
                </div>
              </StandardCard>
            )}
            
            {/* Notes - Check multiple field names */}
            {(institution.notes || institution.note || institution.observations || institution.observatii) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-sticky-note text-indigo-500 mr-2"></i>
                  Note
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {institution.notes || institution.note || institution.observations || institution.observatii}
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
                  to="/institutii"
                  className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <i className="fas fa-arrow-left mr-2"></i>
                  Înapoi la instituții
                </Link>
              </div>
            </StandardCard>
          </div>
        </div>
      </div>
    </StandardPageLayout>
  );
};

export default InstitutionDetailPage;