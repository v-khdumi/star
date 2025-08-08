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

  // Extract all available institution data with fallbacks
  const name = institution.name || '';
  const nameEn = institution.name_en || institution.english_name || institution.englishName || '';
  const shortName = institution.short_name || institution.shortName || institution.abbreviation || '';
  const typeId = institution.type_id || '';
  const foundedYear = institution.founded_year || institution.foundedYear || institution.yearFounded || '';
  const closedYear = institution.closed_year || institution.closedYear || institution.yearClosed || '';
  const description = institution.description || '';
  const narrative = institution.narrative || '';
  const address = institution.address || '';
  const city = institution.city || '';
  const county = institution.county || '';
  const country = institution.country || '';
  const postalCode = institution.postal_code || institution.postalCode || institution.zip || '';
  const phone = institution.phone || institution.telephone || '';
  const email = institution.email || '';
  const website = institution.website || institution.website_url || '';
  const facebookUrl = institution.facebook_url || institution.facebook || '';
  const instagramUrl = institution.instagram_url || institution.instagram || '';
  const youtubeUrl = institution.youtube_url || institution.youtube || '';
  const wikipediaUrl = institution.wikipedia_url || institution.wikipedia || '';
  const imageUrl = institution.image_url || institution.image || '';
  const director = institution.director || '';
  const capacity = institution.capacity || '';
  const awards = institution.awards || '';
  const history = institution.history || '';
  const notableProductions = institution.notable_productions || '';
  const activities = institution.activities || '';

  // Additional fields that might exist
  const legalStatus = institution.legal_status || institution.legalStatus || '';
  const subordination = institution.subordination || '';
  const code = institution.code || '';
  const taxNumber = institution.tax_number || institution.taxNumber || '';
  const bankAccount = institution.bank_account || institution.bankAccount || '';
  const budget = institution.budget || '';
  const employees = institution.employees || institution.staff_count || '';
  const leadership = institution.leadership || '';
  const departments = institution.departments || '';
  const facilities = institution.facilities || '';
  const equipment = institution.equipment || '';
  const partnerships = institution.partnerships || '';
  const projects = institution.projects || '';
  const publications = institution.publications || '';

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
      title={name || 'Instituție'}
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
            <div className="relative h-32 bg-gradient-to-r from-indigo-700 to-sky-500 -mx-6 -mt-6 rounded-t-lg">
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
              
              {/* Institution Icon or Image */}
              <div className="absolute -bottom-12 left-6 w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
                {imageUrl ? (
                  <img 
                    src={imageUrl} 
                    alt={name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div className={`w-full h-full ${imageUrl ? 'hidden' : 'flex'} items-center justify-center`}>
                  <i className="fas fa-building text-4xl text-indigo-600"></i>
                </div>
              </div>

              {/* Name and Type */}
              <div className="absolute bottom-3 left-20 sm:left-32 right-3 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold">{name || 'Instituție'}</h1>
                {institution.type && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm">{institution.type}</p>
                )}
              </div>
            </div>
            
            {/* Space for institution icon */}
            <div className="h-12"></div>
          </div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column - Quick Information */}
          <div className="lg:col-span-1 space-y-4 sm:space-y-6">
            
            {/* Basic Information */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-3 text-sm">
                {nameEn && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nume englezesc:</div>
                    <div className="text-gray-900 font-medium flex-1">{nameEn}</div>
                  </div>
                )}
                
                {shortName && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nume scurt:</div>
                    <div className="text-gray-900 font-medium flex-1">{shortName}</div>
                  </div>
                )}
                
                {typeId && (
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
                        return types[typeId] || `Tip ${typeId}`;
                      })()}
                    </div>
                  </div>
                )}
                
                {foundedYear && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An înființare:</div>
                    <div className="text-gray-900 font-medium flex-1">{foundedYear}</div>
                  </div>
                )}
                
                {closedYear && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An închidere:</div>
                    <div className="text-gray-900 font-medium flex-1">{closedYear}</div>
                  </div>
                )}
                
                {legalStatus && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Statut juridic:</div>
                    <div className="text-gray-900 font-medium flex-1">{legalStatus}</div>
                  </div>
                )}
                
                {subordination && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Subordonare:</div>
                    <div className="text-gray-900 font-medium flex-1">{subordination}</div>
                  </div>
                )}
                
                {code && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Cod:</div>
                    <div className="text-gray-900 font-medium flex-1">{code}</div>
                  </div>
                )}
                
                {director && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Director:</div>
                    <div className="text-gray-900 font-medium flex-1">{director}</div>
                  </div>
                )}
                
                {capacity && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Capacitate:</div>
                    <div className="text-gray-900 font-medium flex-1">{capacity}</div>
                  </div>
                )}
                
                {employees && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Număr angajați:</div>
                    <div className="text-gray-900 font-medium flex-1">{employees}</div>
                  </div>
                )}
              </div>
            </StandardCard>

            {/* Location Information */}
            {(address || city || county || country || postalCode) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-map-marker-alt text-indigo-500 mr-2"></i>
                  Locație
                </h3>
                
                <div className="space-y-3 text-sm">
                  {address && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Adresă:</div>
                      <div className="text-gray-900 font-medium flex-1">{address}</div>
                    </div>
                  )}
                  
                  {city && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Oraș:</div>
                      <div className="text-gray-900 font-medium flex-1">{city}</div>
                    </div>
                  )}
                  
                  {county && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Județ:</div>
                      <div className="text-gray-900 font-medium flex-1">{county}</div>
                    </div>
                  )}
                  
                  {country && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Țară:</div>
                      <div className="text-gray-900 font-medium flex-1">{country}</div>
                    </div>
                  )}
                  
                  {postalCode && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Cod poștal:</div>
                      <div className="text-gray-900 font-medium flex-1">{postalCode}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Contact Information */}
            {(phone || email || website || facebookUrl || instagramUrl || youtubeUrl) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-address-card text-indigo-500 mr-2"></i>
                  Informații de contact
                </h3>
                
                <div className="space-y-3 text-sm">
                  {phone && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Telefon:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={`tel:${phone}`} className="text-blue-600 hover:text-blue-800">
                          {phone}
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {email && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Email:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={`mailto:${email}`} className="text-blue-600 hover:text-blue-800">
                          {email}
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {website && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Website:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                          {website}
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {facebookUrl && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Facebook:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={facebookUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                          <i className="fab fa-facebook mr-1"></i>
                          Facebook
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {instagramUrl && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Instagram:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                          <i className="fab fa-instagram mr-1"></i>
                          Instagram
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {youtubeUrl && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">YouTube:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a href={youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                          <i className="fab fa-youtube mr-1"></i>
                          YouTube
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Financial Information */}
            {(budget || taxNumber || bankAccount) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-money-bill text-indigo-500 mr-2"></i>
                  Informații financiare
                </h3>
                
                <div className="space-y-3 text-sm">
                  {budget && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Buget:</div>
                      <div className="text-gray-900 font-medium flex-1">{budget}</div>
                    </div>
                  )}
                  
                  {taxNumber && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">CIF:</div>
                      <div className="text-gray-900 font-medium flex-1">{taxNumber}</div>
                    </div>
                  )}
                  
                  {bankAccount && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Cont bancar:</div>
                      <div className="text-gray-900 font-medium flex-1">{bankAccount}</div>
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
                  <div className="text-gray-900 font-medium flex-1">#{institution.id}</div>
                </div>
                
                {institution.status && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Status:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.status}</div>
                  </div>
                )}
                
                {(institution.createdAt || institution.created_at) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Creat la:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {getFormattedDate(institution.createdAt || institution.created_at)}
                    </div>
                  </div>
                )}
                
                {(institution.updatedAt || institution.updated_at) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Actualizat la:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {getFormattedDate(institution.updatedAt || institution.updated_at)}
                    </div>
                  </div>
                )}
              </div>
            </StandardCard>
          </div>

          {/* Right Column - Detailed Information */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            
            {/* Description */}
            {description && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {description}
                </div>
              </StandardCard>
            )}

            {/* Narrative */}
            {narrative && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Narativ
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {narrative}
                </div>
              </StandardCard>
            )}

            {/* History */}
            {history && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Istoric
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {history}
                </div>
              </StandardCard>
            )}

            {/* Awards */}
            {awards && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {awards}
                </div>
              </StandardCard>
            )}

            {/* Notable Productions */}
            {notableProductions && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Producții notabile
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {notableProductions}
                </div>
              </StandardCard>
            )}

            {/* Activities */}
            {activities && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                  Activități
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {activities}
                </div>
              </StandardCard>
            )}

            {/* Leadership */}
            {leadership && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Conducere
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {leadership}
                </div>
              </StandardCard>
            )}

            {/* Departments */}
            {departments && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-sitemap text-indigo-500 mr-2"></i>
                  Departamente
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {departments}
                </div>
              </StandardCard>
            )}

            {/* Facilities */}
            {facilities && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-building text-indigo-500 mr-2"></i>
                  Facilități
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {facilities}
                </div>
              </StandardCard>
            )}

            {/* Equipment */}
            {equipment && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-tools text-indigo-500 mr-2"></i>
                  Echipamente
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {equipment}
                </div>
              </StandardCard>
            )}

            {/* Partnerships */}
            {partnerships && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-handshake text-indigo-500 mr-2"></i>
                  Parteneriate
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {partnerships}
                </div>
              </StandardCard>
            )}

            {/* Projects */}
            {projects && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-project-diagram text-indigo-500 mr-2"></i>
                  Proiecte
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {projects}
                </div>
              </StandardCard>
            )}

            {/* Publications */}
            {publications && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Publicații
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {publications}
                </div>
              </StandardCard>
            )}

            {/* External Links */}
            {wikipediaUrl && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-external-link-alt text-indigo-500 mr-2"></i>
                  Legături externe
                </h3>
                <div className="space-y-2">
                  <a
                    href={wikipediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm"
                  >
                    <i className="fab fa-wikipedia-w mr-2"></i>
                    Wikipedia
                  </a>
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
