import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import { StandardAlert } from '../../components/common';
import EditableTextSection from '../../components/common/EditableTextSection';
// DateFieldsInput removed - using simple number inputs for year-only fields
import EditableFooter from '../../components/common/EditableFooter';
import UnifiedGallery from '../../components/galleries/UnifiedGallery';
import WorkPersonsManager from '../../components/works/WorkPersonsManager';
import WorkProductionsManager from '../../components/works/WorkProductionsManager';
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

const InlineEditWorkPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();// State management
  const [editData, setEditData] = useState(null);
  const [originalData, setOriginalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);  const [success, setSuccess] = useState('');
  const [imageVersion, setImageVersion] = useState(0); // For forcing header image refresh
  
  // Gallery management states
  const [gallery, setGallery] = useState([]);
  const [videos, setVideos] = useState([]); // Video gallery
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [imageSourceType, setImageSourceType] = useState('url');

  // Relationship management states
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);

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

  // Load work data
  useEffect(() => {
    const fetchWork = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get(`/works/${id}`);
        const workData = response?.data?.data || response?.data;        if (!workData) {
          setError('Lucrarea nu a fost găsită.');
          return;
        }
        
        // Store both current and original data// Map backend camelCase fields to frontend snake_case fields
        // Fix image URLs to use correct backend URL
        const fixImageUrl = (url) => {
          if (!url) return url;
          if (url.startsWith('/api/')) {
            return `http://localhost:3002${url}`;
          }
          return url;
        };

        const mappedWorkData = {
          ...workData,
          image_url: fixImageUrl(workData.imageUrl || workData.image_url),
          image: fixImageUrl(workData.imageUrl || workData.image_url || workData.image),
          wikipedia_url: workData.wikipediaUrl || workData.wikipedia_url,
          website_url: workData.websiteUrl || workData.website_url,
          year_written: workData.yearWritten || workData.year_written,
          publication_year: workData.publicationYear || workData.publication_year,
          publication_place: workData.publicationPlace || workData.publication_place,
          name_original: workData.originalTitle || workData.name_original,
          name_ro: workData.title || workData.name_ro
        };
        
        console.log('🔍 DEBUG - Original workData from backend:', workData);
        console.log('🔍 DEBUG - Mapped workData for frontend:', mappedWorkData);
        console.log('🔍 DEBUG - Image URL mapping:', {
          'workData.imageUrl': workData.imageUrl,
          'workData.image_url': workData.image_url,
          'mappedWorkData.image_url': mappedWorkData.image_url
        });
        
        setEditData(mappedWorkData);
        setOriginalData(mappedWorkData);        
        // Load gallery images and videos
        loadGalleryImages(workData.id);
        loadVideos(workData.id);
        
        // Load related entities
        loadRelatedPersons(workData.id);
        loadRelatedProductions(workData.id);
      } catch (err) {
        console.error('Error fetching work:', err);
        setError('Eroare la încărcarea datelor lucrării.');
      } finally {
        setLoading(false);
      }
    };    if (id) {
      fetchWork();
    }
  }, [id]);

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setEditData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };  // Handle real-time updates during editing (for change detection)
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
      image_url: image.url,
      image: image.url,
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
    }));  };

  // Relationship update handlers
  const handlePersonsUpdated = (updatedPersons) => {
    console.log('🔄👥 handlePersonsUpdated called with:', updatedPersons);
    console.log('🔄👥 Previous relatedPersons state:', relatedPersons);
    setRelatedPersons(updatedPersons);
    console.log('✅👥 relatedPersons state updated');
  };

  const handleProductionsUpdated = (updatedProductions) => {
    console.log('🔄🎭 handleProductionsUpdated called with:', updatedProductions);
    console.log('🔄🎭 Previous relatedProductions state:', relatedProductions);
    setRelatedProductions(updatedProductions);
    console.log('✅🎭 relatedProductions state updated');
  };
  // Load related persons
  const loadRelatedPersons = async (workId) => {
    try {
      if (!workId) {
        console.log('⚠️👥 loadRelatedPersons: No workId provided');
        return;
      }
      console.log('👥 Loading related persons for work:', workId);
      console.log('📍👥 API endpoint:', `/works/${workId}/persons`);
      
      const response = await apiClient.get(`/works/${workId}/persons`);
      console.log('📡👥 Raw API response:', response);
        if (response.data && Array.isArray(response.data)) {
        console.log('✅👥 Loaded related persons successfully (direct array):', response.data.length);
        console.log('📋👥 Related persons data:', response.data);
        console.log('🎯👥 Setting relatedPersons state with:', response.data);
        setRelatedPersons(response.data);
        console.log('✅👥 State updated successfully');
      } else if (response.data && response.data.success && Array.isArray(response.data.persons)) {
        console.log('✅👥 Loaded related persons successfully (from persons field):', response.data.persons.length);
        console.log('📋👥 Related persons data:', response.data.persons);
        console.log('🎯👥 Setting relatedPersons state with:', response.data.persons);
        setRelatedPersons(response.data.persons);
        console.log('✅👥 State updated successfully');
      } else {
        console.log('⚠️👥 No related persons found or invalid response format');
        console.log('📊👥 Response structure:', { hasData: !!response.data, isArray: Array.isArray(response.data), data: response.data, persons: response.data?.persons });
        setRelatedPersons([]);
      }
    } catch (error) {
      console.error('❌👥 Error loading related persons:', error);
      console.error('🔍👥 Error details:', error.response?.data || error.message);
      setRelatedPersons([]);
    }
  };
  // Load related productions
  const loadRelatedProductions = async (workId) => {
    try {
      if (!workId) {
        console.log('⚠️🎭 loadRelatedProductions: No workId provided');
        return;
      }
      console.log('🎭 Loading related productions for work:', workId);
      console.log('📍🎭 API endpoint:', `/works/${workId}/productions`);
      
      const response = await apiClient.get(`/works/${workId}/productions`);
      console.log('📡🎭 Raw API response:', response);
      
      if (response.data && Array.isArray(response.data)) {
        console.log('✅🎭 Loaded related productions successfully:', response.data.length);
        console.log('📋🎭 Related productions data:', response.data);
        console.log('🎯🎭 Setting relatedProductions state with:', response.data);
        setRelatedProductions(response.data);
        console.log('✅🎭 State updated successfully');
      } else if (response.data && response.data.productions && Array.isArray(response.data.productions)) {
        console.log('✅🎭 Loaded related productions from nested structure:', response.data.productions.length);
        console.log('📋🎭 Related productions data:', response.data.productions);
        console.log('🎯🎭 Setting relatedProductions state with:', response.data.productions);
        setRelatedProductions(response.data.productions);
        console.log('✅🎭 State updated successfully');
      } else {
        console.log('⚠️🎭 No related productions found or invalid response format');
        console.log('📊🎭 Response structure:', { hasData: !!response.data, isArray: Array.isArray(response.data), data: response.data });
        setRelatedProductions([]);
      }
    } catch (error) {
      console.error('❌🎭 Error loading related productions:', error);
      console.error('🔍🎭 Error details:', error.response?.data || error.message);
      setRelatedProductions([]);
    }
  };

  // Load gallery images
  const loadGalleryImages = async (workId) => {
    try {
      if (!workId) return;
      console.log('📸 Loading gallery images for work:', workId);
      const response = await apiClient.get(`/images/gallery/work/${workId}`);
      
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

  // Load videos for work gallery
  const loadVideos = async (workId) => {
    try {
      if (!workId) return;
      console.log('🎬 InlineEditWorkPage: Loading videos for work:', workId);
      const response = await apiClient.get(`/videos/work/${workId}`);
      
      if (response.data?.success && Array.isArray(response.data.videos)) {
        // Mark videos with type for UnifiedGallery to recognize
        const videosWithType = response.data.videos.map(video => ({
          ...video,
          type: 'video'
        }));
        setVideos(videosWithType);
        console.log('✅ InlineEditWorkPage: Videos loaded:', videosWithType.length);
      } else {
        setVideos([]);
      }
    } catch (error) {
      console.warn('❌ InlineEditWorkPage: Could not load videos:', error);
      setVideos([]);
    }
  };

  // Handle change for DateFieldsInput components
  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // For year fields, extract only the year part (before the first dash)
    let processedValue = value;
    if (name === 'publication_year' || name === 'year_written' || name === 'premiere_year') {
      if (value && value.includes('-')) {
        processedValue = value.split('-')[0]; // Extract only the year part
      }
      console.log(`🗓️ Year field ${name}: "${value}" -> "${processedValue}"`);
    }
    
    setEditData(prev => ({ ...prev, [name]: processedValue }));
  };
  // Save changes
  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      
      console.log('💾 Saving work data:', {
        id,
        imageFields: {
          image_url: editData.image_url,
          image: editData.image
        },
        fullData: editData
      });
      
      // Use entities endpoint for more complete field mapping
      await apiClient.put(`/entities/works/${id}`, editData);
      
      setSuccess('Lucrarea a fost actualizată cu succes!');
      setOriginalData(editData);
        // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);    } catch (err) {
      console.error('Error saving work:', err);
      setError(err.response?.data?.message || 'Eroare la salvarea modificărilor.');
    } finally {
      setSaving(false);
    }
  };

  // Cancel changes
  const handleCancel = () => {
    setEditData(originalData);
    setError(null);
    navigate('/lucrari');
  };  // Better change detection - compare specific fields that matter
  const hasChanges = useMemo(() => {
    if (!editData || !originalData) return false;
      // Fields to compare for changes
    const fieldsToCheck = [
      'title', 'slug', 'description', 'synopsis', 'genre', 'language',
      'original_language', 'year_written', 'publication_year', 'premiere_year',
      'first_performed_date', 'category_id', 'author', 'composer', 'librettist',
      'translator', 'is_translation', 'original_title', 'awards', 'bibliography', 
      'program_notes', 'image_url', 'image' // Add image fields for profile image change detection
    ];
    
    for (const field of fieldsToCheck) {
      const editValue = editData[field];
      const originalValue = originalData[field];
        // Handle null/undefined values
      if ((editValue || '') !== (originalValue || '')) {
        console.log(`🔄 Work change detected in field "${field}": "${originalValue}" -> "${editValue}"`);
        return true;
      }
    }
    console.log('📝 No changes detected in work edit data');
    return false;
  }, [editData, originalData]);
  if (loading) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editare Lucrare" 
        subtitle="Se încarcă..."
        icon="fas fa-book"
      >
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-gray-500">Se încarcă datele lucrării...</p>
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
    { label: 'Lucrări', to: '/lucrari' },
    { label: editData?.name_ro || editData?.title || 'Editare', to: null },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Editare Lucrare"
      subtitle={`Editezi: ${cleanText(editData?.name_ro || editData?.title || 'Lucrare')}`}
      icon="fas fa-book"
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
                {/* Work Image - Smaller like detail page */}
              <div className="absolute -bottom-12 sm:-bottom-14 left-4 sm:left-6 w-28 sm:w-32 h-36 sm:h-44 rounded-lg overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center">
                <img 
                  key={`header-image-${currentMainImage?.url || 'no-src'}-v${imageVersion}`}
                  src={currentMainImage?.url || externalImageService.getFallbackImage('work')} 
                  alt={`Afiș pentru ${editData?.name_original || editData?.name_ro || editData?.title}`}
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-200 cursor-pointer"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = externalImageService.getFallbackImage('work');
                  }}
                />
              </div>
                
              {/* Title and Author - Adjusted position like detail page */}
              <div className="absolute bottom-2 left-36 sm:left-44 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">{cleanText(editData?.name_original || editData?.name_ro || editData?.title) || 'Lucrare'}</h1>
                {editData?.author_name && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm break-words mt-1">{editData.author_name}</p>
                )}
              </div>
            </div>
          </div>
          
          {/* Quick Info Strip - Inline horizontal like detail page */}
          <div className="mt-14 sm:mt-16 px-4 sm:px-6 pb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
            {editData?.category && (
              <span className="flex items-center gap-1">
                <i className="fas fa-tag text-indigo-500 text-xs"></i>
                <span>{cleanText(editData.category)}</span>
              </span>
            )}
            {editData?.original_language && (
              <span className="flex items-center gap-1">
                <i className="fas fa-language text-indigo-500 text-xs"></i>
                <span>{cleanText(editData.original_language)}</span>
              </span>
            )}
          </div>
        </div>

        {/* 🔥 MODERNIZED Single Column Layout - Full width content like detail page */}
        <div className="space-y-4">
            {/* Basic Information */}
            <DetailCard title="Informații de bază" icon="fas fa-info-circle">
              <div className="space-y-4">                <EditableTextSection
                  title="Titlu în română"
                  content={editData?.name_ro || editData?.title || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="name_ro"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Titlul lucrării în română..."
                  compact={true}
                />

                <EditableTextSection
                  title="Titlu original"
                  content={editData?.name_original || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="name_original"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Titlul original al lucrării..."
                  compact={true}
                />                <EditableTextSection
                  title="Titlu în engleză"
                  content={editData?.name_en || editData?.english_title || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="name_en"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Titlul lucrării în engleză..."
                  compact={true}
                />

                <EditableTextSection
                  title="Subtitlu"
                  content={editData?.subtitle || editData?.subtitle_ro || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="subtitle"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Subtitlul lucrării..."
                  compact={true}
                />                <EditableTextSection
                  title="Autor"
                  content={editData?.author || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="author"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Autorul lucrării..."
                  compact={true}
                />

                <EditableTextSection
                  title="Muzică (Compozitor)"
                  content={editData?.composer || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="composer"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Compozitorul (pentru opere muzicale)..."
                  compact={true}
                />

                <EditableTextSection
                  title="Libret (Libretist)"
                  content={editData?.librettist || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="librettist"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Libretistul (pentru opere muzicale)..."
                  compact={true}
                />

                <EditableTextSection
                  title="Gen"
                  content={editData?.genre || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="genre"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Genul lucrării..."
                  compact={true}
                />                <EditableTextSection
                  title="Subgen"
                  content={editData?.subgenre || editData?.sub_genre || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="subgenre"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Subgenul lucrării..."
                  compact={true}
                />                <EditableTextSection
                  title="Tip lucrare"
                  content={editData?.type || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="type"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Tipul lucrării..."
                  compact={true}
                />                <EditableTextSection
                  title="Limba"
                  content={editData?.language || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="language"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Limba lucrării..."
                  compact={true}
                />                <EditableTextSection
                  title="Limba originală"
                  content={editData?.original_language || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="original_language"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Limba originală a lucrării..."
                  compact={true}
                />              </div>
            </DetailCard>

            {/* Publication Information */}
            <DetailCard title="Detalii publicare" icon="fas fa-book-open">
              <div className="space-y-4">                <EditableTextSection
                  title="Editura"
                  content={editData?.publisher || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="publisher"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Editura..."
                  compact={true}                />
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">An publicare</label>
                  <input
                    type="number"
                    name="publication_year"
                    value={editData?.publication_year || editData?.publicationYear || ''}
                    onChange={handleChange}
                    placeholder="ex: 1985"
                    min="1000"
                    max="2100"
                    className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm hover:border-gray-400 transition-colors"
                  />
                </div>
                <EditableTextSection
                  title="Loc publicare"
                  content={editData?.publication_place || editData?.publicationPlace || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="publication_place"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Locul publicării..."
                  compact={true}
                />                <EditableTextSection
                  title="Număr pagini"
                  content={editData?.pages || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="pages"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Numărul de pagini..."
                  compact={true}
                />

                <EditableTextSection
                  title="ISBN"
                  content={editData?.isbn || ''}
                  type="work"
                  entityId={editData.id}                  fieldName="isbn"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Codul ISBN..."
                  compact={true}
                />                <EditableTextSection
                  title="Țară"
                  content={editData?.country || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="country"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Țara..."
                  compact={true}
                />                <EditableTextSection
                  title="Oraș"
                  content={editData?.city || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="city"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Orașul..."
                  compact={true}
                />              </div>
            </DetailCard>

            {/* Dates and Performance */}
            <DetailCard title="Date și reprezentații" icon="fas fa-calendar">
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">An creație</label>
                  <input
                    type="number"
                    name="year_written"
                    value={editData?.yearWritten || editData?.year_written || editData?.creation_year || ''}
                    onChange={handleChange}
                    placeholder="ex: 1985"
                    min="1000"
                    max="2100"
                    className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm hover:border-gray-400 transition-colors"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">An premieră</label>
                  <input
                    type="number"
                    name="premiere_year"
                    value={editData?.premiere_year || editData?.first_performance_year || ''}
                    onChange={handleChange}
                    placeholder="ex: 1985"
                    min="1000"
                    max="2100"
                    className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm hover:border-gray-400 transition-colors"
                  />
                </div>

                <EditableTextSection
                  title="Număr acte"
                  content={editData?.acts_count || editData?.actsCount || editData?.acts || editData?.number_of_acts || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="acts_count"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Numărul de acte..."
                  compact={true}
                />                <EditableTextSection
                  title="Număr scene"
                  content={editData?.scenes_count || editData?.scenesCount || editData?.scenes || editData?.number_of_scenes || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="scenes_count"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Numărul de scene..."
                  compact={true}
                />                <EditableTextSection
                  title="Număr personaje"
                  content={editData?.characters_count || editData?.charactersCount || editData?.number_of_characters || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="characters_count"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Numărul de personaje..."
                  compact={true}
                />                <EditableTextSection
                  title="Durată (minute)"
                  content={editData?.duration_minutes || editData?.durationMinutes || editData?.duration || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="duration_minutes"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="Durata în minute..."
                  compact={true}
                />              </div>
            </DetailCard>

            {/* External Links */}
            <DetailCard title="Referințe externe" icon="fas fa-link">
              <div className="space-y-4">                <EditableTextSection
                  title="Wikipedia"
                  content={editData?.wikipedia_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="wikipedia_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://ro.wikipedia.org/..."
                  compact={true}
                />                <EditableTextSection
                  title="IMDb"
                  content={editData?.imdb_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="imdb_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://imdb.com/..."
                  compact={true}
                />                <EditableTextSection
                  title="Goodreads"
                  content={editData?.goodreads_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="goodreads_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://goodreads.com/..."
                  compact={true}
                />                <EditableTextSection
                  title="Google Books"
                  content={editData?.google_books_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="google_books_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://books.google.com/..."
                  compact={true}
                />                <EditableTextSection
                  title="Amazon"
                  content={editData?.amazon_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="amazon_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}                  placeholder="https://amazon.com/..."
                  compact={true}
                />

                <EditableTextSection
                  title="Cinemagia"
                  content={editData?.cinemagia_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="cinemagia_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://cinemagia.ro/..."
                  compact={true}
                />                <EditableTextSection
                  title="Site oficial"
                  content={editData?.official_website || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="official_website"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://..."
                  compact={true}
                />                <EditableTextSection
                  title="Bibliotecă digitală"
                  content={editData?.digital_library_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="digital_library_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://..."
                  compact={true}
                />                <EditableTextSection
                  title="Biblioteca Universitară"
                  content={editData?.library_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="library_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://..."
                  compact={true}
                />                <EditableTextSection
                  title="Academia.edu"
                  content={editData?.academia_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="academia_url"
                  onContentUpdate={handleContentUpdate}
                  onRealTimeUpdate={handleRealTimeUpdate}
                  placeholder="https://academia.edu/..."
                  compact={true}
                />

                <EditableTextSection
                  title="JSTOR"
                  content={editData?.jstor_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="jstor_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="https://jstor.org/..."
                  compact={true}
                />

                <EditableTextSection
                  title="YouTube"
                  content={editData?.youtube_url || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="youtube_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="https://youtube.com/..."
                  compact={true}
                />

                <EditableTextSection
                  title="Podcast"
                  content={editData?.podcast_url || ''}
                  type="work"
                  entityId={editData.id}                  fieldName="podcast_url"
                  onContentUpdate={handleContentUpdate}
                  placeholder="https://..."
                  compact={true}                />              </div>            </DetailCard>

            {/* Content and Analysis */}
            <DetailCard title="Conținut și analiză" icon="fas fa-file-alt">
              <div className="space-y-6">                <EditableTextSection
                  title="Descriere scurtă"
                  content={editData?.short_desc || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="short_desc"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Descrierea scurtă a lucrării..."
                  isRichText={true}
                  compact={false}
                />                <EditableTextSection
                  title="Descriere scurtă (engleză)"
                  content={editData?.short_desc_en || editData?.shortDescEn || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="short_desc_en"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Short description in English..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Descriere detaliată"
                  content={editData?.description || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="description"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Descrierea detaliată a lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Descriere detaliată (engleză)"
                  content={editData?.description_en || editData?.descriptionEn || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="description_en"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Detailed description in English..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Sinopsis"
                  content={editData?.synopsis || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="synopsis"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Sinopsisul lucrării..."
                  isRichText={true}
                  compact={false}
                />                <EditableTextSection
                  title="Rezumat intrigă"
                  content={editData?.plot_summary || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="plot_summary"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Rezumatul intrigii..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Personaje"
                  content={editData?.characters || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="characters"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Descrierea personajelor..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Teme principale"
                  content={editData?.themes || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="themes"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Temele principale ale lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Context istoric"
                  content={editData?.historical_context || editData?.historicalContext || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="historical_context"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Contextul istoric al lucrării..."
                  isRichText={true}
                  compact={false}
                />                <EditableTextSection
                  title="Analiză literară"
                  content={editData?.literary_analysis || editData?.literaryAnalysis || editData?.analysis || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="literary_analysis"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Analiza literară a lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Impact cultural"
                  content={editData?.cultural_impact || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="cultural_impact"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Impactul cultural al lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Impact și recepție"
                  content={editData?.reception_impact || editData?.receptionImpact || editData?.criticism || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="reception_impact"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Impactul și recepția lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Citate notabile"
                  content={editData?.notable_quotes || editData?.notableQuotes || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="notable_quotes"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Citatele notabile din lucrare..."
                  isRichText={true}
                  compact={false}
                />                <EditableTextSection
                  title="Adaptări"
                  content={editData?.adaptations || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="adaptations"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Adaptările lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Recenzii"
                  content={editData?.reviews || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="reviews"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Recenziile lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Recepție critică"
                  content={editData?.critical_reception || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="critical_reception"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Recepția critică a lucrării..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Premii și distincții"
                  content={editData?.awards || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="awards"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Premiile și distincțiile primite..."
                  isRichText={true}
                  compact={false}
                />                <EditableTextSection
                  title="Bibliografie"
                  content={editData?.bibliography || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="bibliography"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Bibliografia și referințele..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Istoric traduceri"
                  content={editData?.translation_history || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="translation_history"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Istoricul traducerilor..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Istoric reprezentații"
                  content={editData?.performance_history || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="performance_history"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Istoricul reprezentațiilor..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Alte resurse online"
                  content={editData?.other_urls_text || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="other_urls_text"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Alte resurse online relevante..."
                  isRichText={true}
                  compact={false}
                />

                <EditableTextSection
                  title="Note"
                  content={editData?.notes || ''}
                  type="work"
                  entityId={editData.id}
                  fieldName="notes"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Note suplimentare..."
                  isRichText={true}
                  compact={false}                />              </div>
            </DetailCard>            {/* Unified Gallery - Form mode for edit pages */}
            <UnifiedGallery
              entityType="work"
              entityId={editData.id}
              gallery={combinedGallery}
              currentMainImage={currentMainImage}
              onGalleryUpdate={handleGalleryUpdate}
              onMainImageChange={(imageData) => {
                // Update the work's main image
                setEditData(prev => ({
                  ...prev,
                  image_url: imageData.image_url,
                  image: imageData.image_url,
                  selectedGalleryImageId: imageData.selectedGalleryImageId
                }));
                // Force header image refresh
                setImageVersion(prev => prev + 1);
              }}
              showExtended={true}
              showManagement="always"
              formMode={true}
              selectedGalleryImage={selectedGalleryImage}
              handleSelectFromGallery={handleSelectFromGallery}              handleSwitchToUrl={handleSwitchToUrl}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
            />

            {/* Relationship Management - moved to right column */}
            {/* Debug logging for props being passed */}
            {console.log('🔍 WorkPersonsManager props:', { workId: editData.id, relatedPersonsCount: relatedPersons?.length, relatedPersons: relatedPersons?.slice(0, 3) })}
            <WorkPersonsManager
              workId={editData.id}
              relatedPersons={relatedPersons}
              onPersonsUpdated={handlePersonsUpdated}
            />

            {console.log('🔍 WorkProductionsManager props:', { workId: editData.id, relatedProductionsCount: relatedProductions?.length, relatedProductions: relatedProductions?.slice(0, 3) })}            <WorkProductionsManager
              workId={editData.id}
              relatedProductions={relatedProductions}
              onProductionsUpdated={handleProductionsUpdated}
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

export default InlineEditWorkPage;
