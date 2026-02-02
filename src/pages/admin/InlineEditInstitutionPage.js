import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import { StandardAlert } from '../../components/common';
import EditableTextSection from '../../components/common/EditableTextSection';
import DateFieldsInput from '../../components/form/DateFieldsInput';
import EditableFooter from '../../components/common/EditableFooter';
import UnifiedGallery from '../../components/galleries/UnifiedGallery';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';
import externalImageService from '../../services/externalImageService';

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

const InlineEditInstitutionPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  // State management
  const [editData, setEditData] = useState(null);
  const [originalData, setOriginalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);  const [error, setError] = useState(null);  const [success, setSuccess] = useState('');
  const [imageVersion, setImageVersion] = useState(0); // For forcing header image refresh
  const [gallery, setGallery] = useState([]); // Gallery images
  const [videos, setVideos] = useState([]); // Video gallery
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null); // Selected image for profile
  const [imageSourceType, setImageSourceType] = useState('url'); // 'url' or 'gallery'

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

  // Load institution data
  useEffect(() => {
    const fetchInstitution = async () => {
      try {
        setLoading(true);
        
        // Try primary endpoint first
        let institutionData = null;
        try {
          const response = await apiClient.get(`/institutions/${id}`);
          institutionData = response?.data?.data || response?.data;
        } catch (singleErr) {
          console.warn('Primary endpoint failed, trying fallback...');
          // Fallback to list endpoint
          const response = await apiClient.get('/institutions');
          const institutions = response?.data?.data || response?.data;
          if (institutions && Array.isArray(institutions)) {
            institutionData = institutions.find((i) => String(i.id) === String(id));
          }
        }
        
        if (!institutionData) {
          setError('Instituția nu a fost găsită.');
          return;
        }        // Store both current and original data
        setEditData(institutionData);
        setOriginalData(institutionData);

        // Load gallery images
        loadGalleryImages(institutionData.id);
        loadVideos(institutionData.id);
      } catch (err) {
        console.error('Error fetching institution:', err);
        setError('Eroare la încărcarea datelor instituției.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchInstitution();
    }  }, [id]);

  // Load gallery images
  const loadGalleryImages = async (institutionId) => {
    try {
      if (!institutionId) return;
      
      console.log('📸 Loading gallery images for institution:', institutionId);
      const response = await apiClient.get(`/images/gallery/institution/${institutionId}`);
      
      if (response.data?.success && Array.isArray(response.data.images)) {
        console.log('✅ Loaded gallery images:', response.data.images.length);
        setGallery(response.data.images);
      } else if (Array.isArray(response.data)) {
        console.log('✅ Loaded gallery images (direct array):', response.data.length);
        setGallery(response.data);
      } else {
        console.log('⚠️ No gallery images found');
        setGallery([]);
      }
      
    } catch (error) {
      console.error('❌ Error loading gallery images:', error);
      setGallery([]); // Set empty array on error to avoid undefined issues
    }
  };

  // Load videos for institution gallery
  const loadVideos = async (institutionId) => {
    try {
      if (!institutionId) return;
      console.log('🎬 InlineEditInstitutionPage: Loading videos for institution:', institutionId);
      const response = await apiClient.get(`/videos/institution/${institutionId}`);
      
      if (response.data?.success && Array.isArray(response.data.videos)) {
        // Mark videos with type for UnifiedGallery to recognize
        const videosWithType = response.data.videos.map(video => ({
          ...video,
          type: 'video'
        }));
        setVideos(videosWithType);
        console.log('✅ InlineEditInstitutionPage: Videos loaded:', videosWithType.length);
      } else {
        setVideos([]);
      }
    } catch (error) {
      console.warn('❌ InlineEditInstitutionPage: Could not load videos:', error);
      setVideos([]);
    }
  };

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setEditData(prev => ({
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

  // Handle change for DateFieldsInput components (expects e.target.name and e.target.value)
  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
  };
  // Handle gallery image selection as profile image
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

  // Clear gallery selection and switch to URL input
  const handleSwitchToUrl = () => {
    console.log('🔄 Switching to URL input mode');
    setSelectedGalleryImage(null);
    setEditData(prev => ({
      ...prev,
      profileImageFromGallery: false,
      selectedGalleryImageId: null
    }));
  };
  // Save changes
  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
        // Log the data being sent for debugging
      console.log('💾 Saving institution data:', editData);
      console.log('💾 Data keys:', Object.keys(editData));
      console.log('💾 Sample values:', {
        name: editData.name,
        type: editData.type,
        founded_year: editData.founded_year,
        phone: editData.phone,
        telephone: editData.telephone
      });      // Transform data to match backend expectations
      const transformedData = {
        ...editData,
        // Map phone to telephone if telephone doesn't exist
        telephone: editData.telephone || editData.phone,
        // Ensure type_id is mapped correctly
        type_id: editData.type_id || editData.type,
        // Map founded_year to founded (backend expects founded for founded_year column)
        founded: editData.founded || editData.founded_year,
        // Map closed_year to dissolved (backend expects dissolved for closed_year column)
        dissolved: editData.dissolved || editData.closed_year,
        // Keep social media fields as-is since backend now expects facebook, instagram, etc.
        facebook: editData.facebook || editData.facebook_url || '',
        instagram: editData.instagram || editData.instagram_url || '',
        youtube: editData.youtube || editData.youtube_url || '',
        twitter: editData.twitter || editData.twitter_url || ''
      };
      
      console.log('💾 Transformed data for backend:', transformedData);
      
      // Use entities endpoint for more complete field mapping
      await apiClient.put(`/entities/institutions/${id}`, transformedData);
      
      setSuccess('Instituția a fost actualizată cu succes!');
      setOriginalData(editData);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      console.error('❌ Error saving institution:', err);
      console.error('❌ Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        statusText: err.response?.statusText
      });
      setError(`Eroare la salvarea modificărilor: ${err.response?.data?.error || err.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Cancel changes
  const handleCancel = () => {
    setEditData(originalData);
    setError(null);
    navigate('/institutii');  };
  // Better change detection - compare specific fields that matter
  const hasChanges = useMemo(() => {    if (!editData || !originalData) return false;
    
    // Fields to compare for changes
    const fieldsToCheck = [
      'name', 'type', 'founded_year', 'closed_year', 'description', 'history', 
      'address', 'city', 'county', 'website', 'telephone', 'email', 'facebook', 
      'instagram', 'twitter', 'youtube', 'image_url', 'narrative', 'director',
      'capacity', 'activities', 'achievements', 'awards', 'notable_productions',
      'is_public', 'latitude', 'longitude'
    ];
    
    for (const field of fieldsToCheck) {
      const editValue = editData[field];
      const originalValue = originalData[field];
        // Handle null/undefined values
      if ((editValue || '') !== (originalValue || '')) {
        console.log(`🔄 Institution change detected in field "${field}": "${originalValue}" -> "${editValue}"`);
        return true;
      }
    }
    console.log('📝 No changes detected in institution edit data');
    return false;
  }, [editData, originalData]);

  if (loading) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editare Instituție" 
        subtitle="Se încarcă..."
        icon="fas fa-building"
      >
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-gray-500">Se încarcă datele instituției...</p>
          </div>
        </div>
      </StandardPageLayout>
    );
  }

  if (error && !editData) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare" 
        subtitle="Nu s-au putut încărca datele"
        icon="fas fa-exclamation-triangle"
      >
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
            </div>
            <p className="text-gray-600">{error}</p>
          </div>
        </div>
      </StandardPageLayout>
    );
  }

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Instituții', to: '/institutii' },
    { label: editData?.name || 'Editare', to: null },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Editare Instituție"
      subtitle={`Editezi: ${cleanText(editData?.name || 'Instituție')}`}
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      {/* Messages */}
      {success && <StandardAlert type="success" message={success} />}
      {error && <StandardAlert type="error" message={error} />}
      
      {/* Edit Mode Indicator */}
      <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center">
        <i className="fas fa-edit text-blue-600 mr-2"></i>
        <span className="text-blue-800 text-sm font-medium">Mod editare activat - toate câmpurile sunt editabile</span>
      </div>      <div className="space-y-6 pb-24"> {/* Added bottom padding for fixed save bar */}
        {/* Profile Header Card - matching detail page style */}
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
                {/* Institution Image - Smaller like detail page */}
              <div className="absolute -bottom-12 sm:-bottom-14 left-4 sm:left-6 w-28 sm:w-32 h-36 sm:h-44 rounded-lg overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center">
                <img 
                  key={`header-image-${currentMainImage?.url || 'no-src'}-v${imageVersion}`}
                  src={currentMainImage?.url || externalImageService.getFallbackImage('institution')} 
                  alt={editData?.name}
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-200"
                  onError={(e) => { 
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage('institution');
                  }}
                />
              </div>
              
              {/* Name and Type - Adjusted position like detail page */}
              <div className="absolute bottom-2 left-36 sm:left-44 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">{editData?.name || 'Instituție'}</h1>
                {editData?.type && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm break-words mt-1">{editData.type}</p>
                )}
              </div>
            </div>
          </div>
          
          {/* Quick Info Strip - Inline horizontal like detail page */}
          <div className="mt-14 sm:mt-16 px-4 sm:px-6 pb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
            {editData?.city && (
              <span className="flex items-center gap-1">
                <i className="fas fa-map-marker-alt text-indigo-500 text-xs"></i>
                <span>{cleanText(editData.city)}</span>
              </span>
            )}
            {editData?.type && (
              <span className="flex items-center gap-1">
                <i className="fas fa-building text-indigo-500 text-xs"></i>
                <span>{cleanText(editData.type)}</span>
              </span>
            )}
          </div>
        </div>

        {/* 🔥 MODERNIZED Single Column Layout - Full width content like detail page */}
        <div className="space-y-4">
            {/* Basic Information */}
            <DetailCard title="Informații de bază" icon="fas fa-info-circle">
              <div className="space-y-4">                <EditableTextSection
                  title="Nume instituție (română)"
                  content={editData?.name || ''}
                  type="institution"
                  entityId={id}
                  fieldName="name"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți numele instituției în română"
                  compact={true}
                />
                  <EditableTextSection
                  title="Nume instituție (engleză)"
                  content={editData?.name_en || editData?.nameEn || editData?.english_name || editData?.englishName || ''}
                  type="institution"
                  entityId={id}
                  fieldName="name_en"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți numele instituției în engleză"
                  compact={true}
                />
                  <EditableTextSection
                  title="Nume scurt"
                  content={editData?.short_name || editData?.shortName || editData?.abbreviation || ''}
                  type="institution"
                  entityId={id}
                  fieldName="short_name"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți numele scurt"                  compact={true}
                />
                
                <EditableTextSection
                  title="Tip"
                  content={editData?.type || ''}
                  type="institution"
                  entityId={id}
                  fieldName="type"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți tipul instituției"
                  compact={true}
                />
                  <EditableTextSection
                  title="Cod"
                  content={editData?.code || ''}
                  type="institution"
                  entityId={id}
                  fieldName="code"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți codul instituției"
                  compact={true}                />                  <div>
                    <div className="text-gray-500 font-medium mb-1">Anul înființării:</div>
                    <DateFieldsInput
                      label=""
                      name="founded_year"
                      value={editData?.founded_year || editData?.foundedYear || editData?.yearFounded || ''}
                      onChange={handleDateChange}
                      compact={true}
                    />
                  </div>
                  <div>
                    <div className="text-gray-500 font-medium mb-1">Anul închiderii:</div>
                    <DateFieldsInput
                      label=""
                      name="closed_year"
                      value={editData?.dissolved_year || editData?.closed_year || ''}
                      onChange={handleDateChange}
                      compact={true}
                    />
                  </div>
                  <EditableTextSection
                  title="Statut juridic"
                  content={editData?.legal_status || editData?.legalStatus || ''}
                  type="institution"
                  entityId={id}
                  fieldName="legal_status"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți statutul juridic"
                  compact={true}
                />
                
                <EditableTextSection
                  title="Subordonare"
                  content={editData?.subordination || ''}
                  type="institution"
                  entityId={id}
                  fieldName="subordination"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți informații despre subordonare"
                  compact={true}
                />
                
                <EditableTextSection
                  title="Capacitate"
                  content={editData?.capacity || editData?.theatre_capacity || ''}
                  type="institution"
                  entityId={id}
                  fieldName="capacity"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți capacitatea"
                  compact={true}
                />
                
                <EditableTextSection
                  title="Buget"
                  content={editData?.budget || editData?.annual_budget || ''}
                  type="institution"
                  entityId={id}
                  fieldName="budget"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți informații despre buget"
                  compact={true}
                />              </div>
            </DetailCard>

            {/* Location Information */}
            <DetailCard title="Locație" icon="fas fa-map-marker-alt">
              <div className="space-y-4">
                <EditableTextSection
                  title="Adresă"
                  content={editData?.address || ''}
                  type="institution"
                  entityId={id}
                  fieldName="address"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți adresa"
                  compact={true}
                />

                <EditableTextSection
                  title="Oraș"
                  content={editData?.city || ''}
                  type="institution"
                  entityId={id}
                  fieldName="city"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți orașul"
                  compact={true}
                />

                <EditableTextSection
                  title="Județ"
                  content={editData?.county || ''}
                  type="institution"
                  entityId={id}
                  fieldName="county"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți județul"
                  compact={true}
                />

                <EditableTextSection
                  title="Țară"
                  content={editData?.country || ''}
                  type="institution"
                  entityId={id}
                  fieldName="country"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți țara"
                  compact={true}
                />

                <EditableTextSection
                  title="Cod poștal"
                  content={editData?.postal_code || editData?.postalCode || editData?.zip || ''}
                  type="institution"
                  entityId={id}
                  fieldName="postal_code"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți codul poștal"
                  compact={true}
                />                <EditableTextSection
                  title="Latitude"
                  content={editData?.latitude || ''}
                  type="institution"
                  entityId={id}
                  fieldName="latitude"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți latitudinea"
                  compact={true}
                />

                <EditableTextSection
                  title="Longitude"
                  content={editData?.longitude || ''}
                  type="institution"
                  entityId={id}
                  fieldName="longitude"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți longitudinea"
                  compact={true}
                />              </div>
            </DetailCard>

            {/* Contact Information */}
            <DetailCard title="Informații de contact" icon="fas fa-address-card">
              <div className="space-y-4">
                <EditableTextSection
                  title="Telefon"
                  content={editData?.telephone || editData?.phone || ''}
                  type="institution"
                  entityId={id}
                  fieldName="phone"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți numărul de telefon"
                  compact={true}
                />

                <EditableTextSection
                  title="Fax"
                  content={editData?.fax || ''}
                  type="institution"
                  entityId={id}
                  fieldName="fax"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți numărul de fax"
                  compact={true}
                />                <EditableTextSection
                  title="Email"
                  content={editData?.email || ''}
                  type="institution"
                  entityId={id}
                  fieldName="email"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți adresa de email"
                  compact={true}
                />

                <EditableTextSection
                  title="Website"
                  content={editData?.website || editData?.website_url || ''}
                  type="institution"
                  entityId={id}
                  fieldName="website"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți adresa website-ului"
                  compact={true}
                />              </div>
            </DetailCard>

            {/* Social Media & External Links */}
            <DetailCard title="Social media și linkuri externe" icon="fas fa-link">
              <div className="space-y-4">
                <EditableTextSection
                  title="Facebook"
                  content={editData?.facebook || editData?.facebook_url || ''}
                  type="institution"
                  entityId={id}
                  fieldName="facebook"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți linkul Facebook"
                  compact={true}
                />

                <EditableTextSection
                  title="Instagram"
                  content={editData?.instagram || editData?.instagram_url || ''}
                  type="institution"
                  entityId={id}
                  fieldName="instagram"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți linkul Instagram"
                  compact={true}
                />                <EditableTextSection
                  title="X (Twitter)"
                  content={editData?.twitter || editData?.twitter_url || ''}
                  type="institution"
                  entityId={id}
                  fieldName="twitter"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți linkul Twitter"
                  compact={true}
                />

                <EditableTextSection
                  title="YouTube"
                  content={editData?.youtube || editData?.youtube_url || ''}
                  type="institution"
                  entityId={id}
                  fieldName="youtube"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți linkul YouTube"
                  compact={true}
                />

                <EditableTextSection
                  title="LinkedIn"
                  content={editData?.linkedin_url || ''}
                  type="institution"
                  entityId={id}
                  fieldName="linkedin_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți linkul LinkedIn"
                  compact={true}
                />

                <EditableTextSection
                  title="Wikipedia"
                  content={editData?.wikipedia_url || ''}
                  type="institution"
                  entityId={id}
                  fieldName="wikipedia_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Introduceți linkul Wikipedia"
                  compact={true}
                />

                <EditableTextSection
                  title="Bibliotecă digitală"
                  content={editData?.digital_library_url || ''}
                  type="institution"
                  entityId={id}                  fieldName="digital_library_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți linkul bibliotecii digitale"
                  compact={true}
                />              </div>
            </DetailCard>

            {/* Content and Description */}
            <DetailCard title="Descriere și informații detaliate" icon="fas fa-file-alt">
              <div className="space-y-6">
                <EditableTextSection
                  title="Descriere"
                  content={editData?.description || editData?.narrative || ''}
                  type="institution"
                  entityId={id}
                  fieldName="description"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți descrierea instituției"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Descriere în engleză"
                  content={editData?.description_en || editData?.narrative_en || ''}
                  type="institution"
                  entityId={id}
                  fieldName="description_en"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți descrierea în engleză"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Misiune"
                  content={editData?.mission || ''}
                  type="institution"
                  entityId={id}
                  fieldName="mission"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți misiunea instituției"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Viziune"
                  content={editData?.vision || ''}
                  type="institution"
                  entityId={id}
                  fieldName="vision"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți viziunea instituției"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Istoric"
                  content={editData?.history || editData?.historical_background || editData?.background || ''}
                  type="institution"
                  entityId={id}
                  fieldName="history"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți istoricul instituției"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Activități principale"
                  content={editData?.activities || editData?.main_activities || editData?.cultural_activities || ''}
                  type="institution"
                  entityId={id}
                  fieldName="activities"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți activitățile principale"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Realizări și succese"
                  content={editData?.achievements || editData?.recognitions || ''}
                  type="institution"
                  entityId={id}
                  fieldName="achievements"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți realizările și succesele"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Premii și distincții"
                  content={editData?.awards || ''}
                  type="institution"
                  entityId={id}
                  fieldName="awards"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți premiile și distinctiile"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Producții notabile"
                  content={editData?.notable_productions || editData?.famous_productions || editData?.key_productions || ''}
                  type="institution"
                  entityId={id}
                  fieldName="notable_productions"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți producțiile notabile"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Parteneriate"
                  content={editData?.partnerships || ''}
                  type="institution"
                  entityId={id}
                  fieldName="partnerships"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți parteneriatul"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Programe educaționale"
                  content={editData?.educational_programs || ''}
                  type="institution"
                  entityId={id}
                  fieldName="educational_programs"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți programele educaționale"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Finanțare"
                  content={editData?.funding || ''}
                  type="institution"
                  entityId={id}
                  fieldName="funding"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți informații despre finanțare"
                  isRichText={true}
                />              </div>
            </DetailCard>

            {/* Management and Personnel */}
            <DetailCard title="Management și personal" icon="fas fa-user-tie">
              <div className="space-y-4">
                <EditableTextSection
                  title="Director general"
                  content={editData?.director || editData?.artistic_director || editData?.general_director || ''}
                  type="institution"
                  entityId={id}
                  fieldName="director"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți directorul general"
                  compact={true}
                />

                <EditableTextSection
                  title="Director artistic"
                  content={editData?.artistic_director || ''}
                  type="institution"
                  entityId={id}
                  fieldName="artistic_director"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți directorul artistic"
                  compact={true}
                />

                <EditableTextSection
                  title="Manager general"
                  content={editData?.general_manager || ''}
                  type="institution"
                  entityId={id}
                  fieldName="general_manager"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți managerul general"
                  compact={true}
                />

                <EditableTextSection
                  title="Foști directori"
                  content={editData?.former_directors || ''}
                  type="institution"
                  entityId={id}
                  fieldName="former_directors"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți foștii directori"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Personal cheie"
                  content={editData?.key_personnel || editData?.keyPersonnel || ''}
                  type="institution"
                  entityId={id}
                  fieldName="key_personnel"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți personalul cheie"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Management"
                  content={editData?.management || ''}
                  type="institution"
                  entityId={id}
                  fieldName="management"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți informații despre management"
                  isRichText={true}
                />              </div>
            </DetailCard>

            {/* Structure and Facilities */}
            <DetailCard title="Structură și facilități" icon="fas fa-building">
              <div className="space-y-4">
                <EditableTextSection
                  title="Săli/Scene"
                  content={editData?.stages || ''}
                  type="institution"
                  entityId={id}
                  fieldName="stages"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți informații despre săli/scene"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Facilități"
                  content={editData?.facilities || ''}
                  type="institution"
                  entityId={id}
                  fieldName="facilities"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți facilitățile disponibile"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Stil arhitectural"
                  content={editData?.architectural_style || ''}
                  type="institution"
                  entityId={id}
                  fieldName="architectural_style"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți stilul arhitectural"
                  compact={true}
                />

                <EditableTextSection
                  title="Arhitect"
                  content={editData?.architect || ''}
                  type="institution"
                  entityId={id}
                  fieldName="architect"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți arhitectul"
                  compact={true}
                />

                <EditableTextSection
                  title="Istoric renovări"
                  content={editData?.renovation_history || editData?.renovations || ''}
                  type="institution"
                  entityId={id}
                  fieldName="renovation_history"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți istoricul renovărilor"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Specificații tehnice"
                  content={editData?.technical_specifications || ''}
                  type="institution"
                  entityId={id}
                  fieldName="technical_specifications"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți specificațiile tehnice"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Facilități de accesibilitate"
                  content={editData?.accessibility_features || ''}
                  type="institution"
                  entityId={id}
                  fieldName="accessibility_features"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți facilitățile de accesibilitate"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Detalii locație"
                  content={editData?.location_details || ''}
                  type="institution"
                  entityId={id}
                  fieldName="location_details"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți detalii despre locație"
                  isRichText={true}
                />              </div>
            </DetailCard>

            {/* Operations */}
            <DetailCard title="Operațiuni și program" icon="fas fa-cogs">
              <div className="space-y-4">
                <EditableTextSection
                  title="Program casă de bilete"
                  content={editData?.ticket_office_hours || ''}
                  type="institution"
                  entityId={id}
                  fieldName="ticket_office_hours"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți programul casei de bilete"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Program sezon"
                  content={editData?.season_schedule || ''}
                  type="institution"
                  entityId={id}
                  fieldName="season_schedule"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți programul de sezon"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Bibliografie"
                  content={editData?.bibliography || ''}
                  type="institution"
                  entityId={id}
                  fieldName="bibliography"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți bibliografia"
                  isRichText={true}
                />

                <EditableTextSection
                  title="Note"
                  content={editData?.notes || ''}
                  type="institution"
                  entityId={id}
                  fieldName="notes"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Introduceți note suplimentare"
                  isRichText={true}                />              </div>
            </DetailCard>            {/* Gallery Management */}            <UnifiedGallery
              entityType="institution"
              entityId={editData.id}
              gallery={combinedGallery}
              currentMainImage={currentMainImage}              onGalleryUpdate={(newGallery) => {
                // Update gallery state - don't reload from backend to avoid overwriting changes
                console.log('🔄 Gallery updated, new count:', newGallery.length);
                setGallery(newGallery);
              }}              onMainImageChange={(imageData) => {
                // Update the institution's main image
                setEditData(prev => ({
                  ...prev,
                  image: imageData.image_url,
                  image_url: imageData.image_url,
                  imageUrl: imageData.image_url,
                  selectedGalleryImageId: imageData.selectedGalleryImageId
                }));
                // Force header image refresh
                setImageVersion(prev => prev + 1);
              }}              showExtended={true}
              showManagement="always"
              formMode={true}
              selectedGalleryImage={selectedGalleryImage}
              handleSelectFromGallery={handleSelectFromGallery}
              handleSwitchToUrl={handleSwitchToUrl}              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
            />
        </div>
      </div>

      {/* EditableFooter with auto-save message */}
      <EditableFooter
        onSave={handleSave}
        onCancel={handleCancel}
        saving={saving}
        hasChanges={hasChanges}
        saveButtonText="Salvează modificările"
        cancelButtonText="Anulează"
      />
    </StandardPageLayout>
  );
};

export default InlineEditInstitutionPage;
