// Pagina de editare inline pentru producții cu design identic cu pagina de detalii
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import EditableTextSection from '../../components/common/EditableTextSection';
import EditablePersonField from '../../components/common/EditablePersonField';
import SocialShareButtons from '../../components/common/SocialShareButtons';
import StandardAlert from '../../components/common/StandardAlert';
import EditableFooter from '../../components/common/EditableFooter';
import UnifiedGallery from '../../components/galleries/UnifiedGallery';
import DateFieldsInput from '../../components/form/DateFieldsInput';
import ProductionRoleMapper from '../../components/productions/ProductionRoleMapper';
import ProductionWorksManager from '../../components/productions/ProductionWorksManager';
import ProductionPersonsManager from '../../components/productions/ProductionPersonsManager';
import ProductionWorkManager from '../../components/productions/ProductionWorkManager';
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
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [relatedWork, setRelatedWork] = useState(null);

  // Image source management for gallery functionality
  const [imageSourceType, setImageSourceType] = useState('url');
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');
  const [imageVersion, setImageVersion] = useState(0);
  
  // State for tracking current data updates and change detection
  const [editData, setEditData] = useState({});
  const [originalData, setOriginalData] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  // Better change detection - compare specific fields that matter
  const hasChanges = useMemo(() => {
    if (!editData || !originalData) return false;
    const fieldsToCheck = [
      'title', 'title_ro', 'title_en', 'name_original', 'slug', 'type', 'production_type', 'genre', 'status',
      'premiere_date', 'premiere_year', 'premiere_month', 'end_date', 'closing_date',
      'description', 'description_ro', 'description_en', 'synopsis', 'synopsis_ro', 'synopsis_en',
      'program_notes', 'program_notes_ro', 'program_notes_en', 'awards', 'bibliography',
      'image_url', 'poster_url', 'director', 'assistant_director', 'scenographer',
      'costume_designer', 'music_composer', 'choreographer', 'sound_designer',
      'lighting_designer', 'video_designer', 'dramaturg', 'producer', 'executive_producer',
      'performances_count', 'total_performances', 'duration', 'acts', 'hours', 'minutes',
      'venue', 'premiere_venue', 'premiere_hall', 'city', 'country', 'season',
      'language', 'age_restriction', 'work_id', 'institution_id',
      'wikipedia_url', 'imdb_url', 'trailer_url', 'official_site', 'website_url',
      'facebook', 'instagram', 'instagram_url', 'youtube', 'youtube_url',
      'historical_context', 'critical_analysis', 'cast', 'production_cast', 'notes', 'notes_ro', 'notes_en'
    ];

    for (const field of fieldsToCheck) {
      const editValue = (editData && editData[field]) || '';
      const originalValue = (originalData && originalData[field]) || '';
      if (editValue !== originalValue) {
        console.log(`🔄 Change detected in field "${field}": "${originalValue}" -> "${editValue}"`);
        return true;
      }
    }
    return false;
  }, [editData, originalData]);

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

  const handleSelectFromGallery = useCallback((galleryImage) => {
    if (!canManageContent()) return;
    let imageUrl = galleryImage.url || galleryImage.image_url || galleryImage.src;
    if (!imageUrl && galleryImage.image_id) {
      imageUrl = `/api/files/${galleryImage.image_id}`;
    }
    setSelectedGalleryImage(galleryImage);
    setPreviewImage(imageUrl);
    setImageSourceType('gallery');
    const imageUpdate = {
      image_url: imageUrl,
      selectedGalleryImageId: galleryImage.id
    };
    setProduction(prev => ({ ...prev, ...imageUpdate }));
    setEditData(prev => ({ ...prev, ...imageUpdate }));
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
  }, []);

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setEditData(prev => ({ ...prev, [fieldName]: newContent }));
    setProduction(prev => ({ ...prev, [fieldName]: newContent }));
  };

  const handleRealTimeUpdate = (fieldName, newContent) => {
    setEditData(prev => ({ ...prev, [fieldName]: newContent }));
  };

  const currentMainImage = useMemo(() => {
    if (editData && editData.image_url) return { url: editData.image_url };
    if (production && production.image_url) return { url: production.image_url };
    if (gallery && gallery.length > 0) {
      const firstImage = gallery[0];
      return { url: firstImage.url || `/api/files/${firstImage.image_id}` };
    }
    return null;
  }, [editData, production, gallery]);

  const combinedGallery = useMemo(() => [...gallery, ...videos], [gallery, videos]);

  // Options for dropdowns
  const productionTypeOptions = [
    { value: 'Spectacol', label: 'Spectacol' },
    { value: 'Musical', label: 'Musical' },
    { value: 'Operă', label: 'Operă' },
    { value: 'Balet', label: 'Balet' },
    { value: 'Operetă', label: 'Operetă' },
    { value: 'Concert', label: 'Concert' },
    { value: 'Recital', label: 'Recital' },
    { value: 'Spectacol pentru copii', label: 'Spectacol pentru copii' },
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
    { value: 'Teatru pentru copii', label: 'Teatru pentru copii' },
    { value: 'Altele', label: 'Altele' }
  ];

  const languageOptions = [
    { value: 'română', label: 'Română' },
    { value: 'engleză', label: 'Engleză' },
    { value: 'franceză', label: 'Franceză' },
    { value: 'germană', label: 'Germană' },
    { value: 'italiană', label: 'Italiană' },
    { value: 'maghiară', label: 'Maghiară' },
    { value: 'altele', label: 'Altele' }
  ];

  const countryOptions = [
    { value: 'România', label: 'România' },
    { value: 'Franța', label: 'Franța' },
    { value: 'Germania', label: 'Germania' },
    { value: 'Italia', label: 'Italia' },
    { value: 'Ungaria', label: 'Ungaria' },
    { value: 'Altele', label: 'Altele' }
  ];

  const ageRestrictionOptions = [
    { value: 'G', label: 'G - Pentru toate vârstele' },
    { value: '3+', label: '3+ ani' },
    { value: '6+', label: '6+ ani' },
    { value: '12+', label: '12+ ani' },
    { value: '16+', label: '16+ ani' },
    { value: '18+', label: '18+ ani' },
    { value: 'Fără restricții', label: 'Fără restricții' }
  ];

  const loadRelatedPersons = async (productionId) => {
    try {
      const response = await apiClient.get(`/productions/${productionId}/persons`);
      if (response.data && Array.isArray(response.data)) {
        setRelatedPersons(response.data);
      }
    } catch (error) {
      console.error('Error loading related persons:', error);
    }
  };

  const loadRelatedWork = async (workId) => {
    try {
      const response = await apiClient.get(`/works/${workId}`);
      setRelatedWork(response.data.data || response.data);
    } catch (error) {
      console.error('Error loading related work:', error);
    }
  };

  const handlePersonsUpdated = (updatedPersons) => {
    setRelatedPersons(updatedPersons);
  };

  const handleWorkUpdated = (updatedWork) => {
    setRelatedWork(updatedWork);
    setEditData(prev => ({ ...prev, work_id: updatedWork?.id }));
  };

  // Data fetching
  useEffect(() => {
    const fetchProduction = async () => {
      try {
        const res = await apiClient.get(`/productions/${id}`);
        const prod = res?.data?.data || res?.data;

        if (prod) {
          if (!prod.genre && prod.genre_name) prod.genre = prod.genre_name;
          if (!prod.production_type && prod.production_type_name) prod.production_type = prod.production_type_name;
          if (!prod.language && prod.language_name) prod.language = prod.language_name;
          if (!prod.production_type) {
            if (prod.type_name) prod.production_type = prod.type_name;
            else if (prod.production_type_display) prod.production_type = prod.production_type_display;
          }
          if (!prod.city && prod.institution_city) prod.city = prod.institution_city;
          
          setProduction(prod);
          setEditData({ ...prod });
          setOriginalData({ ...prod });

          if (prod.image_url) {
            setPreviewImage(prod.image_url);
            setImageSourceType(prod.selectedGalleryImageId ? 'gallery' : 'url');
          } else {
            setPreviewImage('/images/profile-placeholder.jpg');
            setImageSourceType('url');
          }
        }

        loadRelatedPersons(id);
        if (prod.work_id) loadRelatedWork(prod.work_id);

        try {
          const worksResponse = await apiClient.get(`/productions/${id}/works`);
          let works = worksResponse?.data && Array.isArray(worksResponse.data) ? worksResponse.data : [];
          const uniqueWorks = works.filter((work, index, array) => array.findIndex(w => w.id === work.id) === index);
          setRelatedWorks(uniqueWorks);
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
        }

        try {
          const galleryResponse = await apiClient.get(`/images/gallery/production/${id}`);
          const g = galleryResponse?.data;
          let images = [];
          if (g?.success && Array.isArray(g.images)) images = g.images;
          else if (Array.isArray(g)) images = g;
          else if (Array.isArray(g?.data)) images = g.data;
          setGallery(images);

          if (prod && prod.selectedGalleryImageId && images.length > 0) {
            const selectedImg = images.find(img => img.id === prod.selectedGalleryImageId);
            if (selectedImg) {
              setSelectedGalleryImage(selectedImg);
              setImageSourceType('gallery');
            }
          }
        } catch (error) {
          console.warn('Could not load gallery:', error);
          setGallery([]);
        }

        try {
          const videosResponse = await apiClient.get(`/videos/production/${id}`);
          if (videosResponse?.data?.success && Array.isArray(videosResponse.data.videos)) {
            const videosWithType = videosResponse.data.videos.map(video => ({ ...video, type: 'video' }));
            setVideos(videosWithType);
          } else {
            setVideos([]);
          }
        } catch (error) {
          console.warn('Could not load videos:', error);
          setVideos([]);
        }

      } catch (err) {
        setMessage({ type: 'error', text: 'Eroare la încărcarea detaliilor spectacolului.' });
      }
      setLoading(false);
    };

    fetchProduction();
  }, [id]);

  useEffect(() => {
    if (production && Object.keys(editData).length === 0) {
      setEditData({ ...production });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [production]);

  const handleSave = async () => {
    if (!canManageContent() || !production || !production.id) return;

    setSaving(true);
    setError(null);
    try {
      await apiClient.put(`/entities/productions/${production.id}`, editData);
      setSuccess('Spectacolul a fost actualizat cu succes.');
      const updatedProduction = { ...production, ...editData };
      setProduction(updatedProduction);
      setOriginalData({ ...updatedProduction });
      setTimeout(() => setSuccess(''), 5000);
    } catch (error) {
      console.error('Error updating production:', error);
      setError(error.response?.data?.message || error.message || 'Eroare la salvare.');
      setTimeout(() => setError(null), 3000);
    }
    setSaving(false);
  };

  const handleCancel = () => {
    if (production) setEditData({ ...production });
    navigate(`/spectacole/${id}`);
  };

  if (loading) {
    return (
      <StandardPageLayout
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Spectacol"
        subtitle="Încărcăm informațiile spectacolului..."
        icon="fas fa-theater-masks"
        breadcrumbs={[{ label: 'Acasă', to: '/' }, { label: 'Spectacole', to: '/spectacole' }, { label: 'Editează', to: null }]}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Se încarcă datele spectacolului...</p>
        </div>
      </StandardPageLayout>
    );
  }

  if (!production && !loading && message?.type === 'error') {
    return (
      <StandardPageLayout
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Spectacol"
        subtitle="Eroare"
        icon="fas fa-theater-masks"
        breadcrumbs={[{ label: 'Acasă', to: '/' }, { label: 'Spectacole', to: '/spectacole' }, { label: 'Editează', to: null }]}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600 mb-4">{message.text}</p>
          <button onClick={() => navigate('/spectacole')} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Înapoi la spectacole
          </button>
        </div>
      </StandardPageLayout>
    );
  }

  if (!production) return null;

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole', to: '/spectacole' },
    { label: cleanText(editData?.title_ro || editData?.title || production?.title || 'Spectacol'), to: `/spectacole/${id}` },
    { label: 'Editează', to: null },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={`Editează: ${cleanText(editData?.title_ro || editData?.title || production?.title || 'Spectacol')}`}
      subtitle="Modificați informațiile spectacolului"
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <div className="space-y-6 pb-24">
        {/* Messages */}
        {message && (
          <div className={`p-4 rounded-md flex items-center gap-2 ${message.type === 'success' ? 'bg-green-100 border border-green-400 text-green-700' : 'bg-red-100 border border-red-400 text-red-700'}`}>
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`}></i>
            {message.text}
          </div>
        )}
        {success && <StandardAlert type="success">{success}</StandardAlert>}
        {error && <StandardAlert type="error">{error}</StandardAlert>}

        {/* Edit Mode Indicator */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center">
          <i className="fas fa-edit text-blue-600 mr-2"></i>
          <span className="text-blue-800 text-sm font-medium">Mod editare activat - toate câmpurile sunt editabile</span>
        </div>

        {/* Profile Header Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="relative">
            <div className="relative h-20 sm:h-24 rounded-t-lg" style={{ background: 'rgb(44, 82, 130)' }}>
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'url(/assets/images/pattern.png)', backgroundRepeat: 'repeat', backgroundSize: '120px' }}></div>
              <div className="absolute -bottom-12 sm:-bottom-14 left-4 sm:left-6 w-28 sm:w-32 h-36 sm:h-44 rounded-lg overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center">
                <img 
                  key={`header-image-${currentMainImage?.url || 'no-src'}-v${imageVersion}`}
                  src={currentMainImage?.url || externalImageService.getFallbackImage('production')} 
                  alt={`Afiș pentru ${editData?.title_ro || editData?.title}`}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('production'); }}
                />
              </div>
              <div className="absolute bottom-2 left-36 sm:left-44 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">{cleanText(editData?.title_ro || editData?.title) || 'Spectacol'}</h1>
                {editData?.institution_name && <p className="text-indigo-100 font-medium text-xs sm:text-sm mt-1">{editData.institution_name}</p>}
              </div>
            </div>
          </div>
          <div className="mt-14 sm:mt-16 px-4 sm:px-6 pb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
            {editData?.premiere_date && (
              <span className="flex items-center gap-1">
                <i className="fas fa-calendar text-indigo-500 text-xs"></i>
                <span>Premiera: {editData.premiere_date}</span>
              </span>
            )}
            {editData?.city && (
              <span className="flex items-center gap-1">
                <i className="fas fa-map-marker-alt text-indigo-500 text-xs"></i>
                <span>{editData.city}</span>
              </span>
            )}
          </div>
        </div>

        {/* Basic Information */}
        <DetailCard title="Informații de bază" icon="fas fa-info-circle">
          <div className="space-y-4">
            <EditableTextSection
              title="Titlu în română"
              content={editData?.title_ro || editData?.title || ''}
              type="production"
              entityId={editData.id}
              fieldName="title_ro"
              onContentUpdate={handleContentUpdate}
              onRealTimeUpdate={handleRealTimeUpdate}
              placeholder="Titlul spectacolului în română..."
              compact={true}
            />
            <EditableTextSection
              title="Titlu original"
              content={editData?.name_original || editData?.original_title || ''}
              type="production"
              entityId={editData.id}
              fieldName="name_original"
              onContentUpdate={handleContentUpdate}
              onRealTimeUpdate={handleRealTimeUpdate}
              placeholder="Titlul original..."
              compact={true}
            />
            <EditableTextSection
              title="Titlu în engleză"
              content={editData?.title_en || ''}
              type="production"
              entityId={editData.id}
              fieldName="title_en"
              onContentUpdate={handleContentUpdate}
              onRealTimeUpdate={handleRealTimeUpdate}
              placeholder="Titlul în engleză..."
              compact={true}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Tip producție</label>
                <select name="production_type" value={editData?.production_type || editData?.type || ''} onChange={handleChange} className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500">
                  <option value="">Selectați tipul...</option>
                  {productionTypeOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Gen</label>
                <select name="genre" value={editData?.genre || ''} onChange={handleChange} className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500">
                  <option value="">Selectați genul...</option>
                  {genreOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Limba</label>
                <select name="language" value={editData?.language || ''} onChange={handleChange} className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500">
                  <option value="">Selectați limba...</option>
                  {languageOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Țara</label>
                <select name="country" value={editData?.country || ''} onChange={handleChange} className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500">
                  <option value="">Selectați țara...</option>
                  {countryOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Restricție de vârstă</label>
                <select name="age_restriction" value={editData?.age_restriction || ''} onChange={handleChange} className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500">
                  <option value="">Selectați...</option>
                  {ageRestrictionOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Sezon</label>
                <input type="text" name="season" value={editData?.season || ''} onChange={handleChange} placeholder="ex: 2024-2025" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
          </div>
        </DetailCard>

        {/* Dates and Duration */}
        <DetailCard title="Date și durată" icon="fas fa-calendar-alt">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Data premierei</label>
                <input type="text" name="premiere_date" value={editData?.premiere_date || ''} onChange={handleChange} placeholder="ex: 22.11.2025" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">An premieră</label>
                <input type="number" name="premiere_year" value={editData?.premiere_year || ''} onChange={handleChange} placeholder="ex: 2025" min="1800" max="2100" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Luna premieră</label>
                <input type="number" name="premiere_month" value={editData?.premiere_month || ''} onChange={handleChange} placeholder="ex: 11" min="1" max="12" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Data închiderii</label>
                <input type="text" name="closing_date" value={editData?.closing_date || editData?.end_date || ''} onChange={handleChange} placeholder="ex: 31.12.2025" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Durată (minute)</label>
                <input type="number" name="duration" value={editData?.duration || ''} onChange={handleChange} placeholder="ex: 120" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Număr acte</label>
                <input type="text" name="acts" value={editData?.acts || ''} onChange={handleChange} placeholder="ex: 2 acte" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Nr. reprezentații</label>
                <input type="number" name="performances_count" value={editData?.performances_count || ''} onChange={handleChange} placeholder="ex: 50" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Total reprezentații</label>
                <input type="number" name="total_performances" value={editData?.total_performances || ''} onChange={handleChange} placeholder="ex: 100" className="w-full text-sm px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
          </div>
        </DetailCard>

        {/* Venue Information */}
        <DetailCard title="Locație" icon="fas fa-map-marker-alt">
          <div className="space-y-4">
            <EditableTextSection title="Locație premieră" content={editData?.premiere_venue || editData?.venue || ''} type="production" entityId={editData.id} fieldName="premiere_venue" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Locația premierei..." compact={true} />
            <EditableTextSection title="Sala" content={editData?.premiere_hall || ''} type="production" entityId={editData.id} fieldName="premiere_hall" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Sala de spectacole..." compact={true} />
            <EditableTextSection title="Oraș" content={editData?.city || ''} type="production" entityId={editData.id} fieldName="city" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Orașul..." compact={true} />
          </div>
        </DetailCard>

        {/* Creative Team - IMPORTANT SECTION */}
        <DetailCard title="Echipa de creație" icon="fas fa-users-cog">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <EditableTextSection title="Regizor" content={editData?.director || ''} type="production" entityId={editData.id} fieldName="director" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Regizorul spectacolului..." compact={true} />
              <EditableTextSection title="Regizor asistent" content={editData?.assistant_director || ''} type="production" entityId={editData.id} fieldName="assistant_director" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Regizor asistent..." compact={true} />
              <EditableTextSection title="Scenograf" content={editData?.scenographer || ''} type="production" entityId={editData.id} fieldName="scenographer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Scenograful..." compact={true} />
              <EditableTextSection title="Costumier" content={editData?.costume_designer || ''} type="production" entityId={editData.id} fieldName="costume_designer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Designer costume..." compact={true} />
              <EditableTextSection title="Compozitor / Muzică" content={editData?.music_composer || ''} type="production" entityId={editData.id} fieldName="music_composer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Compozitor / Ilustrație muzicală..." compact={true} />
              <EditableTextSection title="Coregraf" content={editData?.choreographer || ''} type="production" entityId={editData.id} fieldName="choreographer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Coregraf..." compact={true} />
              <EditableTextSection title="Sound design" content={editData?.sound_designer || ''} type="production" entityId={editData.id} fieldName="sound_designer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Sound designer..." compact={true} />
              <EditableTextSection title="Lighting design" content={editData?.lighting_designer || ''} type="production" entityId={editData.id} fieldName="lighting_designer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Lighting designer..." compact={true} />
              <EditableTextSection title="Video design" content={editData?.video_designer || ''} type="production" entityId={editData.id} fieldName="video_designer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Video designer..." compact={true} />
              <EditableTextSection title="Dramaturg" content={editData?.dramaturg || ''} type="production" entityId={editData.id} fieldName="dramaturg" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Dramaturg..." compact={true} />
              <EditableTextSection title="Producător" content={editData?.producer || ''} type="production" entityId={editData.id} fieldName="producer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Producător..." compact={true} />
              <EditableTextSection title="Producător executiv" content={editData?.executive_producer || ''} type="production" entityId={editData.id} fieldName="executive_producer" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Producător executiv..." compact={true} />
            </div>
          </div>
        </DetailCard>

        {/* Cast / Distribution */}
        <DetailCard title="Distribuție" icon="fas fa-theater-masks">
          <div className="space-y-4">
            <EditableTextSection
              title="Distribuția (text)"
              content={editData?.cast || editData?.production_cast || ''}
              type="production"
              entityId={editData.id}
              fieldName="cast"
              onContentUpdate={handleContentUpdate}
              onRealTimeUpdate={handleRealTimeUpdate}
              placeholder="Distribuția spectacolului..."
              isRichText={true}
              compact={false}
            />
          </div>
        </DetailCard>

        {/* Content and Description */}
        <DetailCard title="Conținut și descriere" icon="fas fa-file-alt">
          <div className="space-y-6">
            <EditableTextSection title="Descriere" content={editData?.description || editData?.description_ro || ''} type="production" entityId={editData.id} fieldName="description" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Descrierea spectacolului..." isRichText={true} compact={false} />
            <EditableTextSection title="Descriere (engleză)" content={editData?.description_en || ''} type="production" entityId={editData.id} fieldName="description_en" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Description in English..." isRichText={true} compact={false} />
            <EditableTextSection title="Sinopsis" content={editData?.synopsis || editData?.synopsis_ro || ''} type="production" entityId={editData.id} fieldName="synopsis" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Sinopsisul spectacolului..." isRichText={true} compact={false} />
            <EditableTextSection title="Note de program" content={editData?.program_notes || editData?.program_notes_ro || ''} type="production" entityId={editData.id} fieldName="program_notes" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Notele de program..." isRichText={true} compact={false} />
            <EditableTextSection title="Context istoric" content={editData?.historical_context || ''} type="production" entityId={editData.id} fieldName="historical_context" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Contextul istoric..." isRichText={true} compact={false} />
            <EditableTextSection title="Analiză critică" content={editData?.critical_analysis || ''} type="production" entityId={editData.id} fieldName="critical_analysis" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Analiza critică..." isRichText={true} compact={false} />
            <EditableTextSection title="Premii" content={editData?.awards || ''} type="production" entityId={editData.id} fieldName="awards" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Premii și distincții..." isRichText={true} compact={false} />
            <EditableTextSection title="Bibliografie" content={editData?.bibliography || ''} type="production" entityId={editData.id} fieldName="bibliography" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Referințe bibliografice..." isRichText={true} compact={false} />
            <EditableTextSection title="Note" content={editData?.notes || editData?.notes_ro || ''} type="production" entityId={editData.id} fieldName="notes" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="Note suplimentare..." isRichText={true} compact={false} />
          </div>
        </DetailCard>

        {/* External Links */}
        <DetailCard title="Referințe externe" icon="fas fa-link">
          <div className="space-y-4">
            <EditableTextSection title="Wikipedia" content={editData?.wikipedia_url || ''} type="production" entityId={editData.id} fieldName="wikipedia_url" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="https://ro.wikipedia.org/..." compact={true} />
            <EditableTextSection title="IMDb" content={editData?.imdb_url || ''} type="production" entityId={editData.id} fieldName="imdb_url" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="https://imdb.com/..." compact={true} />
            <EditableTextSection title="Trailer" content={editData?.trailer_url || ''} type="production" entityId={editData.id} fieldName="trailer_url" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="https://youtube.com/..." compact={true} />
            <EditableTextSection title="Site oficial" content={editData?.official_site || editData?.website_url || ''} type="production" entityId={editData.id} fieldName="official_site" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="https://..." compact={true} />
            <EditableTextSection title="Facebook" content={editData?.facebook || ''} type="production" entityId={editData.id} fieldName="facebook" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="https://facebook.com/..." compact={true} />
            <EditableTextSection title="Instagram" content={editData?.instagram || editData?.instagram_url || ''} type="production" entityId={editData.id} fieldName="instagram" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="https://instagram.com/..." compact={true} />
            <EditableTextSection title="YouTube" content={editData?.youtube || editData?.youtube_url || ''} type="production" entityId={editData.id} fieldName="youtube" onContentUpdate={handleContentUpdate} onRealTimeUpdate={handleRealTimeUpdate} placeholder="https://youtube.com/..." compact={true} />
          </div>
        </DetailCard>

        {/* Unified Gallery */}
        <UnifiedGallery
          entityType="production"
          entityId={editData.id}
          gallery={combinedGallery}
          currentMainImage={currentMainImage}
          onGalleryUpdate={handleGalleryUpdate}
          onMainImageChange={handleMainImageChange}
          showExtended={true}
          showManagement="always"
          formMode={true}
          selectedGalleryImage={selectedGalleryImage}
          handleSelectFromGallery={handleSelectFromGallery}
          handleSwitchToUrl={handleSwitchToUrl}
          imageSourceType={imageSourceType}
          setImageSourceType={setImageSourceType}
        />

        {/* Work (Lucrarea) Manager */}
        <ProductionWorkManager
          productionId={editData.id}
          work={relatedWork}
          onWorkUpdated={handleWorkUpdated}
        />

        {/* Related Works Manager */}
        <ProductionWorksManager
          productionId={editData.id}
          relatedWorks={relatedWorks}
          onWorksUpdated={setRelatedWorks}
        />

        {/* Persons Manager (Cast & Crew) */}
        <ProductionPersonsManager
          productionId={editData.id}
          relatedPersons={relatedPersons}
          onPersonsUpdated={handlePersonsUpdated}
        />

      </div>

      {/* EditableFooter */}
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

export default InlineEditProductionPage;
