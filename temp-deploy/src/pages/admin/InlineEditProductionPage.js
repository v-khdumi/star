// Pagina de editare inline pentru producții cu design identic cu pagina de detalii
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import StandardCard from '../../components/common/StandardCard';
import EditableTextSection from '../../components/common/EditableTextSection';
import EditablePersonField from '../../components/common/EditablePersonField';
import SocialShareButtons from '../../components/common/SocialShareButtons';
import StandardAlert from '../../components/common/StandardAlert';
import EditableFooter from '../../components/common/EditableFooter';
import UnifiedGallery from '../../components/galleries/UnifiedGallery';
import DateFieldsInput from '../../components/form/DateFieldsInput';
import ProductionRoleMapper from '../../components/productions/ProductionRoleMapper';
import ProductionWorksManager from '../../components/productions/ProductionWorksManager';
import { useAuth } from '../../context/AuthContext';
import externalImageService from '../../services/externalImageService';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const InlineEditProductionPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { canManageContent } = useAuth();
    // States
  const [production, setProduction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Image source management for gallery functionality
  const [imageSourceType, setImageSourceType] = useState('url');
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');
  const [imageVersion, setImageVersion] = useState(0); // For forcing header image refresh
    // State for tracking current data updates and change detection
  const [editData, setEditData] = useState({});
  const [originalData, setOriginalData] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);  const [success, setSuccess] = useState('');
  // Better change detection - compare specific fields that matter
  const hasChanges = useMemo(() => {
    if (!editData || !originalData) return false;    // Fields to compare for changes
    const fieldsToCheck = [
      'title', 'slug', 'type', 'genre', 'status', 'premiere_date', 
      'end_date', 'closing_date', 'description', 'synopsis', 'program_notes', 
      'awards', 'bibliography', 'image_url', 'director', 'assistant_director',
      'scenographer', 'costume_designer', 'music_composer', 'choreographer',
      'sound_designer', 'lighting_designer', 'video_designer', 'dramaturg',
      'producer', 'executive_producer', 'performances_count', 'total_performances'
    ];
      for (const field of fieldsToCheck) {
      const editValue = (editData && editData[field]) || '';
      const originalValue = (originalData && originalData[field]) || '';
      
      // Handle null/undefined values
      if (editValue !== originalValue) {
        console.log(`🔄 Change detected in field "${field}": "${originalValue}" -> "${editValue}"`);
        return true;
      }
    }
    console.log('📝 No changes detected in production edit data');
    return false;
  }, [editData, originalData]);
  
  // Stable callbacks for GalleryManager to prevent infinite re-renders
  const handleGalleryUpdate = useCallback((newGallery) => {
    setGallery(newGallery);
  }, []);
  const handleMainImageChange = useCallback((imageData) => {
    setProduction(prev => ({
      ...prev,
      image_url: imageData.image_url,
      selectedGalleryImageId: imageData.selectedGalleryImageId
    }));
    setEditData(prev => ({
      ...prev,
      image_url: imageData.image_url,
      selectedGalleryImageId: imageData.selectedGalleryImageId
    }));
  }, []);
  // Gallery image source management functions
  const handleSelectFromGallery = useCallback((galleryImage) => {
    if (!canManageContent()) return;
    
    console.log('🌟 Setting image as main from gallery:', galleryImage);
    
    // Get the proper image URL
    let imageUrl = galleryImage.url || galleryImage.image_url || galleryImage.src;
    if (!imageUrl && galleryImage.image_id) {
      imageUrl = `/api/files/${galleryImage.image_id}`;
    }
    
    console.log('🌟 Using image URL:', imageUrl);
    
    setSelectedGalleryImage(galleryImage);
    setPreviewImage(imageUrl);
    setImageSourceType('gallery');
    
    // Update both production and edit data
    const imageUpdate = {
      image_url: imageUrl,
      selectedGalleryImageId: galleryImage.id
    };
      console.log('🌟 Updating production and editData with:', imageUpdate);
    
    setProduction(prev => ({ 
      ...prev, 
      ...imageUpdate 
    }));
    setEditData(prev => ({ 
      ...prev, 
      ...imageUpdate 
    }));
    
    // Force header image refresh
    setImageVersion(prev => prev + 1);
  }, [canManageContent]);
  const handleSwitchToUrl = useCallback(() => {
    setImageSourceType('url');
    setSelectedGalleryImage(null);
    const currentImageUrl = (editData && editData.image_url) || (production && production.image_url) || '/images/profile-placeholder.jpg';
    setPreviewImage(currentImageUrl);
  }, [editData, production]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
    
    // Update preview image if it's the image_url field
    if (name === 'image_url') {
      if (value) {
        const img = new Image();
        img.onload = () => setPreviewImage(value);
        img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
        img.src = value;
      } else {
        setPreviewImage('/images/profile-placeholder.jpg');
      }
    }
  }, []);  const currentMainImage = useMemo(() => {
    if (!production) return null;
    return production.image_url ? { url: production.image_url } : null;
  }, [production]);
  
  // Options for dropdowns
  const productionTypeOptions = [
    { value: 'Spectacol', label: 'Spectacol' },
    { value: 'Musical', label: 'Musical' },
    { value: 'Operă', label: 'Operă' },
    { value: 'Balet', label: 'Balet' },
    { value: 'Operetă', label: 'Operetă' },
    { value: 'Concert', label: 'Concert' },
    { value: 'Recital', label: 'Recital' },
    { value: 'Altele', label: 'Altele' }
  ];
  
  const genreOptions = [
    { value: 'Dramă', label: 'Dramă' },
    { value: 'Comedie', label: 'Comedie' },
    { value: 'Tragedie', label: 'Tragedie' },
    { value: 'Musical', label: 'Musical' },
    { value: 'Operă', label: 'Operă' },
    { value: 'Balet', label: 'Balet' },
    { value: 'Operetă', label: 'Operetă' },
    { value: 'Altele', label: 'Altele' }
  ];
    const languageOptions = [
    { value: 'română', label: 'Română' },
    { value: 'engleză', label: 'Engleză' },
    { value: 'franceză', label: 'Franceză' },
    { value: 'germană', label: 'Germană' },
    { value: 'italiană', label: 'Italiană' },
    { value: 'spaniolă', label: 'Spaniolă' },
    { value: 'rusă', label: 'Rusă' },
    { value: 'maghiară', label: 'Maghiară' },
    { value: 'altele', label: 'Altele' }
  ];

  const countryOptions = [
    { value: 'România', label: 'România' },
    { value: 'Franța', label: 'Franța' },
    { value: 'Germania', label: 'Germania' },
    { value: 'Italia', label: 'Italia' },
    { value: 'Spania', label: 'Spania' },
    { value: 'Regatul Unit', label: 'Regatul Unit' },
    { value: 'SUA', label: 'SUA' },
    { value: 'Rusia', label: 'Rusia' },
    { value: 'Ungaria', label: 'Ungaria' },
    { value: 'Austria', label: 'Austria' },
    { value: 'Cehia', label: 'Cehia' },
    { value: 'Polonia', label: 'Polonia' },
    { value: 'Bulgaria', label: 'Bulgaria' },
    { value: 'Serbia', label: 'Serbia' },
    { value: 'Ucraina', label: 'Ucraina' },
    { value: 'Altele', label: 'Altele' }
  ];

  const ageRestrictionOptions = [
    { value: 'G', label: 'G - Pentru toate vârstele' },
    { value: '3+', label: '3+ - Pentru copii de 3 ani și peste' },
    { value: '6+', label: '6+ - Pentru copii de 6 ani și peste' },
    { value: '12+', label: '12+ - Pentru adolescenți de 12 ani și peste' },
    { value: '16+', label: '16+ - Pentru adolescenți de 16 ani și peste' },
    { value: '18+', label: '18+ - Doar pentru adulți' },
    { value: 'Fără restricții', label: 'Fără restricții' }
  ];

  const durationOptions = [
    { value: '30 min', label: '30 minute' },
    { value: '45 min', label: '45 minute' },
    { value: '60 min', label: '1 oră' },
    { value: '75 min', label: '1 oră 15 minute' },
    { value: '90 min', label: '1 oră 30 minute' },
    { value: '105 min', label: '1 oră 45 minute' },
    { value: '120 min', label: '2 ore' },
    { value: '135 min', label: '2 ore 15 minute' },
    { value: '150 min', label: '2 ore 30 minute' },
    { value: '180 min', label: '3 ore' },
    { value: '210 min', label: '3 ore 30 minute' },
    { value: '240 min', label: '4 ore' }
  ];// Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setEditData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
    
    // Also update production state for immediate UI updates
    setProduction(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };

  // Handle real-time updates during editing (for change detection)
  const handleRealTimeUpdate = (fieldName, newContent) => {
    setEditData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };


  // Data fetching
  useEffect(() => {
    const fetchProduction = async () => {
      try {
        const res = await apiClient.get(`/productions/${id}`);
        const prod = res?.data?.data || res?.data;
        
        if (prod) {
          // Map additional fields
          if (!prod.genre && prod.genre_name) prod.genre = prod.genre_name;
          if (!prod.production_type && prod.production_type_name) prod.production_type = prod.production_type_name;
          if (!prod.language && prod.language_name) prod.language = prod.language_name;
          if (!prod.production_type) {
            if (prod.type_name) {
              prod.production_type = prod.type_name;
            } else if (prod.production_type_display) {
              prod.production_type = prod.production_type_display;
            }
          }
          if (!prod.city && prod.institution_city) prod.city = prod.institution_city;          setProduction(prod);
          setEditData({ ...prod }); // Initialize edit data with production data
          setOriginalData({ ...prod }); // Store original data for change comparison
          
          // Initialize image preview and source type
          if (prod.image_url) {
            setPreviewImage(prod.image_url);
            if (prod.selectedGalleryImageId) {
              setImageSourceType('gallery');
              // We'll set the selectedGalleryImage after loading the gallery
            } else {
              setImageSourceType('url');
            }
          } else {
            setPreviewImage('/images/profile-placeholder.jpg');
            setImageSourceType('url');
          }
        }
          // Fetch related data
        try {
          const personsResponse = await apiClient.get(`/productions/${id}/persons`);
          const payload = personsResponse?.data;
          let persons = [];
          if (payload?.success && Array.isArray(payload.persons)) {
            persons = payload.persons;
          } else if (Array.isArray(payload)) {
            persons = payload;
          } else if (Array.isArray(payload?.data)) {
            persons = payload.data;
          }
          
          // Remove duplicates based on person ID
          const uniquePersons = persons.filter((person, index, array) => 
            array.findIndex(p => p.id === person.id) === index
          );
            setRelatedPersons(uniquePersons);
          console.log('✅ InlineEditProductionPage: Related persons loaded, duplicates removed:', persons.length, '->', uniquePersons.length);
          console.log('🔍👥 InlineEditProductionPage: Related persons sample:', uniquePersons.slice(0, 2));
        } catch (error) {
          console.warn('Could not load related persons:', error);
        }        try {
          const worksResponse = await apiClient.get(`/productions/${id}/works`);
          let works = [];
          if (worksResponse?.data && Array.isArray(worksResponse.data)) {
            works = worksResponse.data;
          }
          
          // Remove duplicates based on work ID
          const uniqueWorks = works.filter((work, index, array) => 
            array.findIndex(w => w.id === work.id) === index
          );
            setRelatedWorks(uniqueWorks);
          console.log('✅ InlineEditProductionPage: Related works loaded, duplicates removed:', works.length, '->', uniqueWorks.length);
          console.log('🔍📚 InlineEditProductionPage: Related works sample:', uniqueWorks.slice(0, 2));
        } catch (error) {
          console.warn('Could not load related works:', error);
        }

        try {
          const institutionsResponse = await apiClient.get(`/productions/${id}/institutions`);
          if (institutionsResponse?.data && Array.isArray(institutionsResponse.data)) {
            setRelatedInstitutions(institutionsResponse.data);
          }
        } catch (error) {
          console.warn('Could not load related institutions:', error);
        }        try {
          const performancesResponse = await apiClient.get(`/integrated/productions/${id}/performances`);
          if (performancesResponse?.data && Array.isArray(performancesResponse.data)) {
            // We don't need to store performances for edit page, just log success
            console.log('Performances loaded successfully');
          }
        } catch (error) {
          console.warn('Could not load performances:', error);
        }        try {
          console.log('🖼️ InlineEditProductionPage: Loading gallery for production:', id);
          const galleryResponse = await apiClient.get(`/images/gallery/production/${id}`);
          console.log('🖼️ InlineEditProductionPage: Raw gallery response:', galleryResponse);
          const g = galleryResponse?.data;
          let images = [];
          if (g?.success && Array.isArray(g.images)) {
            images = g.images;
          } else if (Array.isArray(g)) {
            images = g;
          } else if (Array.isArray(g?.data)) {
            images = g.data;
          }

          console.log('🖼️ InlineEditProductionPage: Parsed', images.length, 'images for production', id, ':', images?.map(img => ({ id: img.id, url: img.url })));
          setGallery(images);
          
          // If production has a selected gallery image, find and set it
          if (prod && prod.selectedGalleryImageId && images.length > 0) {
            const selectedImg = images.find(img => img.id === prod.selectedGalleryImageId);
            if (selectedImg) {
              setSelectedGalleryImage(selectedImg);
              setImageSourceType('gallery');
            }
          }
        } catch (error) {
          console.warn('❌ InlineEditProductionPage: Could not load gallery:', error);
          setGallery([]);
        }

      } catch (err) {
        setMessage({ type: 'error', text: 'Eroare la încărcarea detaliilor spectacolului.' });
      }
      setLoading(false);
    };

    fetchProduction();  }, [id]);  // Update editData when production changes (separate effect to avoid infinite loops)
  useEffect(() => {
    if (production && Object.keys(editData).length === 0) {
      setEditData({ ...production });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [production]); // Intentionally excluding editData to avoid infinite loop  // Debug effect to track editData.image_url changes
  useEffect(() => {
    console.log('🔄 editData.image_url changed to:', editData.image_url);
  }, [editData.image_url]);
  // Debug effect to track editData.image_url changes
  useEffect(() => {
    console.log('🔄 editData.image_url changed:', {
      imageUrl: editData.image_url,
      editDataKeys: Object.keys(editData),
      fullEditData: editData
    });
  }, [editData]); // Include full editData as dependency
  
  // Save changes
  const handleSave = async () => {
    if (!canManageContent() || !production || !production.id) return;
    
    setSaving(true);
    setError(null);
    try {
      await apiClient.put(`/entities/productions/${production.id}`, editData);
      setSuccess('Spectacolul a fost actualizat cu succes.');
      
      // Update production state with edited data
      const updatedProduction = { ...production, ...editData };
      setProduction(updatedProduction);
      setOriginalData({ ...updatedProduction }); // Update original data after save
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('Error updating production:', error);
      setError(error.response?.data?.message || error.message || 'Eroare la salvare.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
    setSaving(false);
  };
  // Cancel changes
  const handleCancel = () => {
    if (production) {
      setEditData({ ...production }); // Reset to original data
    }
    navigate(`/spectacole/${id}`); // Navigate back to detail page
  };

  if (loading) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Editează', to: null },
    ];
    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Spectacol" 
        subtitle="Încărcăm informațiile spectacolului..."
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
            <p className="text-gray-600">Se încarcă datele spectacolului...</p>
          </div>
        </div>
      </StandardPageLayout>
    );
  }

  if (!production && !loading && message?.type === 'error') {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Editează', to: null }
    ];
    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Spectacol" 
        subtitle="Eroare"
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600 mb-4">{message.text}</p>
          <button
            onClick={() => navigate('/spectacole')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Înapoi la spectacole
          </button>
        </div>
      </StandardPageLayout>
    );
  }

  if (!production) {
    return null;
  }
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole', to: '/spectacole' },
    { label: cleanText((editData && editData.title_ro) || (editData && editData.title) || (production && production.title) || 'Spectacol'), to: `/spectacole/${id}` },
    { label: 'Editează', to: null },
  ];
  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={production ? `Editează spectacolul: ${cleanText((editData && editData.title_ro) || (editData && editData.title) || (production && production.title) || 'Necunoscut')}` : 'Editează spectacol'}
      subtitle="Modificați informațiile spectacolului"
      icon="fas fa-theater-masks"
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
          </div>        )}        {/* Success/Error Messages */}
        {success && (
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
                {/* Production Poster Image */}              <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">
                <img 
                  key={`header-image-${editData.image_url || production.image_url || 'no-src'}-v${imageVersion}`}
                  src={editData.image_url || production.image_url || (production.images && production.images[0]?.url) || externalImageService.getFallbackImage('production')} 
                  alt={`Afiș pentru ${editData.title || production.title}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage('production');
                  }}
                />
              </div>
              
              {/* Title and Institution */}
              <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">
                  {cleanText(editData.title_ro || editData.title) || 'Spectacol'}
                </h1>
                {production.institution?.name && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">{production.institution.name}</p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-20 sm:mt-24"></div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            
            {/* Basic Information */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-3 text-sm">                <EditableTextSection
                  title="Tip spectacol"
                  icon="fas fa-theater-masks"
                  content={editData.production_type}
                  type="production"
                  entityId={editData.id}
                  fieldName="production_type"
                  options={productionTypeOptions}
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrat tipul spectacolului."
                  compact={true}
                />                <EditableTextSection
                  title="Gen"
                  icon="fas fa-masks-theater"
                  content={editData.genre}
                  type="production"
                  entityId={editData.id}
                  fieldName="genre"
                  options={genreOptions}
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrat genul spectacolului."
                  compact={true}
                />

                <EditableTextSection
                  title="Limba"
                  icon="fas fa-language"
                  content={editData.language}
                  type="production"
                  entityId={editData.id}
                  fieldName="language"
                  options={languageOptions}
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrată limba spectacolului."
                  compact={true}
                />                <EditableTextSection
                  title="Țara de origine"
                  icon="fas fa-globe"
                  content={editData.country}
                  type="production"
                  entityId={editData.id}
                  fieldName="country"
                  options={countryOptions}
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrată țara de origine."
                  compact={true}
                />                <EditableTextSection
                  title="Durată"
                  icon="fas fa-clock"
                  content={editData.duration}
                  type="production"
                  entityId={editData.id}
                  fieldName="duration"
                  options={durationOptions}
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrată durata spectacolului."
                  compact={true}
                />                <EditableTextSection
                  title="Restricție vârstă"
                  icon="fas fa-user-check"
                  content={editData.age_restriction}
                  type="production"
                  entityId={editData.id}
                  fieldName="age_restriction"
                  options={ageRestrictionOptions}
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu sunt restricții de vârstă înregistrate."
                  compact={true}
                />                <EditablePersonField
                  title="Regizor"
                  icon="fas fa-user-tie"
                  content={editData.director}
                  fieldName="director"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrat regizorul."
                  compact={true}
                />
              </div>
            </StandardCard>
            
            {/* Premiere Details */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                Detalii premieră și reprezentări
              </h3>
              
              <div className="space-y-3 text-sm">                {/* Data premierei */}
                <DateFieldsInput
                  label="Data premierei"
                  name="premiere_date"
                  value={editData.premiere_date || ''}
                  onChange={handleChange}
                  required={false}
                  textSizeOverride="text-sm"
                  labelSizeOverride="text-sm"
                  compact={true}
                />

                {/* Data sfârșitului */}
                <DateFieldsInput
                  label="Data sfârșitului"
                  name="end_date"
                  value={editData.end_date || editData.closing_date || ''}
                  onChange={handleChange}
                  required={false}
                  textSizeOverride="text-sm"
                  labelSizeOverride="text-sm"
                  compact={true}
                />

                {/* Numărul de reprezentații */}
                <EditableTextSection
                  title="Număr reprezentații din sezon"
                  icon="fas fa-hashtag"
                  content={editData.performances_count}
                  type="production"
                  entityId={editData.id}
                  fieldName="performances_count"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este specificat numărul de reprezentații."
                  compact={true}
                />

                <EditableTextSection
                  title="Total reprezentații"
                  icon="fas fa-calculator"
                  content={editData.total_performances}
                  type="production"
                  entityId={editData.id}
                  fieldName="total_performances"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este specificat totalul reprezentațiilor."
                  compact={true}
                />

                <EditableTextSection
                  title="Locul premierei"
                  icon="fas fa-map-marker-alt"
                  content={editData.premiere_venue}
                  type="production"
                  entityId={editData.id}
                  fieldName="premiere_venue"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrat locul premierei."
                  compact={true}
                />

                <EditableTextSection
                  title="Sala premierei"
                  icon="fas fa-building"
                  content={editData.premiere_hall}
                  type="production"
                  entityId={editData.id}
                  fieldName="premiere_hall"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrată sala premierei."
                  compact={true}
                />

                <EditableTextSection
                  title="Orașul"
                  icon="fas fa-city"
                  content={editData.city || editData.venue_city || editData.venueCity}
                  type="production"
                  entityId={editData.id}
                  fieldName="city"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrat orașul."
                  compact={true}
                />
              </div>
            </StandardCard>
            
            {/* External Links */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-link text-indigo-500 mr-2"></i>
                Link-uri externe
              </h3>
              
              <div className="space-y-3 text-sm">                <EditableTextSection
                  title="Site oficial"
                  icon="fas fa-globe"
                  content={editData.website || editData.website_url || editData.official_site}
                  type="production"
                  entityId={editData.id}
                  fieldName="website"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există link către site oficial."
                  compact={true}
                />

                <EditableTextSection
                  title="Facebook"
                  icon="fab fa-facebook"
                  content={editData.facebook || editData.facebook_url}
                  type="production"
                  entityId={editData.id}
                  fieldName="facebook"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există link Facebook."
                  compact={true}
                />

                <EditableTextSection
                  title="Instagram"
                  icon="fab fa-instagram"
                  content={editData.instagram || editData.instagram_url}
                  type="production"
                  entityId={editData.id}
                  fieldName="instagram"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există link Instagram."
                  compact={true}
                />                <EditableTextSection
                  title="YouTube"
                  icon="fab fa-youtube"
                  content={editData.youtube || editData.youtube_url}
                  type="production"
                  entityId={editData.id}
                  fieldName="youtube"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există link YouTube."
                  compact={true}
                />

                <EditableTextSection
                  title="Wikipedia"
                  icon="fas fa-book-open"
                  content={editData.wikipedia_url}
                  type="production"
                  entityId={editData.id}
                  fieldName="wikipedia_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există link Wikipedia."
                  compact={true}
                />                <EditableTextSection
                  title="Trailer"
                  icon="fas fa-play"
                  content={editData.trailer_url}
                  type="production"
                  entityId={editData.id}
                  fieldName="trailer_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există link trailer."
                  compact={true}
                />
              </div>
            </StandardCard>            {/* Social Share Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                Distribuie
              </h3>
              <SocialShareButtons 
                title={cleanText(editData.title || production.title)}
                subtitle={production.institution?.name}
              />
            </StandardCard>
          </div>
          
          {/* Right Column - Detailed Information */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">
            
            {/* Title Variations */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-globe text-indigo-500 mr-2"></i>
                Variații ale titlului
              </h3>
              
              <div className="space-y-3 text-sm">                <EditableTextSection
                  title="Titlu (română)"
                  icon="fas fa-heading"
                  content={editData.title_ro || editData.title}
                  type="production"
                  entityId={editData.id}
                  fieldName="title_ro"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu este înregistrat titlul în română pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                  compact={true}
                />                <EditableTextSection
                  title="Titlu în engleză"
                  icon="fas fa-language"
                  content={editData.title_en}
                  type="production"
                  entityId={editData.id}
                  fieldName="title_en"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există titlu în engleză pentru acest spectacol."
                  compact={true}
                />                <EditableTextSection
                  title="Titlu original"
                  icon="fas fa-globe-americas"
                  content={editData.original_title || editData.name_original}
                  type="production"
                  entityId={editData.id}
                  fieldName="original_title"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există titlu original pentru acest spectacol."
                  compact={true}
                />

                <EditableTextSection
                  title="Denumire românească"
                  icon="fas fa-heading"
                  content={editData.name_ro}
                  type="production"
                  entityId={editData.id}
                  fieldName="name_ro"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Nu există denumire românească pentru acest spectacol."
                  compact={true}
                />
              </div>
            </StandardCard>

            {/* Synopsis Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                Sinopsis
              </h3>              <EditableTextSection
                title=""
                icon=""
                content={editData.synopsis}
                type="production"
                entityId={editData.id}
                fieldName="synopsis"
                onContentUpdate={handleContentUpdate}
                onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Nu există sinopsis pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Description Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                Descriere
              </h3>              <EditableTextSection
                title=""
                icon=""
                content={editData.description}
                type="production"
                entityId={editData.id}
                fieldName="description"
                onContentUpdate={handleContentUpdate}
                onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Nu există descriere pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Program Notes Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                Note de program
              </h3>              <EditableTextSection
                title=""
                icon=""
                content={editData.program_notes}
                type="production"
                entityId={editData.id}
                fieldName="program_notes"
                onContentUpdate={handleContentUpdate}
                onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Nu există note de program pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Historical Context Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-history text-indigo-500 mr-2"></i>
                Context istoric
              </h3>              <EditableTextSection
                title=""
                icon=""
                content={editData.historical_context}
                type="production"
                entityId={editData.id}
                fieldName="historical_context"
                onContentUpdate={handleContentUpdate}
                onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Nu există context istoric pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Critical Analysis Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-search text-indigo-500 mr-2"></i>
                Analiză critică
              </h3>              <EditableTextSection
                title=""
                icon=""
                content={editData.critical_analysis}
                type="production"
                entityId={editData.id}
                fieldName="critical_analysis"
                onContentUpdate={handleContentUpdate}
                onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Nu există analiză critică pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Awards Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                Premii și recunoașteri
              </h3>              <EditableTextSection
                title=""
                icon=""
                content={editData.awards}
                type="production"
                entityId={editData.id}
                fieldName="awards"
                onContentUpdate={handleContentUpdate}
                onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Nu există premii și recunoașteri pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Bibliography Section */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                Resurse bibliografice
              </h3>              <EditableTextSection
                title=""
                icon=""
                content={editData.bibliography}
                type="production"
                entityId={editData.id}
                fieldName="bibliography"
                onContentUpdate={handleContentUpdate}
                onRealTimeUpdate={handleRealTimeUpdate}
                placeholder="Nu există resurse bibliografice pentru acest spectacol. Faceți clic pentru a adăuga conținut."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Administrative Information - only for admins */}
            {canManageContent() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-cog text-indigo-500 mr-2"></i>
                  Informații administrative
                </h3>
                
                <div className="space-y-3 text-sm">                  <EditableTextSection
                    title="Note interne"
                    icon="fas fa-sticky-note"
                    content={editData.internal_notes}
                    type="production"
                    entityId={editData.id}
                    fieldName="internal_notes"
                    onContentUpdate={handleContentUpdate}
                    onRealTimeUpdate={handleRealTimeUpdate}
                    placeholder="Nu există note interne pentru acest spectacol."
                    isRichText={true}
                    compact={false}
                  />                </div>
              </StandardCard>
            )}            {/* Relationship Management - in right column like person/work edit pages */}
            {canManageContent() && (
              <>
                <ProductionRoleMapper
                  productionId={production.id}
                  relatedPersons={relatedPersons}
                  onRolesUpdated={() => {
                    // Refresh related persons data after role update
                    const fetchUpdatedPersons = async () => {
                      try {
                        const personsResponse = await apiClient.get(`/productions/${id}/persons`);
                        const payload = personsResponse?.data;
                        let persons = [];
                        if (payload?.success && Array.isArray(payload.persons)) {
                          persons = payload.persons;
                        } else if (Array.isArray(payload)) {
                          persons = payload;
                        }
                        
                        const uniquePersons = persons.filter((person, index, array) => 
                          array.findIndex(p => p.id === person.id) === index
                        );
                        
                        setRelatedPersons(uniquePersons);
                        console.log('✅ Role mapper: Related persons refreshed after role update');
                      } catch (error) {
                        console.warn('Could not refresh persons after role update:', error);
                      }
                    };
                    fetchUpdatedPersons();
                  }}
                />

                <ProductionWorksManager
                  productionId={production.id}
                  relatedWorks={relatedWorks}
                  onWorksUpdated={(updatedWorks) => {
                    setRelatedWorks(updatedWorks);
                    console.log('✅ Works updated in InlineEditProductionPage:', updatedWorks.length);
                  }}
                />
              </>
            )}
          </div>
        </div>        {/* Related Persons Section */}
        {relatedPersons && relatedPersons.length > 0 && (
          <StandardCard>            
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-user text-indigo-500 mr-2"></i>
                Persoane asociate
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedPersons.map((person, index) => (
                <div
                  key={`person-${person.id}-${index}`}
                  className="flex items-center p-3 bg-gray-50 rounded-lg"
                >
                  <i className="fas fa-user text-indigo-500 w-5 mr-3"></i>                  
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate">
                      {cleanText(`${person.first_name || ''} ${person.last_name || ''}`.trim())}
                    </p>                    {/* Display role with filtering */}
                    {(() => {
                      // Filter out invalid values like 'M', 'None', etc.
                      const invalidValues = ['M', 'None', 'null', '', null, undefined];
                      let role = person.role || person.cast_role || person.profession;
                      
                      // If role is invalid, use profession or default
                      if (!role || invalidValues.includes(role)) {
                        role = person.profession || person.qualifier || null;
                      }
                      
                      return role && (
                        <p className="text-xs text-gray-500 truncate">
                          {cleanText(role)}
                        </p>
                      );
                    })()}
                    {/* Show production-specific role if available and different from general profession */}
                    {person.role && person.role !== person.profession && (
                      <p className="text-xs text-blue-600 truncate font-medium">
                        Rol în spectacol: {cleanText(person.role)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </StandardCard>
        )}        {/* Multi-part Production Composition */}
        {production.title && production.title.includes(';') && (
          <StandardCard>
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
              <i className="fas fa-list text-indigo-500 mr-2"></i>
              Compoziția spectacolului
            </h3>
            
            <div className="space-y-6">
              {production.title.split(';').map((piece, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center mb-2">
                    <span className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-medium mr-3">
                      {index + 1}
                    </span>
                    <h4 className="font-medium text-gray-900">{cleanText(piece.trim())}</h4>
                  </div>
                </div>
              ))}
              
              <div className="bg-indigo-50 rounded-lg p-4">
                <h4 className="font-semibold text-indigo-800 mb-2 flex items-center">
                  <i className="fas fa-theater-masks text-indigo-600 mr-2"></i>
                  Spectacol teatral compus
                </h4>
                <div className="text-sm text-indigo-700 mb-2">
                  Acest spectacol este compus din {production.title.split(';').length} piese de teatru prezentate împreună.
                </div>
              </div>
            </div>
          </StandardCard>
        )}

        {/* Related Works Section - Read Only Display for non-editors */}
        {!canManageContent() && relatedWorks && relatedWorks.length > 0 && (
          <StandardCard>            
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-book text-indigo-500 mr-2"></i>
                Lucrari asociate ({relatedWorks.length})
              </h3>
            </div>            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedWorks.map((work, index) => (
                <div
                  key={`work-${work.id}-${index}`}
                  className="flex items-center p-3 bg-gray-50 rounded-lg"
                >                  
                  <i className="fas fa-book text-indigo-500 w-5 mr-3"></i>                  
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate">
                      {cleanText(work.name_ro || work.title || work.name || work.name_original || '-')}
                    </p>
                    {work.author && (
                      <p className="text-xs text-gray-500 truncate">
                        {cleanText(work.author)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </StandardCard>
        )}

        {/* Related Institutions Section */}
        {relatedInstitutions && relatedInstitutions.length > 0 && (
          <StandardCard>            
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-building text-indigo-500 mr-2"></i>
                Instituții asociate ({relatedInstitutions.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedInstitutions.map((institution, index) => (                
                <div
                  key={`institution-${institution.id}-${index}`}
                  className="flex items-center p-3 bg-gray-50 rounded-lg"
                >
                  <i className="fas fa-building text-indigo-500 w-5 mr-3"></i>                  
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate">
                      {cleanText(institution.name)}
                    </p>
                    {institution.city && (
                      <p className="text-xs text-gray-500 truncate">
                        {cleanText(institution.city)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>          
          </StandardCard>          )}        {/* Unified Gallery - Form mode for edit pages */}
        <UnifiedGallery
          entityType="production"
          entityId={production.id}
          gallery={gallery}
          currentMainImage={currentMainImage}
          onGalleryUpdate={handleGalleryUpdate}
          onMainImageChange={handleMainImageChange}
          showExtended={false}
          showManagement="always"
          formMode={true}
          imageSourceType={imageSourceType}
          setImageSourceType={setImageSourceType}
          selectedGalleryImage={selectedGalleryImage}
          handleSelectFromGallery={handleSelectFromGallery}
          handleSwitchToUrl={handleSwitchToUrl}
          previewImage={previewImage}
          formData={editData}
          handleChange={handleChange}
          errors={{}}
        />
      </div>

      {/* Image Viewer Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="relative max-w-5xl max-h-full">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center hover:bg-opacity-75 transition-colors z-10"
            >
              <i className="fas fa-times"></i>
            </button>
            
            <img
              src={selectedImage.url}
              alt={selectedImage.title || 'Gallery image'}
              className="max-w-full max-h-full object-contain rounded-lg"
            />
            
            {(selectedImage.title || selectedImage.description) && (
              <div className="absolute bottom-4 left-4 right-4 bg-black bg-opacity-75 text-white p-4 rounded-lg">
                {selectedImage.title && (
                  <h4 className="font-medium text-lg mb-1">{selectedImage.title}</h4>
                )}
                {selectedImage.description && (
                  <p className="text-sm opacity-90">{selectedImage.description}</p>
                )}
              </div>
            )}
          </div>
        </div>      )}

      {/* EditableFooter with auto-save message */}
      <EditableFooter
        onSave={handleSave}
        onCancel={handleCancel}
        saving={saving}
        hasChanges={hasChanges}
        saveButtonText="Salvează modificările"
        cancelButtonText="Anulează"
        autoSaveMessage="Modificările sunt salvate automat când faceți clic pe 'Salvează'."
      />
    </StandardPageLayout>  );
};

export default InlineEditProductionPage;
