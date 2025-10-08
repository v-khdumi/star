// Pagina de editare inline pentru persoane cu design identic cu pagina de detalii
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import StandardCard from '../../components/common/StandardCard';
import EditableTextSection from '../../components/common/EditableTextSection';
import DateFieldsInput from '../../components/form/DateFieldsInput';
import SocialShareButtons from '../../components/common/SocialShareButtons';
import StandardAlert from '../../components/common/StandardAlert';
import EditableFooter from '../../components/common/EditableFooter';
import UnifiedGallery from '../../components/galleries/UnifiedGallery';
import PersonWorksManager from '../../components/persons/PersonWorksManager';
import PersonProductionsManager from '../../components/persons/PersonProductionsManager';
import PersonInstitutionsManager from '../../components/persons/PersonInstitutionsManager';
import { useAuth } from '../../context/AuthContext';
import externalImageService from '../../services/externalImageService';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const InlineEditPersonPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { canManageContent } = useAuth();
    // States
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);  // State for tracking original data for change detection
  const [originalData, setOriginalData] = useState({});
    // State for tracking current data updates
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);  const [success, setSuccess] = useState('');
  const [imageVersion, setImageVersion] = useState(0); // For forcing header image refresh
    // Gallery management states
  const [gallery, setGallery] = useState([]);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [imageSourceType, setImageSourceType] = useState('url');

  // Relationship management states
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);// Better change detection - compare specific fields that matter
  const hasChanges = useMemo(() => {
    if (!editData || !originalData) return false;
      // Fields to compare for changes
    const fieldsToCheck = [
      'first_name', 'last_name', 'birth_date', 'death_date', 'birthplace', 
      'nationality', 'profession', 'qualification', 'sex', 'biography',
      'notes', 'isActive', 'image_url', 'image'
    ];
    
    for (const field of fieldsToCheck) {
      const editValue = editData[field];
      const originalValue = originalData[field];
        // Handle null/undefined values
      if ((editValue || '') !== (originalValue || '')) {
        console.log(`🔄 Person change detected in field "${field}": "${originalValue}" -> "${editValue}"`);
        return true;
      }
    }
    console.log('📝 No changes detected in person edit data');
    return false;
  }, [editData, originalData]);
  
  // Debug logging
  console.log('🔍 Change Detection Debug:', {
    hasEditData: !!editData,
    hasOriginalData: !!originalData,
    hasChanges: hasChanges,
    editDataSample: editData ? { 
      first_name: editData.first_name, 
      last_name: editData.last_name 
    } : null,
    originalDataSample: originalData ? { 
      first_name: originalData.first_name, 
      last_name: originalData.last_name 
    } : null
  });  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setEditData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };

  // Handle change for DateFieldsInput components (expects e.target.name and e.target.value)
  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
  };
  // Handle real-time updates during editing (for change detection)
  const handleRealTimeUpdate = (fieldName, newContent) => {
    setEditData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };

  // Gallery management functions
  const handleGalleryUpdate = (newGallery) => {
    setGallery(newGallery);
  };
  const handleSelectFromGallery = (image) => {
    console.log('📸 Selected image from gallery for profile:', image);
    setSelectedGalleryImage(image);
    setEditData(prev => ({
      ...prev,
      image: image.url,
      image_url: image.url,
      imageUrl: image.url,
      selectedGalleryImageId: image.id,
      profileImageFromGallery: true
    }));
    // Force header image refresh
    setImageVersion(prev => prev + 1);
  };
  const handleSwitchToUrl = () => {
    console.log('🔄 Switching to URL input mode');
    setSelectedGalleryImage(null);
    setImageSourceType('url');
    setEditData(prev => ({
      ...prev,
      profileImageFromGallery: false,
      selectedGalleryImageId: null
    }));
  };
  // Load gallery images
  const loadGalleryImages = async (personId) => {
    try {
      if (!personId) return;
      console.log('📸 InlineEditPersonPage: Loading gallery images for person:', personId);
      const response = await apiClient.get(`/images/gallery/person/${personId}`);
      console.log('📸 InlineEditPersonPage: Raw gallery response:', response);
      
      if (response.data?.success && Array.isArray(response.data.images)) {
        console.log('✅ InlineEditPersonPage: Loaded gallery images (success format):', response.data.images.length, 'for person', personId, ':', response.data.images?.map(img => ({ id: img.id, url: img.url })));
        setGallery(response.data.images);
      } else if (Array.isArray(response.data)) {
        console.log('✅ InlineEditPersonPage: Loaded gallery images (direct array):', response.data.length, 'for person', personId, ':', response.data?.map(img => ({ id: img.id, url: img.url })));
        setGallery(response.data);
      } else {
        console.log('⚠️ InlineEditPersonPage: No gallery images found for person', personId);
        setGallery([]);
      }
      
    } catch (error) {
      console.error('❌ InlineEditPersonPage: Error loading gallery images for person', personId, ':', error);      setGallery([]); // Set empty array on error to avoid undefined issues
    }
  };

  // Load related works for person
  const loadRelatedWorks = async (personId) => {
    try {
      if (!personId) return;
      console.log('📚 Loading related works for person:', personId);
      const response = await apiClient.get(`/persons/${personId}/works`);
      
      if (response.data?.success && Array.isArray(response.data.works)) {
        console.log('✅ Loaded related works (success format):', response.data.works.length);
        setRelatedWorks(response.data.works);
      } else if (Array.isArray(response.data)) {
        console.log('✅ Loaded related works (direct array):', response.data.length);
        setRelatedWorks(response.data);
      } else {
        console.log('⚠️ No related works found');
        setRelatedWorks([]);
      }
    } catch (error) {
      console.error('❌ Error loading related works:', error);
      setRelatedWorks([]);
    }
  };

  // Load related productions for person
  const loadRelatedProductions = async (personId) => {
    try {
      if (!personId) return;
      console.log('🎭 Loading related productions for person:', personId);
      const response = await apiClient.get(`/persons/${personId}/productions`);
      
      if (response.data?.success && Array.isArray(response.data.productions)) {
        console.log('✅ Loaded related productions (success format):', response.data.productions.length);
        setRelatedProductions(response.data.productions);
      } else if (Array.isArray(response.data)) {
        console.log('✅ Loaded related productions (direct array):', response.data.length);
        setRelatedProductions(response.data);
      } else {
        console.log('⚠️ No related productions found');
        setRelatedProductions([]);
      }
    } catch (error) {
      console.error('❌ Error loading related productions:', error);
      setRelatedProductions([]);
    }
  };

  // Load related institutions for person
  const loadRelatedInstitutions = async (personId) => {
    try {
      if (!personId) return;
      console.log('🏛️ Loading related institutions for person:', personId);
      const response = await apiClient.get(`/persons/${personId}/institutions`);
      
      if (response.data?.success && Array.isArray(response.data.institutions)) {
        console.log('✅ Loaded related institutions (success format):', response.data.institutions.length);
        setRelatedInstitutions(response.data.institutions);
      } else if (Array.isArray(response.data)) {
        console.log('✅ Loaded related institutions (direct array):', response.data.length);
        setRelatedInstitutions(response.data);
      } else {
        console.log('⚠️ No related institutions found');
        setRelatedInstitutions([]);
      }
    } catch (error) {
      console.error('❌ Error loading related institutions:', error);
      setRelatedInstitutions([]);
    }
  };

// Data fetching
  useEffect(() => {
    const fetchPerson = async () => {
      try {
        const res = await apiClient.get(`/persons/${id}`);
        const pers = res?.data?.data || res?.data;
        
        if (pers) {
          setPerson(pers);
          setOriginalData({ ...pers }); // Store original data for change comparison
          setEditData({ ...pers }); // Initialize edit data with person data
            // Load gallery images
          loadGalleryImages(pers.id);
          
          // Load related entities
          loadRelatedWorks(pers.id);
          loadRelatedProductions(pers.id);
          loadRelatedInstitutions(pers.id);
        }

      } catch (err) {
        setMessage({ type: 'error', text: 'Eroare la încărcarea detaliilor persoanei.' });
      }
      setLoading(false);
    };

    fetchPerson();
  }, [id]);

  // Update editData when person changes
  useEffect(() => {
    if (person && Object.keys(editData).length === 0) {
      setEditData({ ...person });
    }
  }, [person, editData]);
  // Save changes
  const handleSave = async () => {
    if (!canManageContent()) return;
    
    setSaving(true);
    setError(null);
    try {
      await apiClient.put(`/persons/${person.id}`, editData);
      setSuccess('Persoana a fost actualizată cu succes.');
      
      // Update person state with edited data
      const updatedPerson = { ...person, ...editData };
      setPerson(updatedPerson);
      setOriginalData({ ...updatedPerson }); // Update original data after save
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('Error updating person:', error);
      setError(error.response?.data?.message || error.message || 'Eroare la salvare.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
    setSaving(false);
  };  // Cancel changes
  const handleCancel = () => {
    setEditData({ ...originalData }); // Reset to original data
  };

  // Handle updates from relationship managers
  const handleWorksUpdated = (updatedWorks) => {
    console.log('📚 Works updated:', updatedWorks);
    setRelatedWorks(updatedWorks);
  };

  const handleProductionsUpdated = (updatedProductions) => {
    console.log('🎭 Productions updated:', updatedProductions);
    setRelatedProductions(updatedProductions);
  };

  const handleInstitutionsUpdated = (updatedInstitutions) => {
    console.log('🏛️ Institutions updated:', updatedInstitutions);
    setRelatedInstitutions(updatedInstitutions);
  };

  if (loading) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Persoane', to: '/persoane' },
      { label: 'Editează', to: null },
    ];
    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Persoană" 
        subtitle="Încărcăm informațiile persoanei..."
        icon="fas fa-user"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
            <p className="text-gray-600">Se încarcă datele persoanei...</p>
          </div>
        </div>
      </StandardPageLayout>
    );
  }

  if (!person && !loading && message?.type === 'error') {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Persoane', to: '/persoane' },
      { label: 'Editează', to: null }
    ];
    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Persoană" 
        subtitle="Eroare"
        icon="fas fa-user"
        breadcrumbs={breadcrumbs}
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

  if (!person) {
    return null;
  }

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: '/persoane' },
    { label: cleanText(`${editData.first_name || ''} ${editData.last_name || ''}`.trim()), to: `/persoane/${id}` },
    { label: 'Editează', to: null },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={person ? `Editează persoana: ${cleanText(`${editData.first_name || ''} ${editData.last_name || ''}`.trim()) || 'Necunoscut'}` : 'Editează persoană'}
      subtitle="Modificați informațiile persoanei"
      icon="fas fa-user"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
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

        {/* Success/Error Messages */}        {success && (
          <StandardAlert type="success" className="mb-6">
            {success}
          </StandardAlert>
        )}
        {error && (
          <StandardAlert type="error" className="mb-6">
            {error}
          </StandardAlert>
        )}

        {/* Edit Mode Indicator */}
        <div className="mb-6">
          <StandardAlert type="info">
            <i className="fas fa-edit mr-2"></i>
            Mod editare activ - câmpurile sunt editabile. Faceți clic pe un câmp pentru a-l modifica.
          </StandardAlert>
        </div>

        {/* Profile Header Card - EDITABLE */}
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
              }}></div>              {/* Person Image */}
              <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">                <img 
                  key={`header-image-${editData.image || editData.image_url || editData.imageUrl || 'no-src'}-v${imageVersion}`}
                  src={editData.image || editData.image_url || editData.imageUrl || externalImageService.getFallbackImage('person')} 
                  alt={`Foto pentru ${editData.first_name} ${editData.last_name}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200 cursor-pointer"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage('person');
                  }}
                />
              </div>
              
              {/* Name and Title */}
              <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">
                  {cleanText(`${editData.first_name || ''} ${editData.last_name || ''}`.trim()) || 'Persoană'}
                </h1>
                {(editData.main_profession || editData.profession || editData.qualification) && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">
                    {editData.main_profession || editData.profession || editData.qualification}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-20 sm:mt-24"></div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information - EDITABLE */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            
            {/* Basic Information - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">Prenume:</div>                  <EditableTextSection
                    content={editData.first_name}
                    type="person"
                    entityId={editData.id}                    fieldName="first_name"
                    onContentUpdate={handleContentUpdate} 
                    onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Prenume..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Nume:</div>                  <EditableTextSection
                    content={editData.last_name}
                    type="person"
                    entityId={editData.id}                    fieldName="last_name"
                    onContentUpdate={handleContentUpdate} 
                    onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Nume..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Profesie principală:</div>                  <EditableTextSection
                    content={editData.main_profession || editData.profession}
                    type="person"
                    entityId={editData.id}
                    fieldName="main_profession"
                    onContentUpdate={handleContentUpdate}
                    onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Profesia principală..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Naționalitate:</div>
                  <EditableTextSection
                    content={editData.nationality}
                    type="person"                    entityId={editData.id}
                    fieldName="nationality"
                    onContentUpdate={handleContentUpdate}
                    onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Naționalitatea..."
                  />
                </div>                  <div>
                  <div className="text-gray-500 font-medium mb-1">Data nașterii:</div>
                  <DateFieldsInput
                    label=""
                    name="birth_date"
                    value={editData.birth_date || ''}
                    onChange={handleDateChange}
                    compact={true}
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Locul nașterii:</div>
                  <EditableTextSection                    content={editData.birth_place}
                    type="person"
                    entityId={editData.id}
                    fieldName="birth_place"
                    onContentUpdate={handleContentUpdate}
                    onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Locul nașterii..."
                  />
                </div>
                  <div>
                  <div className="text-gray-500 font-medium mb-1">Data decesului:</div>
                  <DateFieldsInput
                    label=""
                    name="death_date"
                    value={editData.death_date || ''}
                    onChange={handleDateChange}
                    compact={true}
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Locul decesului:</div>
                  <EditableTextSection
                    content={editData.death_place}
                    type="person"
                    entityId={editData.id}
                    fieldName="death_place"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Locul decesului..."
                  />
                </div>
              </div>
            </StandardCard>
            
            {/* Contact Information - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-address-card text-indigo-500 mr-2"></i>
                Informații de contact
              </h3>
              
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">Email:</div>
                  <EditableTextSection
                    content={editData.email}
                    type="person"
                    entityId={editData.id}
                    fieldName="email"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Adresa de email..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Telefon:</div>
                  <EditableTextSection
                    content={editData.phone_number}
                    type="person"
                    entityId={editData.id}
                    fieldName="phone_number"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Numărul de telefon..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Adresă:</div>
                  <EditableTextSection
                    content={editData.address}
                    type="person"
                    entityId={editData.id}
                    fieldName="address"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Adresa..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Site personal:</div>
                  <EditableTextSection
                    content={editData.personal_website}
                    type="person"
                    entityId={editData.id}
                    fieldName="personal_website"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </StandardCard>
            
            {/* External Links - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-link text-indigo-500 mr-2"></i>
                Link-uri externe
              </h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">Wikipedia:</div>
                  <EditableTextSection
                    content={editData.wikipedia_url}
                    type="person"
                    entityId={editData.id}
                    fieldName="wikipedia_url"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="https://ro.wikipedia.org/..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">IMDb:</div>
                  <EditableTextSection
                    content={editData.imdb_url}
                    type="person"
                    entityId={editData.id}
                    fieldName="imdb_url"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="https://imdb.com/..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Cinemagia:</div>
                  <EditableTextSection
                    content={editData.cinemagia_url}
                    type="person"
                    entityId={editData.id}
                    fieldName="cinemagia_url"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="https://cinemagia.ro/..."
                  />
                </div>
              </div>
            </StandardCard>

            {/* Social Share Section - NOT EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                Distribuie
              </h3>
              <SocialShareButtons 
                title={cleanText(`${editData.first_name || ''} ${editData.last_name || ''}`.trim())}
                subtitle={editData.main_profession || editData.profession}
              />
            </StandardCard>
          </div>
          
          {/* Right Column - Detailed Information - EDITABLE */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">

            {/* Biography Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                Biografie
              </h3>
              <EditableTextSection
                content={editData.biography}
                type="person"
                entityId={editData.id}
                fieldName="biography"
                onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Biografia persoanei..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Education Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                Educație
              </h3>
              <EditableTextSection
                content={editData.education}
                type="person"
                entityId={editData.id}
                fieldName="education"
                onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Informații despre educație..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Career Highlights Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-star text-indigo-500 mr-2"></i>
                Repere în carieră
              </h3>
              <EditableTextSection
                content={editData.career_highlights}
                type="person"
                entityId={editData.id}
                fieldName="career_highlights"
                onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Momentele importante din carieră..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Awards Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                Premii și recunoașteri
              </h3>
              <EditableTextSection
                content={editData.awards}
                type="person"
                entityId={editData.id}
                fieldName="awards"
                onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Premii și recunoașteri primite..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Professional Details Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                Detalii profesionale
              </h3>
              
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">Calificări:</div>
                  <EditableTextSection
                    content={editData.qualification}
                    type="person"
                    entityId={editData.id}
                    fieldName="qualification"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Calificările profesionale..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Limbi vorbite:</div>
                  <EditableTextSection
                    content={editData.spoken_languages}
                    type="person"
                    entityId={editData.id}
                    fieldName="spoken_languages"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Limbile vorbite..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Competențe:</div>
                  <EditableTextSection
                    content={editData.skills}
                    type="person"
                    entityId={editData.id}
                    fieldName="skills"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Competențele și abilitățile..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Atribute fizice:</div>
                  <EditableTextSection
                    content={editData.physical_attributes}
                    type="person"
                    entityId={editData.id}
                    fieldName="physical_attributes"
                    onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Atribute fizice relevante..."
                  />
                </div>
              </div>
            </StandardCard>            {/* Bibliography Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-book text-indigo-500 mr-2"></i>
                Bibliografie
              </h3>
              <EditableTextSection
                content={editData.bibliography}
                type="person"
                entityId={editData.id}
                fieldName="bibliography"
                onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Resurse bibliografice și referințe..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>            {/* Relationship Management Sections - moved to right column */}
            {canManageContent() && (
              <>
                <PersonWorksManager 
                  personId={editData.id} 
                  relatedWorks={relatedWorks}
                  onWorksUpdated={handleWorksUpdated}
                />
                <PersonProductionsManager 
                  personId={editData.id} 
                  relatedProductions={relatedProductions}
                  onProductionsUpdated={handleProductionsUpdated}
                />
                <PersonInstitutionsManager 
                  personId={editData.id} 
                  relatedInstitutions={relatedInstitutions}
                  onInstitutionsUpdated={handleInstitutionsUpdated}
                />
              </>
            )}

            {/* Gallery Management */}            <UnifiedGallery
              entityType="person"
              entityId={editData.id}
              gallery={gallery}
              currentMainImage={editData.image || editData.image_url || editData.imageUrl ? { url: editData.image || editData.image_url || editData.imageUrl, id: editData.selectedGalleryImageId } : null}
              onGalleryUpdate={handleGalleryUpdate}              onMainImageChange={(imageData) => {
                // Update only the edit data for change detection
                setEditData(prev => ({
                  ...prev,
                  image: imageData.image_url,
                  image_url: imageData.image_url,
                  imageUrl: imageData.image_url,
                  selectedGalleryImageId: imageData.selectedGalleryImageId
                }));
                // Force header image refresh
                setImageVersion(prev => prev + 1);
              }}
              showExtended={true}
              showManagement="always"
              formMode={true}
              selectedGalleryImage={selectedGalleryImage}
              handleSelectFromGallery={handleSelectFromGallery}
              handleSwitchToUrl={handleSwitchToUrl}
              imageSourceType={imageSourceType}              setImageSourceType={setImageSourceType}            />

            {/* Administrative Information - EDITABLE but only for admins */}
            {canManageContent() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-cog text-indigo-500 mr-2"></i>
                  Informații administrative
                </h3>
                
                <div className="space-y-4 text-sm">
                  <div>
                    <div className="text-gray-500 font-medium mb-1">Note interne:</div>
                    <EditableTextSection
                      content={editData.notes}
                      type="person"
                      entityId={editData.id}
                      fieldName="notes"
                      onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate}
                      placeholder="Note interne (vizibile doar pentru administratori)..."
                      isRichText={true}
                      compact={false}
                    />
                  </div>
                  
                  <div>
                    <div className="text-gray-500 font-medium mb-1">Stare activă:</div>
                    <select
                      value={editData.isActive ? 'true' : 'false'}
                      onChange={(e) => handleContentUpdate('isActive', e.target.value === 'true')}
                      className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="true">Activ</option>
                      <option value="false">Inactiv</option>
                    </select>
                  </div>
                </div>
              </StandardCard>
            )}          </div>
        </div>
      </div>      {/* EditableFooter with auto-save message */}      <EditableFooter
        onSave={handleSave}
        onCancel={handleCancel}
        saving={saving}
        hasChanges={hasChanges}
        saveButtonText="Salvează modificările"
        cancelButtonText="Anulează"
      />

      {/* Add bottom padding to account for fixed footer */}
      <div className="h-20"></div>
    </StandardPageLayout>
  );
};

export default InlineEditPersonPage;
