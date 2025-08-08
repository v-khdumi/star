import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAIEnabled } from '../../hooks/useAIEnabled';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import { useTextSizeToggle } from '../../hooks/useTextSizeToggle';

// Import API client for institutions
import apiAdapter from '../../services/apiAdapter';

// Import AI service
import aiService from '../../services/aiService';

// Import tab components
import TabsNavigation from './TabsNavigation';
import ProductionBasicInfoTab from './ProductionBasicInfoTab';
import ProductionDescriptionTab from './ProductionDescriptionTab';
import ProductionTeamTab from './ProductionTeamTab';
import ProductionGalleryTab from './ProductionGalleryTab';
import ProductionExternalLinksTab from './ProductionExternalLinksTab';
import DynamicFields from '../common/DynamicFields';
import SizeToggleButton from '../common/SizeToggleButton';

const ProductionForm = ({ 
  production = null, 
  editMode = false, 
  onSubmit, 
  onCancel,
  buttonText = 'Salvează' 
}) => {  const { isAdmin, isEditor, getUserInstitution } = useAuth();
  const { aiEnabled } = useAIEnabled();
  const { 
    fields: dynamicFields, 
    values: dynamicValues, 
    setValues: setDynamicValues, 
    validateFields,
    loading: dynamicFieldsLoading 
  } = useDynamicFields('production');
  const { isLargeSize, toggleTextSize, textSizeClass, labelSizeClass } = useTextSizeToggle();// Changed from 'productions' to 'production'
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');
  
  // AI Search state for auto-completion
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
    const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Duplicate detection state
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [proceedWithDuplicate, setProceedWithDuplicate] = useState(false);

  // Gallery management state
  const [imageGallery, setImageGallery] = useState([]);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [imageSourceType, setImageSourceType] = useState('url');
  const [uploadingToGallery, setUploadingToGallery] = useState(false);
  const [galleryUploadProgress, setGalleryUploadProgress] = useState(0);
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');
  // Institution selection state
  const [availableInstitutions, setAvailableInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(false);

  // Form data state
  const [formData, setFormData] = useState({
    title: '',
    title_en: '',
    original_title: '',
    production_type: '',
    premiere_date: '',
    closing_date: '',
    venue: '',
    premiere_venue: '',
    premiere_hall: '',
    city: '',
    country: '',
    poster_url: '',
    synopsis: '',
    synopsis_en: '',
    program_notes: '',
    internal_notes: '',
    team_members: '',
    director: '',
    writer: '',
    duration: '',
    language: '',
    genre: '',
    cast: '',
    crew: '',
    awards: '',
    age_restriction: '', // Add this field
    website: '',
    facebook: '',
    instagram: '',
    youtube: '',
    twitter: '',    wikipedia_url: '',
    imdb_url: '',
    digital_library_url: '',
    trailer_url: '',
    institution_id: '', // Add institution selection
    works: [], // Add works selection
    isActive: true
  });

  // Production type options
  const productionTypeOptions = [
    { value: '', label: 'Selectează tipul' },
    { value: 'teatru', label: 'Teatru' },
    { value: 'opera', label: 'Operă' },
    { value: 'balet', label: 'Balet' },
    { value: 'opereta', label: 'Operetă' },
    { value: 'musical', label: 'Musical' },
    { value: 'dans', label: 'Dans' },
    { value: 'concert', label: 'Concert' },
    { value: 'film', label: 'Film' },
    { value: 'altele', label: 'Altele' }
  ];

  // Tabs configuration
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-theater-masks' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    { id: 'team', label: 'Echipă', icon: 'fas fa-users' },
    ...(isAdmin() || isEditor() ? [
      { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },    
    ] : []),
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    ...(dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-cog' }
    ] : [])
  ];
  // Initialize form data from production
  useEffect(() => {
    if (production) {
      setFormData({
        title: production.title || production.name_ro || '',
        title_en: production.title_en || production.name_en || '',
        original_title: production.original_title || '',
        production_type: production.production_type || production.type || '',
        premiere_date: production.premiere_date || '',
        closing_date: production.closing_date || '',
        venue: production.venue || production.theater || '',
        premiere_venue: production.premiere_venue || '',
        premiere_hall: production.premiere_hall || '',
        city: production.city || '',
        country: production.country || 'România',
        poster_url: production.poster_url || production.image_url || '',
        synopsis: production.synopsis || production.description || '',
        synopsis_en: production.synopsis_en || production.description_en || '',
        program_notes: production.program_notes || '',
        internal_notes: production.internal_notes || '',
        team_members: production.team_members || '',
        director: production.director || '',
        writer: production.writer || production.playwright || '',
        duration: production.duration || production.runtime || '',
        language: production.language || '',
        genre: production.genre || '',
        cast: production.cast || '',
        crew: production.crew || '',
        awards: production.awards || '',
        website: production.website || '',
        facebook: production.facebook || '',
        instagram: production.instagram || '',
        youtube: production.youtube || '',        twitter: production.twitter || '',        wikipedia_url: production.wikipedia_url || '',
        imdb_url: production.imdb_url || '',
        digital_library_url: production.digital_library_url || '',
        trailer_url: production.trailer_url || '',
        institution_id: production.institution_id || '',
        works: production.works || [],
        isActive: production.isActive !== undefined ? production.isActive : true
      });

      // Set dynamic field values if available
      if (production.dynamicFields) {
        setDynamicValues(production.dynamicFields);
      }
    }
  }, [production, setDynamicValues]);
  // Handle form field changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    console.log(`🔄 Form field changed: ${name} = ${newValue} (type: ${typeof newValue})`);
    
    // Special logging for institution_id changes
    if (name === 'institution_id') {
      console.log('🏛️ Institution selection changed:', {
        oldValue: formData.institution_id,
        newValue: newValue,
        availableInstitutions: availableInstitutions.map(i => ({ id: i.id, name: i.name }))
      });
    }
    
    setFormData(prev => ({ 
      ...prev, 
      [name]: newValue
    }));
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Gallery image upload functionality
  const handleGalleryImageUpload = async (files) => {
    try {
      if (!files || files.length === 0) return;
      
      setUploadingToGallery(true);
      setGalleryUploadProgress(0);
      
      const formData = new FormData();
      formData.append('entity_type', 'production');
      
      if (production?.id) {
        formData.append('entity_id', production.id);
      }
      
      Array.from(files).forEach(file => {
        formData.append('images', file);
      });
      
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setGalleryUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 300);
      
      // Simulate successful upload
      setTimeout(() => {
        clearInterval(progressInterval);
        setGalleryUploadProgress(100);
        
        const newImages = Array.from(files).map((file, index) => ({
          id: `temp-${Date.now()}-${index}`,
          url: URL.createObjectURL(file),
          name: file.name,
          size: file.size,
          type: file.type
        }));
        
        setImageGallery(prev => [...prev, ...newImages]);
        setUploadingToGallery(false);
        
        if (!selectedGalleryImage) {
          setSelectedGalleryImage(newImages[0]);
        }
      }, 2000);
      
    } catch (error) {
      console.error('Error uploading gallery images:', error);
      setUploadingToGallery(false);
    }
  };

  // Select image from gallery as poster
  const handleSelectFromGallery = (galleryImage) => {
    setSelectedGalleryImage(galleryImage);
    setFormData(prev => ({
      ...prev,
      poster_url: galleryImage.url,
      selectedGalleryImageId: galleryImage.id,
      posterImageFromGallery: true
    }));
    setPreviewImage(galleryImage.url);
  };

  // Switch to URL input mode
  const handleSwitchToUrl = () => {
    setImageSourceType('url');
    setSelectedGalleryImage(null);
    setFormData(prev => ({
      ...prev,
      posterImageFromGallery: false,
      selectedGalleryImageId: null
    }));
  };

  // Delete image from gallery
  const handleDeleteFromGallery = async (imageId) => {
    try {
      setImageGallery(prev => prev.filter(img => img.id !== imageId));
      
      if (selectedGalleryImage?.id === imageId) {
        setSelectedGalleryImage(null);
        setFormData(prev => ({
          ...prev,
          selectedGalleryImageId: null,
          posterImageFromGallery: false
        }));
      }
    } catch (error) {
      console.error('Error deleting gallery image:', error);
    }
  };

  // Load existing gallery images
  const loadGalleryImages = useCallback(async (productionId) => {
    try {
      if (!productionId) return;
      setImageGallery([]);
    } catch (error) {
      console.error('Error loading gallery images:', error);
    }
  }, []);

  // Image effect - Update preview when URL changes
  useEffect(() => {
    if (formData.poster_url) {
      setPreviewImage(formData.poster_url);
    } else {
      setPreviewImage('/images/profile-placeholder.jpg');
    }
  }, [formData.poster_url]);  // Load gallery images when production is loaded
  useEffect(() => {
    if (production?.id) {
      loadGalleryImages(production.id);
    }
  }, [production, loadGalleryImages]);

  // AI Search functionality for auto-completion with form pre-population
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți un titlu pentru căutare' }));
      return;
    }
    if (isAiSearching) return;
    
    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    try {
      console.log('🔍 Starting AI search for production:', aiSearchQuery);
      
      const result = await aiService.searchProductionData(aiSearchQuery);
      
      if (result.success && result.data) {
        console.log('✅ AI Search successful! Data received:', result.data);
        
        // Map the AI response fields to form fields
        const mappedData = {
          title: result.data.title || '',
          title_en: result.data.title_en || '',
          original_title: result.data.original_title || '',
          production_type: result.data.production_type || '',
          premiere_date: result.data.premiere_date || '',
          closing_date: result.data.closing_date || '',
          venue: result.data.venue || '',
          premiere_venue: result.data.premiere_venue || '',
          premiere_hall: result.data.premiere_hall || '',
          city: result.data.city || '',
          country: result.data.country || 'România',
          poster_url: result.data.poster_url || '',
          synopsis: result.data.synopsis || '',
          synopsis_en: result.data.synopsis_en || '',
          program_notes: result.data.program_notes || '',
          internal_notes: result.data.internal_notes || '',
          team_members: result.data.team_members || '',
          director: result.data.director || '',
          writer: result.data.writer || '',
          duration: result.data.duration || '',
          language: result.data.language || '',
          genre: result.data.genre || '',
          cast: result.data.cast || '',
          crew: result.data.crew || '',
          awards: result.data.awards || '',
          age_restriction: result.data.age_restriction || '',
          website: result.data.website || '',
          facebook: result.data.facebook || '',
          instagram: result.data.instagram || '',
          youtube: result.data.youtube || '',          twitter: result.data.twitter || '',
          wikipedia_url: result.data.wikipedia_url || '',
          imdb_url: result.data.imdb_url || '',          trailer_url: result.data.trailer_url || '',
          institution_id: formData.institution_id || '', // Preserve existing institution selection
          works: formData.works || [], // Preserve existing works selection
          isActive: true
        };
        
        // Set form data with mapped values
        setAiSearchResults(result.data);
        setFormData(mappedData);
        
        // Switch to basic tab to show the user the results
        setActiveTab('basic');
        
        console.log('✅ Form data updated with AI results:', mappedData);
      } else {
        console.log('❌ AI Search failed:', result.error || 'No data found');
        setErrors(prev => ({ 
          ...prev, 
          aiSearch: result.error || 'Nu s-au găsit date pentru această producție' 
        }));
        setAiSearchResults(null);
      }
    } catch (error) {
      console.error('❌ AI Search error:', error);
      
      let errorMessage = 'Eroare la căutarea cu AI';
      if (error.message?.includes('not available')) {
        errorMessage = 'Serviciul AI nu este disponibil momentan. Contactați administratorul.';
      } else if (error.message?.includes('timeout') || error.code === 'ECONNABORTED') {
        errorMessage = 'Căutarea a durat prea mult. Încercați din nou.';
      } else if (error.response?.status === 429) {
        errorMessage = 'Prea multe căutări în timp scurt. Încercați din nou în câteva momente.';
      }
      
      setErrors(prev => ({ ...prev, aiSearch: errorMessage }));
      setAiSearchResults(null);
    } finally {
      setIsAiSearching(false);
    }
  };

  const handleClearAiData = () => {
    setAiSearchResults(null);
    setAiSearchQuery('');
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    // Reset form to initial state
    if (production) {
      setFormData({
        title: production.title || production.name_ro || '',
        title_en: production.title_en || production.name_en || '',
        original_title: production.original_title || '',
        production_type: production.production_type || production.type || '',
        premiere_date: production.premiere_date || '',
        closing_date: production.closing_date || '',
        venue: production.venue || production.theater || '',
        premiere_venue: production.premiere_venue || '',
        premiere_hall: production.premiere_hall || '',
        city: production.city || '',
        country: production.country || 'România',
        poster_url: production.poster_url || production.image_url || '',
        synopsis: production.synopsis || production.description || '',
        synopsis_en: production.synopsis_en || production.description_en || '',
        program_notes: production.program_notes || '',
        internal_notes: production.internal_notes || '',
        team_members: production.team_members || '',
        director: production.director || '',
        writer: production.writer || production.playwright || '',
        duration: production.duration || production.runtime || '',
        language: production.language || '',
        genre: production.genre || '',
        cast: production.cast || '',
        crew: production.crew || '',
        awards: production.awards || '',
        age_restriction: production.age_restriction || '',
        website: production.website || '',
        facebook: production.facebook || '',
        instagram: production.instagram || '',
        youtube: production.youtube || '',        twitter: production.twitter || '',
        wikipedia_url: production.wikipedia_url || '',
        imdb_url: production.imdb_url || '',        trailer_url: production.trailer_url || '',
        institution_id: production.institution_id || '',
        works: production.works || [],
        isActive: production.isActive !== undefined ? production.isActive : true
      });
    } else {
      setFormData({
        title: '',
        title_en: '',
        original_title: '',
        production_type: '',
        premiere_date: '',
        closing_date: '',
        venue: '',
        premiere_venue: '',
        premiere_hall: '',
        city: '',
        country: '',
        poster_url: '',
        synopsis: '',
        synopsis_en: '',
        program_notes: '',
        internal_notes: '',
        team_members: '',
        director: '',
        writer: '',
        duration: '',
        language: '',
        genre: '',
        cast: '',
        crew: '',
        awards: '',
        age_restriction: '',
        website: '',
        facebook: '',
        instagram: '',
        youtube: '',        twitter: '',
        wikipedia_url: '',
        imdb_url: '',        trailer_url: '',
        institution_id: '',
        works: [],
        isActive: true
      });
    }
  };

  // Load available institutions based on user role
  const loadInstitutions = useCallback(async () => {
    setLoadingInstitutions(true);
    try {
      const response = await apiAdapter.getInstitutions({ limit: 100 });
      
      if (response.success && response.data) {
        let institutions = response.data;
          // Apply access control based on user role
        const userInstitution = getUserInstitution();
        
        if (isEditor() && userInstitution) {
          // editors can only see their own institution
          institutions = institutions.filter(inst => inst.id === userInstitution);
        }
        
        setAvailableInstitutions(institutions);        // Auto-select institution for new productions if user is editor
        if (!production && isEditor() && institutions.length > 0) {
          const selectedInstitutionId = String(institutions[0].id); // Ensure string consistency
          console.log('🏛️ Auto-selecting institution for editor:', {
            institution: institutions[0],
            id: institutions[0].id,
            idAsString: selectedInstitutionId,
            idType: typeof institutions[0].id
          });
          
          setFormData(prev => ({
            ...prev,
            institution_id: selectedInstitutionId
          }));
          console.log('🏛️ Auto-selected institution for editor:', institutions[0].name, selectedInstitutionId);
        }
        
        console.log('🏛️ Available institutions loaded:', institutions.map(i => ({ 
          id: i.id, 
          name: i.name,
          idType: typeof i.id 
        })));
      }
    } catch (error) {
      console.error('Error loading institutions:', error);
      setAvailableInstitutions([]);
    } finally {
      setLoadingInstitutions(false);
    }
  }, [isEditor, getUserInstitution, production]);
  // Load institutions on component mount
  useEffect(() => {
    loadInstitutions();
  }, [loadInstitutions]);

  // Debug effect to track formData changes, especially institution_id
  useEffect(() => {
    console.log('📊 Form data changed:', {
      institution_id: formData.institution_id,
      title: formData.title,
      production_type: formData.production_type
    });
  }, [formData.institution_id, formData.title, formData.production_type]);  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('🚀 Form submission started');
    console.log('📝 Current form data at submission:', {
      title: formData.title,
      production_type: formData.production_type,
      institution_id: formData.institution_id,
      allFormData: formData
    });
    
    // Debug token information
    try {
      const userData = localStorage.getItem('userData');
      if (userData) {
        const tokenData = JSON.parse(userData);
        console.log('🔐 Token info:', {
          hasToken: !!tokenData.token,
          tokenLength: tokenData.token?.length || 0,
          tokenStart: tokenData.token ? tokenData.token.substring(0, 20) + '...' : 'none'
        });
      } else {
        console.log('❌ No userData found in localStorage');
      }
    } catch (e) {
      console.error('❌ Error reading token from localStorage:', e);
    }
    
    setIsLoading(true);
    setErrors({});
      // Validation
    const validationErrors = {};
    if (!formData.title.trim()) {
      validationErrors.title = 'Titlul este obligatoriu';
    }
    if (!formData.production_type) {
      validationErrors.production_type = 'Tipul spectacolului este obligatoriu';
    }
    if (!formData.premiere_date) {
      validationErrors.premiere_date = 'Data premierei este obligatorie';
    }
    if (!formData.institution_id) {
      console.log('❌ Institution validation failed - current institution_id:', formData.institution_id);
      console.log('🏛️ Available institutions at validation:', availableInstitutions.map(i => ({ id: i.id, name: i.name })));
      validationErrors.institution_id = 'Instituția este obligatorie';
    }
      // Validate dynamic fields
    const dynamicFieldValidation = validateFields();
    if (!dynamicFieldValidation.isValid) {
      Object.assign(validationErrors, dynamicFieldValidation.errors);
    }
    
    if (Object.keys(validationErrors).length > 0) {
      console.log('❌ Validation errors:', validationErrors);
      setErrors(validationErrors);
      setIsLoading(false);      // Switch to the tab with the first error
      if (validationErrors.title || validationErrors.production_type || validationErrors.premiere_date || validationErrors.institution_id) {
        setActiveTab('basic');
      }
      return;
    }      try {
      const submissionData = {
        ...formData,
        dynamicFields: dynamicValues,
        // Add force flag if user chose to proceed with duplicate
        forceDuplicateCreation: proceedWithDuplicate
      };
      
      console.log('✅ Validation passed, calling onSubmit with:', submissionData);
      console.log('🏛️ Institution ID being submitted:', submissionData.institution_id);
      
      if (typeof onSubmit !== 'function') {
        throw new Error('onSubmit function is not defined');
      }
      
      const result = await onSubmit(submissionData);
      console.log('✅ onSubmit completed successfully:', result);
        } catch (error) {
      console.error('❌ Error submitting form:', error);
      
      // Handle duplicate detection errors (HTTP 409)
      if (error.status === 409 && error.data) {
        console.log('🔍 Duplicate detected:', error.data);
        setDuplicateWarning(error.data);
        setShowDuplicateModal(true);
        setIsLoading(false);
        return; // Don't show other errors when duplicate is detected
      }
      
      setErrors({ form: error.message || 'Eroare la salvarea producției' });
    } finally {
      setIsLoading(false);
    }
  };

  // Duplicate detection handlers
  const handleProceedWithDuplicate = () => {
    setProceedWithDuplicate(true);
    setShowDuplicateModal(false);
    setDuplicateWarning(null);
    
    // Automatically resubmit the form with force flag
    setTimeout(() => {
      handleSubmit(new Event('submit', { bubbles: true, cancelable: true }));
    }, 100);
  };
  
  const handleCancelDuplicate = () => {
    setShowDuplicateModal(false);
    setDuplicateWarning(null);
    setProceedWithDuplicate(false);
  };
  
  const handleViewDuplicate = (duplicateId) => {
    // Open the duplicate production in a new tab
    window.open(`/productions/${duplicateId}`, '_blank');
  };

  // Debug log to see what's happening with dynamic fields
  useEffect(() => {
    console.log('🔍 Production Form - Dynamic fields:', {
      fields: dynamicFields,
      fieldsLength: dynamicFields?.length,
      loading: dynamicFieldsLoading,
      entityType: 'production'
    });
  }, [dynamicFields, dynamicFieldsLoading]);
  return (
    <div className="flex flex-col h-[85vh] max-h-[800px]">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">

        {/* AI Search Area */}
        {aiEnabled && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100 mb-4 flex-shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <i className="fas fa-robot text-blue-600"></i>
              <span className="text-xs font-medium text-blue-700">Căutare inteligentă</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text" 
                value={aiSearchQuery}
                onChange={(e) => setAiSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!isAiSearching && aiSearchQuery.trim()) {
                      handleAiSearch();
                    }
                  } else if (e.key === 'Escape') {
                    setAiSearchQuery('');
                  }
                }}
                placeholder="Introduceți titlul producției..." 
                className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                disabled={isAiSearching}
                autoComplete="off"
              />
              <button 
                type="button"
                onClick={handleAiSearch}
                disabled={isAiSearching || !aiSearchQuery.trim()}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1.5"
                title="Căutare cu inteligență artificială"
              >
                {isAiSearching ? (
                  <>
                    <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 818-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Caută</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-search text-xs"></i>
                    <span>Caută</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Introdu titlul producției pentru a căuta automat informații despre aceasta folosind AI.
            </p>
            
            {errors.aiSearch && (
              <div className="mt-2 text-red-600 text-xs flex items-center gap-2">
                <i className="fas fa-exclamation-circle"></i>
                <span>{errors.aiSearch}</span>
              </div>
            )}
            
            {aiSearchResults && !isAiSearching && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-green-700 font-medium mb-1">
                  <i className="fas fa-check-circle"></i>
                  <span>Informații găsite și pre-completate</span>
                </div>
                <div className="text-xs text-gray-600 mb-2">
                  <p>S-au găsit informații despre "{aiSearchResults.title || aiSearchQuery}" și s-au completat automat în formular.</p>
                </div>
                <button
                  type="button"
                  onClick={handleClearAiData}
                  className="text-xs bg-white border border-gray-300 text-gray-700 px-2 py-1 rounded hover:bg-gray-50"
                >
                  <i className="fas fa-times mr-1"></i>
                  Șterge datele
                </button>
              </div>
            )}
          </div>
        )}        {/* Tabs Navigation with Size Toggle */}
        <div className="flex items-center justify-between mb-4">
          <TabsNavigation 
            tabs={tabs} 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
          />
          
          {/* Size Toggle Button */}
          <div className="flex items-center gap-2">
            <SizeToggleButton 
              isLargeSize={isLargeSize}
              onToggle={toggleTextSize}
              className="flex-shrink-0"
            />
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0 max-h-[calc(100vh-300px)]">
          {activeTab === 'basic' && (
            <ProductionBasicInfoTab 
              formData={formData}
              setFormData={setFormData}
              handleChange={handleChange}
              errors={errors}
              productionTypeOptions={productionTypeOptions}
              previewImage={previewImage}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
              handleSwitchToUrl={handleSwitchToUrl}              selectedGalleryImage={selectedGalleryImage}
              availableInstitutions={availableInstitutions}
              loadingInstitutions={loadingInstitutions}
              isLoading={isLoading}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}

          {activeTab === 'description' && (
            <ProductionDescriptionTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}          {activeTab === 'team' && (
            <ProductionTeamTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}

          {activeTab === 'gallery' && (
            <ProductionGalleryTab
              imageGallery={imageGallery}
              selectedGalleryImage={selectedGalleryImage}
              uploadingToGallery={uploadingToGallery}
              galleryUploadProgress={galleryUploadProgress}
              handleGalleryImageUpload={handleGalleryImageUpload}
              handleSelectFromGallery={handleSelectFromGallery}
              handleDeleteFromGallery={handleDeleteFromGallery}
              handleSwitchToUrl={handleSwitchToUrl}
              errors={errors}
              // Image profile props
              formData={formData}
              handleChange={handleChange}
              previewImage={previewImage}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}          {activeTab === 'external' && (
            <ProductionExternalLinksTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}

          {activeTab === 'custom' && dynamicFields.length > 0 && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-4">
              <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
                <i className="fas fa-plus-circle text-gray-500"></i>
                Câmpuri personalizate
              </h3>
              
              {dynamicFieldsLoading ? (
                <div className="text-center py-8">
                  <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
                  <p className="text-gray-600 text-xs">Se încarcă câmpurile...</p>
                </div>
              ) : (
                <DynamicFields 
                  fields={dynamicFields}
                  values={dynamicValues}
                  onChange={setDynamicValues}
                  errors={errors}
                  loading={dynamicFieldsLoading}
                  compact={true}
                />
              )}
            </div>
          )}
        </div>

        {/* Submit Button - Fixed at bottom */}
        <div className="flex justify-end space-x-4 pt-4 border-t bg-gray-50 px-4 py-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors text-sm"
          >
            Anulează
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
          >
            {buttonText}
          </button>
        </div>
      </form>
      
      {/* Duplicate detection modal */}
      {showDuplicateModal && duplicateWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-96 overflow-y-auto">
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-t-lg">
              <div className="flex items-center gap-2">
                <i className="fas fa-exclamation-triangle text-yellow-600"></i>
                <h3 className="text-lg font-medium text-yellow-800">
                  Atenție: Spectacol similar găsit
                </h3>
              </div>
            </div>
            
            <div className="p-6">
              <p className="text-sm text-gray-700 mb-4">
                {duplicateWarning.message}
              </p>
              
              {duplicateWarning.duplicates && duplicateWarning.duplicates.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">
                    Spectacole similare găsite:
                  </h4>
                  <div className="space-y-3">
                    {duplicateWarning.duplicates.map((duplicate, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {duplicate.title || duplicate.name}
                            </p>
                            {duplicate.premiere_date && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-calendar-alt mr-1"></i>
                                Premiera: {duplicate.premiere_date}
                              </p>
                            )}
                            {duplicate.institution_name && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-building mr-1"></i>
                                {duplicate.institution_name}
                              </p>
                            )}
                            {duplicate.director && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-user-tie mr-1"></i>
                                Regizor: {duplicate.director}
                              </p>
                            )}
                            {duplicate.description && (
                              <p className="text-xs text-gray-500 mt-2">
                                {duplicate.description}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => handleViewDuplicate(duplicate.id)}
                            className="ml-3 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                          >
                            Vezi detalii
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {duplicateWarning.suggestion && (
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 mb-4">
                  <p className="text-xs text-blue-700">
                    <i className="fas fa-lightbulb mr-1"></i>
                    <strong>Sugestie:</strong> {duplicateWarning.suggestion}
                  </p>
                </div>
              )}
              
              <p className="text-sm font-medium text-gray-900 mb-4">
                Ce doriți să faceți?
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleCancelDuplicate}
                  className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors text-sm flex items-center justify-center gap-2"
                >
                  <i className="fas fa-arrow-left"></i>
                  Înapoi la formular
                </button>
                <button
                  onClick={handleProceedWithDuplicate}
                  className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors text-sm flex items-center justify-center gap-2"
                >
                  <i className="fas fa-plus-circle"></i>
                  Adaugă oricum spectacolul
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e0 #f7fafc;
        }
        
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f7fafc;
          border-radius: 3px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e0;
          border-radius: 3px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #a0aec0;
        }
        
        textarea.resize-y {
          min-height: 2.5rem;
        }
      `}</style>
    </div>
  );
};

export default ProductionForm;
