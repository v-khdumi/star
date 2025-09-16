import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import StandardCard from '../../components/common/StandardCard';
import EditableTextSection from '../../components/common/EditableTextSection';
import EditableDropdownSection from '../../components/common/EditableDropdownSection';
import apiAdapter from '../../services/apiAdapter';

const EditInstitutionPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [institution, setInstitution] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState(null);

  // State for rich text content updates
  const [currentData, setCurrentData] = useState({});

  // Options for dropdown fields
  const typeOptions = [
    { value: 'teatru-national', label: 'Teatru Național' },
    { value: 'teatru-municipal', label: 'Teatru Municipal' },
    { value: 'teatru-de-stat', label: 'Teatru de Stat' },
    { value: 'teatru-independent', label: 'Teatru Independent' },
    { value: 'opera', label: 'Opera' },
    { value: 'opereta', label: 'Opereta' },
    { value: 'filarmonică', label: 'Filarmonica' },
    { value: 'centru-cultural', label: 'Centru Cultural' },
    { value: 'casa-de-cultura', label: 'Casă de Cultură' },
    { value: 'ateneul', label: 'Ateneul' },
    { value: 'universitate', label: 'Universitate' },
    { value: 'academia', label: 'Academia' },
    { value: 'institut', label: 'Institut' },
    { value: 'conservator', label: 'Conservator' },
    { value: 'liceu-de-arte', label: 'Liceu de Arte' },
    { value: 'altele', label: 'Altele' }
  ];

  const isPublicOptions = [
    { value: 'true', label: 'De stat' },
    { value: 'false', label: 'Privată' }
  ];

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setCurrentData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };
  // Update currentData when institution changes
  useEffect(() => {
    if (institution) {
      // Extract the actual institution data from the API response
      const institutionData = institution.data || institution;
      setCurrentData(institutionData);
    } else {
      setCurrentData({});
    }
  }, [institution]);
  // Load institution data
  useEffect(() => {
    const loadInstitution = async () => {
      try {
        setIsLoading(true);
        setMessage(null);
        
        const response = await apiAdapter.getInstitution(id);
        if (response.success && response.data) {
          setInstitution(response.data);
        } else {
          setMessage({ 
            type: 'error', 
            text: 'Instituția nu a fost găsită.' 
          });
        }
      } catch (error) {
        console.error('❌ Error loading institution:', error);
        setMessage({ 
          type: 'error', 
          text: 'Eroare la încărcarea instituției.' 
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      loadInstitution();
    }
  }, [id]);


  if (isLoading) {
    return (
      <StandardPageLayout
        title="Editează instituție"
        subtitle="Se încarcă datele..."
        icon="fas fa-building"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
            <p className="text-gray-600">Se încarcă datele instituției...</p>
          </div>
        </div>
      </StandardPageLayout>
    );
  }  if (!institution && !isLoading && message?.type === 'error') {
    return (
      <StandardPageLayout
        title="Editează instituție"
        subtitle="Eroare"
        icon="fas fa-building"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Instituții', to: '/institutii' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600 mb-4">{message.text}</p>
          <button
            onClick={() => navigate('/institutii')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Înapoi la instituții
          </button>
        </div>
      </StandardPageLayout>
    );
  }
  return (
    <StandardPageLayout
      title={institution?.data ? `${institution.data.name || 'Necunoscută'}` : (institution?.name || 'Necunoscută')}
      subtitle="Modificați informațiile instituției"
      icon="fas fa-building"
      breadcrumbs={[
        { label: 'Acasă', to: '/' },
        { label: 'Instituții', to: '/institutii' },
        { label: institution?.data ? institution.data.name : (institution?.name || 'Editează'), to: null }
      ]}      showBackButton={true}
    >
      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">
        {/* Profile Header Card */}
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
              
              {/* Institution Icon or Image */}
              <div className="absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
                {currentData?.image_url || currentData?.image ? (
                  <img 
                    src={currentData.image_url || currentData.image} 
                    alt={currentData?.name || 'Instituție'}
                    className="w-full h-full object-cover"
                    onError={(e) => { 
                      e.target.onerror = null;
                      e.target.src = '/images/profile-placeholder.jpg';
                    }}
                  />
                ) : null}
                <div className={`w-full h-full ${currentData?.image_url || currentData?.image ? 'hidden' : 'flex'} items-center justify-center`}>
                  <i className="fas fa-building text-2xl sm:text-4xl text-indigo-600"></i>
                </div>
              </div>
              
              {/* Name and Type */}
              <div className="absolute bottom-2 sm:bottom-3 left-20 sm:left-32 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">
                  {currentData?.name || 'Editează instituție'}
                </h1>
                {currentData?.type && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">{currentData.type}</p>
                )}
              </div>
            </div>
            
            {/* Space for institution icon */}
            <div className="h-8 sm:h-12"></div>
          </div>
        </StandardCard>
      
      <div className="space-y-6 sm:space-y-8">
        {/* Message display */}
        {message && (
          <div className={`mb-4 p-4 rounded-md flex items-center gap-2 ${
            message.type === 'success' 
              ? 'bg-green-100 border border-green-400 text-green-700' 
              : 'bg-red-100 border border-red-400 text-red-700'
          }`}>
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`}></i>
            {message.text}
          </div>
        )}

        {/* Institution Details with Inline Editing */}
        {institution && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
            {/* Left Column - Basic Information */}
            <div className="xl:col-span-1 space-y-4 sm:space-y-6">
              
              {/* Basic Information */}
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Informații de bază
                </h3>
                
                <div className="space-y-3 text-sm">
                  <EditableTextSection
                    title="Nume"
                    icon="fas fa-building"
                    content={currentData.name}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="name"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat numele acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableDropdownSection
                    title="Tip instituție"
                    icon="fas fa-tag"
                    content={currentData.type}
                    options={typeOptions}
                    placeholder="Selectează tipul..."
                    type="institution"
                    entityId={currentData.id}
                    fieldName="type"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableDropdownSection
                    title="Statut"
                    icon="fas fa-landmark"
                    content={currentData.is_public}
                    options={isPublicOptions}
                    placeholder="Selectează statutul..."
                    type="institution"
                    entityId={currentData.id}
                    fieldName="is_public"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableTextSection
                    title="Adresă"
                    icon="fas fa-map-marker-alt"
                    content={currentData.address}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="address"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrată adresa acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Oraș"
                    icon="fas fa-city"
                    content={currentData.city}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="city"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat orașul acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Județ"
                    icon="fas fa-map"
                    content={currentData.county}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="county"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat județul acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Cod poștal"
                    icon="fas fa-mail-bulk"
                    content={currentData.postal_code}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="postal_code"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat codul poștal acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Țară"
                    icon="fas fa-flag"
                    content={currentData.country}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="country"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrată țara acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />
                </div>
              </StandardCard>

              {/* Contact Information */}
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-address-card text-indigo-500 mr-2"></i>
                  Informații de contact
                </h3>
                
                <div className="space-y-3 text-sm">
                  <EditableTextSection
                    title="Telefon"
                    icon="fas fa-phone"
                    content={currentData.phone}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="phone"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat telefonul acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Email"
                    icon="fas fa-envelope"
                    content={currentData.email}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="email"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat emailul acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Website"
                    icon="fas fa-globe"
                    content={currentData.website}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="website"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat website-ul acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Facebook"
                    icon="fab fa-facebook"
                    content={currentData.facebook}
                    type="institution"
                    entityId={currentData.id}
                    fieldName="facebook"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat profilul Facebook al acestei instituții. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />
                </div>
              </StandardCard>
            </div>

            {/* Right Column - Detailed Information */}
            <div className="xl:col-span-2 space-y-4 sm:space-y-6">
              
              {/* Description */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <EditableTextSection
                  content={currentData.description}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="description"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată o descriere pentru această instituție."
                />
              </StandardCard>

              {/* History */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Istoric
                </h3>
                <EditableTextSection
                  content={currentData.history}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="history"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrat istoricul acestei instituții."
                />
              </StandardCard>

              {/* Mission */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-bullseye text-indigo-500 mr-2"></i>
                  Misiune
                </h3>
                <EditableTextSection
                  content={currentData.mission}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="mission"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată misiunea acestei instituții."
                />
              </StandardCard>

              {/* Vision */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-eye text-indigo-500 mr-2"></i>
                  Viziune
                </h3>
                <EditableTextSection
                  content={currentData.vision}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="vision"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată viziunea acestei instituții."
                />
              </StandardCard>

              {/* Awards */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <EditableTextSection
                  content={currentData.awards}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="awards"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate premii și distincții pentru această instituție."
                />
              </StandardCard>

              {/* Notable Productions */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Producții notabile
                </h3>
                <EditableTextSection
                  content={currentData.notable_productions}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="notable_productions"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate producții notabile pentru această instituție."
                />
              </StandardCard>

              {/* Activities */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                  Activități
                </h3>
                <EditableTextSection
                  content={currentData.activities}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="activities"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate activități pentru această instituție."
                />
              </StandardCard>

              {/* Achievements */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <EditableTextSection
                  content={currentData.achievements}
                  type="institution"
                  entityId={currentData.id}
                  fieldName="achievements"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate realizări pentru această instituție."                />
              </StandardCard>
            </div>
          </div>
        )}
      </div>
      </div>
    </StandardPageLayout>
  );
};

export default EditInstitutionPage;
