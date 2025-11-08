import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardButton } from '../components/common';
import { useAuth } from '../context/AuthContext';
import { useDesignSettings } from '../hooks/useDesignSettings';
import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
import SocialShareButtons from '../components/common/SocialShareButtons';

// Add dynamic fields and text utils imports
import DynamicFieldsDisplay from '../components/common/DynamicFieldsDisplay';
import { useDynamicFields } from '../hooks/useDynamicFields';
import { cleanText } from '../utils/htmlUtils';
import externalImageService from '../services/externalImageService';

// Import new integrated components
import HallInformation from '../components/halls/HallInformation';

const InstitutionDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();
  
  // Debug authentication
  console.log('🔍 InstitutionDetailPage - canManageContent:', canManageContent());
  console.log('🔧 InstitutionDetailPage: useSeparatePages value:', useSeparatePages);
  
  const [institution, setInstitution] = useState(null);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Edit modal state
  const [showEditForm, setShowEditForm] = useState(false);
  
  // Added gallery state
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Expansion states for showing all items
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllProductions, setShowAllProductions] = useState(false);

  // Helper to normalize external URLs
  const normalizeUrl = (u) => (u ? (u.startsWith('http') ? u : `https://${u}`) : '');
  // Dynamic fields for institutions
  const { fields: dynamicFields } = useDynamicFields('institution');
  // Edit handler
  const handleEdit = () => {
    console.log('🔍 handleEdit called - useSeparatePages:', useSeparatePages, 'for institution:', id);
    
    if (useSeparatePages) {
      // Navigate to separate edit page
      navigate(`/institutii/${id}/edit`);
    } else {
      // Show inline modal form
      setShowEditForm(true);
    }
  };

  useEffect(() => {
    const fetchInstitutionDetails = async () => {
      try {
        setLoading(true);
        console.log('Fetching institution with ID:', id);

        // Prefer fetching a single institution by ID; unwrap { success, data } or raw object
        let inst = null;
        try {          const res = await apiClient.get(`/institutions/${id}`);
          inst = res?.data?.data || res?.data;          if (inst && typeof inst === 'object') {
            setInstitution(inst);
          } else {
            console.warn('InstitutionDetailPage: Unexpected payload shape for institution', res?.data);
            setError('Instituția nu a fost găsită.');
          }
        } catch (singleErr) {
          console.warn('InstitutionDetailPage: /institutions/:id failed, falling back to list+filter', singleErr);
          // Fallback to legacy list endpoint via apiAdapter
          const response = await apiAdapter.getInstitutions();
          if (response.data && Array.isArray(response.data)) {            const foundInstitution = response.data.find((i) => String(i.id) === String(id));            if (foundInstitution) {
              inst = foundInstitution;
              setInstitution(foundInstitution);
            } else {
              setError('Instituția nu a fost găsită.');
            }
          } else {
            setError('Eroare la încărcarea datelor.');
          }
        }        // Load gallery images ONLY from endpoint (don't use inst.images)
        try {
          const gid = inst?.id || id;
          const galleryResponse = await apiClient.get(`/images/gallery/institution/${gid}`);
          if (galleryResponse.data.success) {
            const images = galleryResponse.data.images || [];
            setGallery(images);
            console.log('✅ InstitutionDetailPage: Gallery loaded:', images.length, 'images');
          }
        } catch (galleryErr) {
          console.warn('InstitutionDetailPage: Could not load gallery images:', galleryErr);
        }// Related persons
        try {
          const personsResponse = await apiClient.get(`/institutions/${id}/persons`);
          const payload = personsResponse?.data;
          let persons = [];
          if (payload?.success && Array.isArray(payload.persons)) {
            persons = payload.persons;
          } else if (Array.isArray(payload)) {
            persons = payload;
          } else if (Array.isArray(payload?.data)) {
            persons = payload.data;
          } else {
            console.warn('InstitutionDetailPage: Unrecognized persons payload', payload);
          }
          
          // Remove duplicates based on person ID
          const uniquePersons = persons.filter((person, index, array) => 
            array.findIndex(p => p.id === person.id) === index
          );
          
          setRelatedPersons(uniquePersons);
          console.log('✅ InstitutionDetailPage: Related persons loaded, duplicates removed:', persons.length, '->', uniquePersons.length);
        } catch (personsError) {
          console.warn('❌ InstitutionDetailPage: Could not load related persons:', personsError);
        }        // Related productions
        try {
          const productionsResponse = await apiClient.get(`/institutions/${id}/productions`);
          const payload = productionsResponse?.data;
          let productions = [];
          if (payload?.success && Array.isArray(payload.productions)) {
            productions = payload.productions;
          } else if (Array.isArray(payload)) {
            productions = payload;
          } else if (Array.isArray(payload?.data)) {
            productions = payload.data;
          } else {
            console.warn('InstitutionDetailPage: Unrecognized productions payload', payload);
          }
          
          // Remove duplicates based on production ID
          const uniqueProductions = productions.filter((production, index, array) => 
            array.findIndex(p => p.id === production.id) === index
          );
          
          setRelatedProductions(uniqueProductions);
          console.log('✅ InstitutionDetailPage: Related productions loaded, duplicates removed:', productions.length, '->', uniqueProductions.length);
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
    return (      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Instituție" 
        icon="fas fa-building"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Detalii', to: null },
        ]}
        showBackButton={true}      >
        <StandardCard>
          <div className="py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mb-4"></div>
            <p className="text-gray-500">Se încarcă detaliile instituției...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }

  if (error || !institution) {
    return (      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare" 
        icon="fas fa-exclamation-triangle"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Eroare', to: null },
        ]}
        showBackButton={true}      >
        <StandardCard>
          <div className="py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center mb-4">
              <i className="fas fa-exclamation-triangle text-red-600 text-2xl ml-5"></i>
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
  return (    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={institution.name || 'Instituție'}
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      showBackButton={true}      headerActions={(() => {
        const canManage = canManageContent();
        console.log('🔍 InstitutionDetailPage - Rendering headerActions, canManageContent:', canManage);
        
        if (canManage) {
          return (
            <StandardButton
              onClick={handleEdit}
              className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
            >
              <i className="fas fa-edit mr-1"></i>
              Editează
            </StandardButton>
          );
        }
        return null;
      })()}
    >      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">        {/* Profile Header Card */}
        <StandardCard>
          <div className="relative">
            {/* Header Background */}
            <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{ 
              background: 'rgb(44, 82, 130)'
            }}>
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
                {/* Institution Image */}
              <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">
                <img 
                  src={institution.image || institution.image_url || (institution.images && institution.images[0]?.url) || (gallery && gallery.length > 0 ? gallery[0].url : null) || externalImageService.getFallbackImage('institution')} 
                  alt={institution.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                  onError={(e) => { 
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage('institution');
                  }}
                />
              </div>
              
              {/* Name and Type */}
              <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">{institution.name || 'Instituție'}</h1>
                {institution.type && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">{institution.type}</p>
                )}
              </div>
            </div>
            
            {/* Space for institution image */}
            <div className="mt-20 sm:mt-24"></div>
          </div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            {/* Basic Information */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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
                )}                {(institution.short_name || institution.shortName || institution.abbreviation) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nume scurt:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.short_name || institution.shortName || institution.abbreviation}
                    </div>
                  </div>
                )}
                
                {institution.full_name && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nume complet:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.full_name}</div>
                  </div>
                )}
                
                {institution.name_ro && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nume românesc:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.name_ro}</div>
                  </div>
                )}
                
                {institution.acronym && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Acronim:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.acronym}</div>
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
                
                {institution.code && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Cod:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.code}</div>
                  </div>
                )}
                
                {(institution.subordination) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Subordonare:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.subordination}</div>
                  </div>
                )}
                
                {(institution.capacity || institution.theatre_capacity) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Capacitate:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.capacity || institution.theatre_capacity}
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
                  {(institution.founded_year || institution.foundedYear || institution.yearFounded || institution.founding_year) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An înființare:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.founded_year || institution.foundedYear || institution.yearFounded || institution.founding_year}
                    </div>
                  </div>
                )}
                
                {institution.founding_date && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Data înființării:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.founding_date}</div>
                  </div>
                )}
                
                {(institution.closure_year || institution.closed_year || institution.dissolved_year) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An închidere:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.closure_year || institution.closed_year || institution.dissolved_year}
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
                
                {institution.is_public !== undefined && institution.is_public !== null && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Tip instituție:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.is_public ? 'Publică' : 'Privată'}
                    </div>
                  </div>
                )}
                
                {institution.institution_type && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Categorie:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.institution_type}</div>
                  </div>
                )}
                
                {institution.category && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Categorie:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.category}</div>
                  </div>
                )}
                
                {institution.accreditation && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Acreditare:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.accreditation}</div>
                  </div>
                )}
                
                {institution.subordination && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Subordonare:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.subordination}</div>
                  </div>
                )}                {(institution.capacity || institution.theatre_capacity || institution.number_of_seats) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Capacitate:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {institution.capacity || institution.theatre_capacity || institution.number_of_seats} locuri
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
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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
                
                {institution.region && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Regiune:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.region}</div>
                  </div>
                )}
                
                {institution.location && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Locație:</div>
                    <div className="text-gray-900 font-medium flex-1">{institution.location}</div>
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
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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
                          href={normalizeUrl(institution.website)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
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
            
            {/* Actions */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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

            {/* Share */}
            {/* Moved to right column for consistency */}
          </div>          {/* Right Column - Detailed and Related Information */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">            {/* Description */}
            {(institution.description || institution.description_ro) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                
                {/* Română */}
                {(institution.description_ro || institution.description) && (
                  <div className="mb-4">
                    {institution.description_ro && institution.description_en && (
                      <h4 className="text-sm font-semibold text-gray-600 mb-2">
                        <i className="fas fa-flag mr-1"></i> Română
                      </h4>
                    )}
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(institution.description_ro || institution.description)}
                    </div>
                  </div>
                )}
                
                {/* Engleză */}
                {institution.description_en && institution.description_en !== institution.description && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-600 mb-2">
                      <i className="fas fa-flag mr-1"></i> English
                    </h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(institution.description_en)}
                    </div>
                  </div>
                )}
              </StandardCard>
            )}
            
            {/* Narrative/Story */}
            {(institution.narrative || institution.narrative_en) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Povestea instituției
                </h3>
                
                {/* Română */}
                {institution.narrative && (
                  <div className="mb-4">
                    {institution.narrative && institution.narrative_en && (
                      <h4 className="text-sm font-semibold text-gray-600 mb-2">
                        <i className="fas fa-flag mr-1"></i> Română
                      </h4>
                    )}
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(institution.narrative)}
                    </div>
                  </div>
                )}
                
                {/* Engleză */}
                {institution.narrative_en && institution.narrative_en !== institution.narrative && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-600 mb-2">
                      <i className="fas fa-flag mr-1"></i> English
                    </h4>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(institution.narrative_en)}
                    </div>
                  </div>
                )}
              </StandardCard>
            )}

            {/* History */}
            {(institution.history || institution.historical_background || institution.background) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Istoric
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.history || institution.historical_background || institution.background)}
                </div>
              </StandardCard>
            )}

            {/* Mission */}
            {institution.mission && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-bullseye text-indigo-500 mr-2"></i>
                  Misiune
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.mission)}
                </div>
              </StandardCard>
            )}

            {/* Vision */}
            {institution.vision && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-eye text-indigo-500 mr-2"></i>
                  Viziune
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.vision)}
                </div>
              </StandardCard>
            )}

            {/* Awards */}
            {institution.awards && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.awards)}
                </div>
              </StandardCard>
            )}

            {/* Activities */}
            {institution.activities && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                  Activități
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.activities)}
                </div>
              </StandardCard>
            )}            {/* Achievements */}
            {institution.achievements && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.achievements)}
                </div>
              </StandardCard>
            )}

            {/* Notable Productions */}
            {(institution.notable_productions || institution.famous_productions || institution.key_productions) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Producții notabile
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.notable_productions || institution.famous_productions || institution.key_productions)}
                </div>
              </StandardCard>
            )}

            {/* Partnerships */}
            {institution.partnerships && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-handshake text-indigo-500 mr-2"></i>
                  Parteneriate
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.partnerships)}
                </div>
              </StandardCard>
            )}            {/* Educational Programs */}
            {institution.educational_programs && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                  Programe educaționale
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.educational_programs)}
                </div>
              </StandardCard>
            )}
            
            {/* Special Programs */}
            {institution.special_programs && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Programe speciale
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.special_programs)}
                </div>
              </StandardCard>
            )}

            {/* Funding */}
            {institution.funding && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-dollar-sign text-indigo-500 mr-2"></i>
                  Finanțare
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(institution.funding)}
                </div>
              </StandardCard>
            )}

            {/* Management and Personnel */}
            {(institution.director || institution.artistic_director || institution.general_manager || institution.former_directors || institution.management) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-user-tie text-indigo-500 mr-2"></i>
                  Management și personal
                </h3>
                <div className="space-y-3 text-sm">
                  {(institution.director || institution.general_director) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-32 flex-shrink-0">Director general:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        {institution.director || institution.general_director}
                      </div>
                    </div>
                  )}
                  
                  {institution.artistic_director && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-32 flex-shrink-0">Director artistic:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        {institution.artistic_director}
                      </div>
                    </div>
                  )}
                  
                  {institution.general_manager && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-32 flex-shrink-0">Manager general:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        {institution.general_manager}
                      </div>
                    </div>
                  )}
                  
                  {institution.former_directors && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Foști directori:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.former_directors)}
                      </div>
                    </div>
                  )}
                  
                  {institution.management && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Management:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.management)}
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            
            {/* Structure and Facilities */}
            {(institution.architectural_style || institution.architect || institution.renovation_history || institution.technical_specifications || institution.accessibility_features || institution.location_details) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-building text-indigo-500 mr-2"></i>
                  Structură și facilități
                </h3>
                <div className="space-y-3 text-sm">
                  {institution.architectural_style && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-32 flex-shrink-0">Stil arhitectural:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        {institution.architectural_style}
                      </div>
                    </div>
                  )}
                  
                  {institution.architect && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-32 flex-shrink-0">Arhitect:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        {institution.architect}
                      </div>
                    </div>
                  )}
                  
                  {institution.renovation_history && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Istoric renovări:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.renovation_history)}
                      </div>
                    </div>
                  )}
                  
                  {institution.technical_specifications && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Specificații tehnice:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.technical_specifications)}
                      </div>
                    </div>
                  )}
                  
                  {institution.accessibility_features && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Facilități de accesibilitate:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.accessibility_features)}
                      </div>
                    </div>
                  )}
                  
                  {institution.location_details && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Detalii locație:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.location_details)}
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Operations and Schedule */}
            {(institution.ticket_office_hours || institution.season_schedule) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-cogs text-indigo-500 mr-2"></i>
                  Operațiuni și program
                </h3>
                <div className="space-y-3 text-sm">
                  {institution.ticket_office_hours && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Program casă de bilete:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.ticket_office_hours)}
                      </div>
                    </div>
                  )}
                  
                  {institution.season_schedule && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Program sezon:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.season_schedule)}
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            {/* Bibliography and Notes */}
            {(institution.bibliography || institution.notes || institution.notes_ro || institution.notes_en) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Informații suplimentare
                </h3>
                <div className="space-y-3 text-sm">
                  {institution.bibliography && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Bibliografie:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.bibliography)}
                      </div>
                    </div>
                  )}
                  
                  {(institution.notes || institution.notes_ro || institution.notes_en) && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Note:</div>
                      
                      {/* Română */}
                      {(institution.notes_ro || institution.notes) && (
                        <div className="mb-4">
                          {institution.notes_ro && institution.notes_en && (
                            <h4 className="text-sm font-semibold text-gray-600 mb-2">
                              <i className="fas fa-flag mr-1"></i> Română
                            </h4>
                          )}
                          <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                            {cleanText(institution.notes_ro || institution.notes)}
                          </div>
                        </div>
                      )}
                      
                      {/* Engleză */}
                      {institution.notes_en && institution.notes_en !== institution.notes && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <h4 className="text-sm font-semibold text-gray-600 mb-2">
                            <i className="fas fa-flag mr-1"></i> English
                          </h4>
                          <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                            {cleanText(institution.notes_en)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            {/* Social Media and External Links */}
            {(institution.facebook || institution.facebook_url || institution.instagram || institution.instagram_url || 
              institution.twitter || institution.twitter_url || institution.youtube || institution.youtube_url || 
              institution.linkedin_url || institution.wikipedia_url || institution.digital_library_url ||
              institution.social_media || institution.logo_url) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Social media și linkuri externe
                </h3>
                <div className="space-y-3 text-sm">
                  {institution.logo_url && (
                    <div className="mb-4 pb-4 border-b border-gray-200">
                      <div className="text-gray-500 font-medium mb-2">Logo oficial:</div>
                      <img 
                        src={institution.logo_url}
                        alt="Logo instituție"
                        className="max-h-20 object-contain"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    </div>
                  )}
                  
                  {institution.social_media && (
                    <div className="mb-4 pb-4 border-b border-gray-200">
                      <div className="text-gray-500 font-medium mb-2">Social Media:</div>
                      <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {cleanText(institution.social_media)}
                      </div>
                    </div>
                  )}
                  
                  {(institution.facebook || institution.facebook_url) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-24 flex-shrink-0">Facebook:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a
                          href={normalizeUrl(institution.facebook || institution.facebook_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
                        >
                          {institution.facebook || institution.facebook_url}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {(institution.instagram || institution.instagram_url) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-24 flex-shrink-0">Instagram:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a
                          href={normalizeUrl(institution.instagram || institution.instagram_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
                        >
                          {institution.instagram || institution.instagram_url}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {(institution.twitter || institution.twitter_url) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-24 flex-shrink-0">X (Twitter):</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a
                          href={normalizeUrl(institution.twitter || institution.twitter_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
                        >
                          {institution.twitter || institution.twitter_url}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {(institution.youtube || institution.youtube_url) && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-24 flex-shrink-0">YouTube:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a
                          href={normalizeUrl(institution.youtube || institution.youtube_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
                        >
                          {institution.youtube || institution.youtube_url}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {institution.linkedin_url && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-24 flex-shrink-0">LinkedIn:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a
                          href={normalizeUrl(institution.linkedin_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
                        >
                          {institution.linkedin_url}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {institution.wikipedia_url && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-24 flex-shrink-0">Wikipedia:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a
                          href={normalizeUrl(institution.wikipedia_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
                        >
                          {institution.wikipedia_url}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {institution.digital_library_url && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-24 flex-shrink-0">Bibliotecă digitală:</div>
                      <div className="text-gray-900 font-medium flex-1">
                        <a
                          href={normalizeUrl(institution.digital_library_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 flex items-start"
                        >
                          {institution.digital_library_url}
                          <i className="fas fa-external-link-alt text-xs ml-1"></i>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Dynamic fields */}
            {dynamicFields && dynamicFields.length > 0 && (
              <StandardCard>
                <DynamicFieldsDisplay
                  title="Informații suplimentare"
                  fields={dynamicFields}
                  data={institution}
                />
              </StandardCard>
            )}

            {/* Stages */}
            {institution.stages && institution.stages.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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

            {/* Awards & Recognition (structured) */}
            {institution.awards && Array.isArray(institution.awards) && institution.awards.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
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
            )}            {/* Related Persons */}
            {relatedPersons.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Persoane asociate ({relatedPersons.length})
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {(showAllPersons ? relatedPersons : relatedPersons.slice(0, 5)).map((person, index) => (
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
                  ))}              {relatedPersons.length > 5 && (
                    <div className="pt-2">
                      {!showAllPersons ? (
                        <button
                          onClick={() => setShowAllPersons(true)}
                          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          Vezi toate cele {relatedPersons.length} persoane
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowAllPersons(false)}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Afișează mai puțin
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            {/* Related Productions */}
            {relatedProductions.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Spectacole asociate ({relatedProductions.length})
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {(showAllProductions ? relatedProductions : relatedProductions.slice(0, 5)).map((production, index) => (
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
                  ))}              {relatedProductions.length > 5 && (
                    <div className="pt-2">
                      {!showAllProductions ? (
                        <button
                          onClick={() => setShowAllProductions(true)}
                          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          Vezi toate cele {relatedProductions.length} spectacole
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowAllProductions(false)}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Afișează mai puțin
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            {/* Hall Information - Integrated Data */}
            <HallInformation institutionId={institution.id} />

            {/* Gallery */}
            {gallery && gallery.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-images text-indigo-500 mr-2"></i>
                  Galerie imagini ({gallery.length})
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {gallery.map((image, index) => (
                    <div
                      key={image.id || image.url || index}
                      className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                      onClick={() => setSelectedImage(image)}
                    >
                      <img
                        src={image.url}
                        alt={image.title || `Gallery image ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = externalImageService.getFallbackImage('institution');
                        }}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                        <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                      </div>
                      {image.title && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <p className="truncate">{image.title}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </StandardCard>
            )}            {/* Extended Gallery - Removed as requested */}

            {/* Share */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
                <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                Distribuie
              </h3>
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

      {/* Modal for selected image */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              className="absolute -top-10 right-0 text-white bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full p-2"
              onClick={() => setSelectedImage(null)}
              aria-label="Închide"
            >
              <i className="fas fa-times"></i>
            </button>
            <img
              src={selectedImage.url}
              alt={selectedImage.title || 'Gallery image'}
              className="w-full h-auto rounded-lg shadow-2xl"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = externalImageService.getFallbackImage('institution');
              }}
            />
            {(selectedImage.title || selectedImage.description) && (
              <div className="mt-3 text-white">
                {selectedImage.title && (
                  <h4 className="font-medium text-lg mb-1">{selectedImage.title}</h4>
                )}
                {selectedImage.description && (
                  <p className="text-sm opacity-90">{selectedImage.description}</p>
                )}
              </div>
            )}          </div>
        </div>
      )}

      {/* Edit Form Modal - 80% Width to match admin layout */}
      {showEditForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Header similar to AdminLayout */}
              <div className="bg-white border-b border-gray-200 px-4 lg:px-6 xl:px-8 py-4 rounded-t-lg flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                      Editează instituția
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      Modifică informațiile despre {cleanText(institution?.name || 'instituția')}
                    </p>
                  </div>
                  <StandardButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEditForm(false)}
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
                    aria-label="Închide formularul"
                  >
                    <i className="fas fa-times" aria-hidden="true"></i>
                    <span className="sr-only">Închide</span>
                  </StandardButton>
                </div>
              </div>
              
              {/* Content area */}
              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center">
                    <i className="fas fa-info-circle text-yellow-600 mr-2"></i>
                    <p className="text-yellow-800 text-sm">
                      Pentru editarea instituțiilor, te rugăm să folosești pagina de administrare.
                    </p>
                  </div>
                  <div className="mt-3">
                    <StandardButton
                      onClick={() => {
                        setShowEditForm(false);
                        navigate(`/institutii/${id}/edit`);
                      }}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white"
                    >
                      <i className="fas fa-external-link-alt mr-2"></i>
                      Deschide pagina de editare
                    </StandardButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </StandardPageLayout>
  );
};

export default InstitutionDetailPage;

