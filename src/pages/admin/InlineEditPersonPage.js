// Pagina de editare inline pentru persoane cu design identic cu pagina de detalii
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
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

// DetailCard - Component that matches detail page styling exactly
const DetailCard = ({ title, icon, children, className = '' }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}>
    {title && (
      <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-white">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          {icon && <i className={`${icon} text-indigo-500 mr-2`}></i>}
          {title}
        </h3>
      </div>
    )}
    <div className="p-5">
      {children}
    </div>
  </div>
);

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
  const [videos, setVideos] = useState([]); // Video gallery
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [imageSourceType, setImageSourceType] = useState('url');

  // Relationship management states
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);

  // Combined gallery with images and videos for UnifiedGallery
  const combinedGallery = useMemo(() => {
    return [...gallery, ...videos];
  }, [gallery, videos]);

  // Current main image - use image_url or first gallery image as fallback
  const currentMainImage = useMemo(() => {
    if (editData?.image_url || editData?.image || editData?.imageUrl) {
      return { url: editData.image_url || editData.image || editData.imageUrl };
    }
    // Fallback to first image in gallery
    if (gallery && gallery.length > 0) {
      const firstImage = gallery[0];
      return { url: firstImage.url || `/api/files/${firstImage.image_id}` };
    }
    return null;
  }, [editData, gallery]);

  // Better change detection - compare specific fields that matter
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

  // Load videos for person gallery
  const loadVideos = async (personId) => {
    try {
      if (!personId) return;
      console.log('🎬 InlineEditPersonPage: Loading videos for person:', personId);
      const response = await apiClient.get(`/videos/person/${personId}`);
      console.log('🎬 InlineEditPersonPage: Raw videos response:', response);
      
      if (response.data?.success && Array.isArray(response.data.videos)) {
        // Mark videos with type for UnifiedGallery to recognize
        const videosWithType = response.data.videos.map(video => ({
          ...video,
          type: 'video'
        }));
        setVideos(videosWithType);
        console.log('✅ InlineEditPersonPage: Videos loaded:', videosWithType.length);
      } else {
        setVideos([]);
      }
    } catch (error) {
      console.warn('❌ InlineEditPersonPage: Could not load videos:', error);
      setVideos([]);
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
            // Load gallery images and videos
          loadGalleryImages(pers.id);
          loadVideos(pers.id);
          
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
      await apiClient.put(`/entities/persons/${person.id}`, editData);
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
        </div>        {/* Profile Header Card - matching detail page style */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-4">
          <div className="relative">
            {/* Header Background - Reduced height like detail page */}
            <div className="relative h-20 sm:h-24 rounded-t-lg" style={{ 
              background: 'rgb(44, 82, 130)'
            }}>
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
                {/* Person Image - Smaller like detail page */}
              <div className="absolute -bottom-12 sm:-bottom-14 left-4 sm:left-6 w-28 sm:w-32 h-36 sm:h-44 rounded-lg overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center">
                <img 
                  key={`header-image-${currentMainImage?.url || 'no-src'}-v${imageVersion}`}
                  src={currentMainImage?.url || externalImageService.getFallbackImage('person')} 
                  alt={`Foto pentru ${editData.first_name} ${editData.last_name}`}
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-200 cursor-pointer"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage('person');
                  }}
                />
              </div>
              
              {/* Name and Title - Adjusted position like detail page */}
              <div className="absolute bottom-2 left-36 sm:left-44 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">
                  {cleanText(`${editData.first_name || ''} ${editData.last_name || ''}`.trim()) || 'Persoană'}
                </h1>
                {(editData.main_profession || editData.profession || editData.qualification) && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm break-words mt-1">
                    {editData.main_profession || editData.profession || editData.qualification}
                  </p>
                )}
              </div>
            </div>
          </div>
          
          {/* Quick Info Strip - Inline horizontal like detail page */}
          <div className="mt-14 sm:mt-16 px-4 sm:px-6 pb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
            {editData.nationality && (
              <span className="flex items-center gap-1">
                <i className="fas fa-globe text-indigo-500 text-xs"></i>
                <span>{cleanText(editData.nationality)}</span>
              </span>
            )}
            {editData.birth_date && (
              <span className="flex items-center gap-1">
                <i className="fas fa-birthday-cake text-indigo-500 text-xs"></i>
                <span>{cleanText(editData.birth_date)}</span>
              </span>
            )}
          </div>
        </div>        {/* 🔥 MODERNIZED Single Column Layout - Full width content like detail page */}
        <div className="space-y-4">
            
            {/* Basic Information - EDITABLE */}
            <DetailCard title="Informații de bază" icon="fas fa-info-circle">
              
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
                  />                </div>
              </div>
            </DetailCard>
            
            {/* Contact Information - EDITABLE */}
            <DetailCard title="Informații de contact" icon="fas fa-address-card">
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
                  />                </div>
              </div>
            </DetailCard>
            
            {/* External Links - EDITABLE */}
            <DetailCard title="Link-uri externe" icon="fas fa-link">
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
                    placeholder="https://cinemagia.ro/..."                  />                </div>
              </div>
            </DetailCard>

            {/* Social Share Section - NOT EDITABLE */}
            <DetailCard title="Distribuie" icon="fas fa-share-alt">
              <SocialShareButtons 
                title={cleanText(`${editData.first_name || ''} ${editData.last_name || ''}`.trim())}
                subtitle={editData.main_profession || editData.profession}
              />
            </DetailCard>

            {/* Biography Section - EDITABLE */}
            <DetailCard title="Biografie" icon="fas fa-file-alt">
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
            </DetailCard>

            {/* Education Section - EDITABLE */}
            <DetailCard title="Educație" icon="fas fa-graduation-cap">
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
            </DetailCard>

            {/* Career Highlights Section - EDITABLE */}
            <DetailCard title="Repere în carieră" icon="fas fa-star">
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
            </DetailCard>

            {/* Awards Section - EDITABLE */}
            <DetailCard title="Premii și recunoașteri" icon="fas fa-trophy">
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
            </DetailCard>            {/* Professional Details Section - EDITABLE */}
            <DetailCard title="Detalii profesionale" icon="fas fa-briefcase">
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
            </DetailCard>

            {/* Bibliography Section - EDITABLE */}
            <DetailCard title="Bibliografie" icon="fas fa-book">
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
            </DetailCard>{/* Relationship Management Sections - moved to right column */}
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
              gallery={combinedGallery}
              currentMainImage={currentMainImage}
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
              imageSourceType={imageSourceType}              setImageSourceType={setImageSourceType}            />            {/* Administrative Information - EDITABLE but only for admins */}
            {canManageContent() && (
              <DetailCard title="Informații administrative" icon="fas fa-cog">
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
                  </div>                </div>
              </DetailCard>
            )}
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
