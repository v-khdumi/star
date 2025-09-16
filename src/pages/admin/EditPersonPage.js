import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import StandardCard from '../../components/common/StandardCard';
import EditableTextSection from '../../components/common/EditableTextSection';
import EditableDropdownSection from '../../components/common/EditableDropdownSection';
import apiAdapter from '../../services/apiAdapter';

const EditPersonPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  // State for rich text content updates
  const [currentData, setCurrentData] = useState({});

  // Options for dropdown fields
  const sexOptions = [
    { value: 'M', label: 'Masculin' },
    { value: 'F', label: 'Feminin' }
  ];
  const professionOptions = [
    { value: 'actor', label: 'Actor' },
    { value: 'regizor', label: 'Regizor' },
    { value: 'dramaturg', label: 'Dramaturg' },
    { value: 'scenograf', label: 'Scenograf' },
    { value: 'compozitor', label: 'Compozitor' },
    { value: 'coregraf', label: 'Coregraf' },
    { value: 'producator', label: 'Producător' },
    { value: 'critic', label: 'Critic teatral' },
    { value: 'pedagog', label: 'Pedagog' },
    { value: 'jurnalist', label: 'Jurnalist' },
    { value: 'altele', label: 'Altele' }
  ];

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setCurrentData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };  // Update currentData when person changes
  useEffect(() => {
    if (person) {
      // Extract the actual person data from the API response
      const personData = person.data || person;
      setCurrentData(personData);
    } else {
      setCurrentData({});
    }
  }, [person]);useEffect(() => {
    const fetchPerson = async () => {
      try {
        setLoading(true);
        const response = await apiAdapter.getPerson(id);
        
        if (response.success) {
          setPerson(response.data);
        } else {
          setMessage({ 
            type: 'error', 
            text: 'Persoana nu a putut fi găsită' 
          });
        }
      } catch (error) {
        console.error('Error fetching person:', error);
        setMessage({ 
          type: 'error', 
          text: 'Eroare la încărcarea datelor persoanei' 
        });
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchPerson();
    }
  }, [id]);

  if (loading) {
    return (      <StandardPageLayout
        title="Editează persoană"
        subtitle="Se încarcă datele..."
        icon="fas fa-user"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Se încarcă datele persoanei...</p>
        </div>
      </StandardPageLayout>
    );
  }

  if (!person && !loading && message?.type === 'error') {
    return (      <StandardPageLayout
        title="Editează persoană"
        subtitle="Eroare"
        icon="fas fa-user"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600 mb-4">{message.text}</p>
          <button
            onClick={() => navigate('/persoane')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Înapoi la persoane
          </button>
        </div>
      </StandardPageLayout>
    );
  }
  return (
    <StandardPageLayout
      title={person?.data ? `Editează persoana: ${person.data.first_name || ''} ${person.data.last_name || ''}`.trim() : 'Editează persoană'}
      subtitle="Modificați informațiile persoanei"
      icon="fas fa-user"
      breadcrumbs={[
        { label: 'Acasă', to: '/' },
        { label: 'Persoane', to: '/persoane' },
        { label: person?.data ? `${person.data.first_name || ''} ${person.data.last_name || ''}`.trim() : 'Editează', to: null }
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
              
              {/* Person Avatar */}
              <div className="absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
                {currentData?.image_url || currentData?.image ? (
                  <img 
                    src={currentData.image_url || currentData.image} 
                    alt={`${currentData.first_name || ''} ${currentData.last_name || ''}`.trim()}
                    className="w-full h-full object-cover"
                    onError={(e) => { 
                      e.target.onerror = null;
                      e.target.src = '/images/profile-placeholder.jpg';
                    }}
                  />
                ) : null}
                <div className={`w-full h-full ${currentData?.image_url || currentData?.image ? 'hidden' : 'flex'} items-center justify-center`}>
                  <i className="fas fa-user text-2xl sm:text-4xl text-indigo-600"></i>
                </div>
              </div>
              
              {/* Name and Type */}
              <div className="absolute bottom-2 sm:bottom-3 left-20 sm:left-32 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">
                  {currentData?.first_name && currentData?.last_name 
                    ? `${currentData.first_name} ${currentData.last_name}`.trim() 
                    : 'Editează persoană'}
                </h1>
                {currentData?.profession && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">{currentData.profession}</p>
                )}
              </div>
            </div>
            
            {/* Space for person icon */}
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

        {/* Person Details with Inline Editing */}
        {!loading && (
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
                    title="Prenume"
                    icon="fas fa-user"
                    content={currentData.first_name || currentData.firstName}
                    type="person"
                    entityId={currentData.id}
                    fieldName="first_name"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat prenumele acestei persoane. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Nume"
                    icon="fas fa-user"
                    content={currentData.last_name || currentData.lastName}
                    type="person"
                    entityId={currentData.id}
                    fieldName="last_name"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat numele acestei persoane. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableDropdownSection
                    title="Sex"
                    icon="fas fa-venus-mars"
                    content={currentData.sex}
                    options={sexOptions}
                    placeholder="Selectează sexul..."
                    type="person"
                    entityId={currentData.id}
                    fieldName="sex"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableDropdownSection
                    title="Profesie"
                    icon="fas fa-briefcase"
                    content={currentData.profession}
                    options={professionOptions}
                    placeholder="Selectează profesia..."
                    type="person"
                    entityId={currentData.id}
                    fieldName="profession"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableTextSection
                    title="Naționalitate"
                    icon="fas fa-flag"
                    content={currentData.nationality}
                    type="person"
                    entityId={currentData.id}
                    fieldName="nationality"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrată naționalitatea acestei persoane. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Data nașterii"
                    icon="fas fa-birthday-cake"
                    content={currentData.birth_date || currentData.birthDate}
                    type="person"
                    entityId={currentData.id}
                    fieldName="birth_date"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrată data nașterii acestei persoane. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Locul nașterii"
                    icon="fas fa-map-marker-alt"
                    content={currentData.birth_place || currentData.birthPlace}
                    type="person"
                    entityId={currentData.id}
                    fieldName="birth_place"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat locul nașterii acestei persoane. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Data morții"
                    icon="fas fa-cross"
                    content={currentData.death_date || currentData.deathDate}
                    type="person"
                    entityId={currentData.id}
                    fieldName="death_date"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrată data morții acestei persoane. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Locul morții"
                    icon="fas fa-cross"
                    content={currentData.death_place || currentData.deathPlace}
                    type="person"
                    entityId={currentData.id}
                    fieldName="death_place"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat locul morții acestei persoane. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />
                </div>
              </StandardCard>
            </div>

            {/* Right Column - Detailed Information */}
            <div className="xl:col-span-2 space-y-4 sm:space-y-6">
              
              {/* Biography */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-user-circle text-indigo-500 mr-2"></i>
                  Biografie
                </h3>
                <EditableTextSection
                  content={currentData.biography}
                  type="person"
                  entityId={currentData.id}
                  fieldName="biography"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată o biografie pentru această persoană. Faceți clic pentru a adăuga conținut."
                />
              </StandardCard>

              {/* Description */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <EditableTextSection
                  content={currentData.description}
                  type="person"
                  entityId={currentData.id}
                  fieldName="description"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată o descriere pentru această persoană. Faceți clic pentru a adăuga conținut."
                />
              </StandardCard>

              {/* Education */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                  Formare și studii
                </h3>
                <EditableTextSection
                  content={currentData.education}
                  type="person"
                  entityId={currentData.id}
                  fieldName="education"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate informații despre educația acestei persoane. Faceți clic pentru a adăuga conținut."
                />
              </StandardCard>

              {/* Awards and Distinctions */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <EditableTextSection
                  content={currentData.awards}
                  type="person"
                  entityId={currentData.id}
                  fieldName="awards"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate premii și distincții pentru această persoană. Faceți clic pentru a adăuga conținut."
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
                  type="person"
                  entityId={currentData.id}
                  fieldName="achievements"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate realizări pentru această persoană. Faceți clic pentru a adăuga conținut."
                />
              </StandardCard>

              {/* Career Highlights */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Puncte de vârf în carieră
                </h3>
                <EditableTextSection
                  content={currentData.career_highlights}
                  type="person"
                  entityId={currentData.id}
                  fieldName="career_highlights"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate puncte de vârf în cariera acestei persoane. Faceți clic pentru a adăuga conținut."
                />
              </StandardCard>

              {/* Bibliography */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Surse și bibliografie științifică
                </h3>
                <EditableTextSection
                  content={currentData.bibliography}
                  type="person"
                  entityId={currentData.id}
                  fieldName="bibliography"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată bibliografia pentru această persoană. Faceți clic pentru a adăuga conținut."                />
              </StandardCard>
            </div>
          </div>
        )}
      </div>
      </div>
    </StandardPageLayout>
  );
};

export default EditPersonPage;
