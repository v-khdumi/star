import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import aiSettingsService from '../../services/aiSettingsService';
import { useTextSizeToggle } from '../../hooks/useTextSizeToggle';

// Import API client for institutions
import apiAdapter from '../../services/apiAdapter';

// Import AI service
import aiService from '../../services/aiService';

// Import production mapper
import { mapProductionDataToFormFields } from '../../services/productionMapper';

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
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [searchLoading, setSearchLoading] = useState(true);
  const { 
    fields: dynamicFields, 
    values: dynamicValues, 
    setValues: setDynamicValues, 
    validateFields,
    loading: dynamicFieldsLoading 
  } = useDynamicFields('production');
  const { isLargeSize, toggleTextSize, textSizeClass, labelSizeClass } = useTextSizeToggle();// Changed from 'productions' to 'production'

  // Check AI search availability on component mount
  useEffect(() => {
    const checkSearchEnabled = async () => {
      try {
        setSearchLoading(true);
        const enabled = await aiSettingsService.isSearchEnabled();
        setSearchEnabled(enabled);
        console.log('🔍 AI Search status checked:', enabled);
      } catch (error) {
        console.error('❌ Error checking AI Search status:', error);
        setSearchEnabled(false);
      } finally {
        setSearchLoading(false);
      }
    };

    checkSearchEnabled();

    // Listen for AI settings changes
    const handleSearchSettingsChange = () => {
      checkSearchEnabled();
    };

    aiSettingsService.addListener(handleSearchSettingsChange);

    return () => {
      aiSettingsService.removeListener(handleSearchSettingsChange);
    };
  }, []);
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');
    // AI Search state for auto-completion
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  const [renderKey, setRenderKey] = useState(Date.now()); // Force re-render key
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
  const [loadingInstitutions, setLoadingInstitutions] = useState(false);  // Form data state
  const [formData, setFormData] = useState({
    // Basic Information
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
    // Description
    synopsis: '',
    synopsis_en: '',
    description: '',
    description_en: '',
    program_notes: '',
    internal_notes: '',
    // Team & Creative
    team_members: '',
    director: '',
    writer: '',
    author: '',
    composer: '',
    choreographer: '',
    conductor: '',
    scenographer: '',
    costume_designer: '',
    lighting_designer: '',
    sound_designer: '',
    cast: '',
    crew: '',
    // Performance Details
    duration: '',
    duration_minutes: '',
    language: '',
    genre: '',
    age_restriction: '',
    season: '',
    performances_count: '',
    total_performances: '',
    // Critical & Reception
    awards: '',
    critical_reception: '',
    press_coverage: '',
    audience_reception: '',
    historical_context: '',
    critical_analysis: '',
    reception_impact: '',
    // Production Details
    production_notes: '',
    artistic_concept: '',
    technical_requirements: '',
    tour_history: '',
    bibliography: '',
    // External Links
    website: '',
    facebook: '',
    instagram: '',
    youtube: '',
    twitter: '',
    wikipedia_url: '',
    imdb_url: '',
    digital_library_url: '',
    trailer_url: '',
    // System Fields
    institution_id: '',
    works: [],
    isActive: true
  });
  
  // Debug effect to track formData changes in main form
  useEffect(() => {
    console.log('🔧 ProductionForm - FormData state changed:', {
      title: formData.title,
      hasTitle: !!formData.title,
      titleLength: formData.title?.length || 0,
      timestamp: new Date().toLocaleTimeString()
    });
  }, [formData.title]);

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
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },    { id: 'team', label: 'Echipă', icon: 'fas fa-users' },
    { id: 'performance', label: 'Detalii spectacol', icon: 'fas fa-calendar-alt' },
    { id: 'reception', label: 'Recepție & critică', icon: 'fas fa-comments' },
    { id: 'production', label: 'Note de producție', icon: 'fas fa-clipboard' },
    ...(isAdmin() || isEditor() ? [
      { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },    
    ] : []),
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    ...(dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-cog' }
    ] : [])
  ];

  // Initialize form data from production (only for EDIT mode)
  useEffect(() => {
    // Only populate form if we're in EDIT mode (production exists and has an id)
    if (production && production.id) {
      console.log('🔄 Populating form data from existing production:', production.title || production.name_ro);
      setFormData({
        // Basic Information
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
        // Description
        synopsis: production.synopsis || production.description || '',
        synopsis_en: production.synopsis_en || production.description_en || '',
        description: production.description || '',
        description_en: production.description_en || '',
        program_notes: production.program_notes || '',
        internal_notes: production.internal_notes || '',
        // Team & Creative
        team_members: production.team_members || '',
        director: production.director || '',
        writer: production.writer || production.playwright || '',
        author: production.author || '',
        composer: production.composer || '',
        choreographer: production.choreographer || '',
        conductor: production.conductor || '',
        scenographer: production.scenographer || '',
        costume_designer: production.costume_designer || '',
        lighting_designer: production.lighting_designer || '',
        sound_designer: production.sound_designer || '',
        cast: production.cast || '',
        crew: production.crew || '',
        // Performance Details
        duration: production.duration || production.runtime || '',
        duration_minutes: production.duration_minutes || '',
        language: production.language || '',
        genre: production.genre || '',
        age_restriction: production.age_restriction || '',
        season: production.season || '',
        performances_count: production.performances_count || '',
        total_performances: production.total_performances || '',
        // Critical & Reception
        awards: production.awards || '',
        critical_reception: production.critical_reception || '',
        press_coverage: production.press_coverage || '',
        audience_reception: production.audience_reception || '',
        historical_context: production.historical_context || '',
        critical_analysis: production.critical_analysis || '',
        reception_impact: production.reception_impact || '',
        // Production Details
        production_notes: production.production_notes || '',
        artistic_concept: production.artistic_concept || '',
        technical_requirements: production.technical_requirements || '',
        tour_history: production.tour_history || '',
        bibliography: production.bibliography || '',
        // External Links
        website: production.website || '',
        facebook: production.facebook || '',
        instagram: production.instagram || '',
        youtube: production.youtube || '',
        twitter: production.twitter || '',
        wikipedia_url: production.wikipedia_url || '',
        imdb_url: production.imdb_url || '',
        digital_library_url: production.digital_library_url || '',
        trailer_url: production.trailer_url || '',
        // System Fields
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
    console.log('🚀 AI SEARCH BUTTON CLICKED - Function started!', {
      query: aiSearchQuery,
      isSearching: isAiSearching,
      trimmed: aiSearchQuery.trim()
    });
    
    if (!aiSearchQuery.trim()) {
      console.log('❌ AI Search stopped - empty query');
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți un titlu pentru căutare' }));
      return;
    }
    if (isAiSearching) {
      console.log('❌ AI Search stopped - already searching');
      return;
    }
    
    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    try {
      console.log('🔍 Starting AI search for production:', aiSearchQuery);
        const result = await aiService.searchProductionData(aiSearchQuery);
        console.log('🔍 AI Service result structure:', {
        success: result.success,
        hasData: !!result.data,
        dataKeys: result.data ? Object.keys(result.data) : 'NO DATA',
        titleInData: result.data ? result.data.title : 'NO TITLE',
        fullResult: JSON.stringify(result, null, 2)
      });        if (result.success && result.data) {
        console.log('✅ AI Search successful! Raw data received:', {
          title: result.data.title,
          production_type: result.data.production_type,
          director: result.data.director,
          synopsis: result.data.synopsis,
          allDataKeys: Object.keys(result.data),
          fullData: result.data
        });
          // Map the AI response fields to form fields using dedicated mapper
        console.log('🔄 About to map data using productionMapper...');
        const mappedData = mapProductionDataToFormFields(result.data);
        console.log('🔄 Data mapped successfully:', {
          title: mappedData.title,
          synopsis: mappedData.synopsis,
          director: mappedData.director,
          allMappedKeys: Object.keys(mappedData)
        });
        
        // Preserve existing form selections that shouldn't be overridden by AI
        mappedData.institution_id = formData.institution_id || '';
        mappedData.works = formData.works || [];
        mappedData.isActive = true;
          // Set form data with mapped values
        setAiSearchResults(result.data);        console.log('🔄 Setting form data with mappedData:', {
          title: mappedData.title,
          production_type: mappedData.production_type,
          director: mappedData.director,
          allKeys: Object.keys(mappedData)
        });
        console.log('🔄 Current formData before setting:', {
          title: formData.title,
          production_type: formData.production_type,
          director: formData.director,
          allKeys: Object.keys(formData)
        });        // Force a complete state replacement to trigger React re-render
        setFormData(prevData => {
          console.log('🔄 setFormData callback - Previous:', {
            title: prevData.title,
            synopsis: prevData.synopsis,
            production_type: prevData.production_type
          });
          console.log('🔄 setFormData callback - New:', {
            title: mappedData.title,
            synopsis: mappedData.synopsis,
            production_type: mappedData.production_type
          });
          const newData = { ...mappedData };
          console.log('🔄 setFormData callback - Returning new data with keys:', Object.keys(newData).filter(k => newData[k]));
          
          // Force an immediate verification
          setTimeout(() => {
            console.log('🔍 Immediate verification after setState:', {
              titleSet: newData.title,
              synopsisSet: newData.synopsis,
              hasTitle: !!newData.title,
              hasSynopsis: !!newData.synopsis
            });
          }, 10);
          
          return newData;
        });
          // Use setTimeout to ensure state update is processed before logging
        setTimeout(() => {
          console.log('🔄 Form data should be set now. Checking current formData in state...');
          console.log('🔄 Post-update state check:', {
            titleInState: formData.title,
            allFormDataKeys: Object.keys(formData),
            fullFormData: formData
          });
        }, 100);
          // Additional timeout to force component re-render
        setTimeout(() => {
          console.log('🔄 Additional force re-render check');
          // Force a small state update to trigger re-render
          setActiveTab('basic');
          // Update render key to force component re-render
          setRenderKey(Date.now());
        }, 200);
        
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
      production_type: formData.production_type,
      allKeys: Object.keys(formData),
      hasTitle: !!formData.title
    });
  }, [formData.institution_id, formData.title, formData.production_type, formData]);// Handle form submission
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
        {!searchLoading && searchEnabled && (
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
              />              <button 
                type="button"
                onClick={() => {
                  console.log('🔴 BUTTON CLICKED TEST!');
                  handleAiSearch();
                }}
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
        </div>        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0 max-h-[calc(100vh-300px)]">          {activeTab === 'basic' && (
            <ProductionBasicInfoTab 
              key={`basic-${formData.title || 'empty'}-${aiSearchResults ? 'ai' : 'manual'}-${renderKey}`}
              formData={formData}
              setFormData={setFormData}
              handleChange={handleChange}
              errors={errors}
              productionTypeOptions={productionTypeOptions}
              previewImage={previewImage}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
              handleSwitchToUrl={handleSwitchToUrl}
              selectedGalleryImage={selectedGalleryImage}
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
            />          )}

          {activeTab === 'performance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Durata (formate: 2h 30min, 150 min)
                  </label>
                  <input
                    type="text"
                    name="duration"
                    value={formData.duration}
                    onChange={handleChange}
                    placeholder="2h 30min"
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Durata în minute
                  </label>
                  <input
                    type="number"
                    name="duration_minutes"
                    value={formData.duration_minutes}
                    onChange={handleChange}
                    min="0"
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Limba spectacolului
                  </label>
                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleChange}
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  >
                    <option value="">Selectează limba</option>
                    <option value="română">Română</option>
                    <option value="engleză">Engleză</option>
                    <option value="franceză">Franceză</option>
                    <option value="germană">Germană</option>
                    <option value="italiană">Italiană</option>
                    <option value="altele">Altele</option>
                  </select>
                </div>

                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Gen
                  </label>
                  <input
                    type="text"
                    name="genre"
                    value={formData.genre}
                    onChange={handleChange}
                    placeholder="Dramă, Comedie, Tragedie..."
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Restricție de vârstă
                  </label>
                  <select
                    name="age_restriction"
                    value={formData.age_restriction}
                    onChange={handleChange}
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  >
                    <option value="">Fără restricții</option>
                    <option value="3+">3+</option>
                    <option value="7+">7+</option>
                    <option value="12+">12+</option>
                    <option value="15+">15+</option>
                    <option value="18+">18+</option>
                  </select>
                </div>

                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Sezon
                  </label>
                  <input
                    type="text"
                    name="season"
                    value={formData.season}
                    onChange={handleChange}
                    placeholder="2023-2024"
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Număr de reprezentații din sezon
                  </label>
                  <input
                    type="number"
                    name="performances_count"
                    value={formData.performances_count}
                    onChange={handleChange}
                    min="0"
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Total reprezentații
                  </label>
                  <input
                    type="number"
                    name="total_performances"
                    value={formData.total_performances}
                    onChange={handleChange}
                    min="0"
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reception' && (
            <div className="space-y-4">
              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Premii și distincții
                </label>
                <textarea
                  name="awards"
                  value={formData.awards}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Premii câștigate, nominalizări, distincții..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Recepția critică
                </label>
                <textarea
                  name="critical_reception"
                  value={formData.critical_reception}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Recenzii și opinii ale criticilor..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Acoperire media
                </label>
                <textarea
                  name="press_coverage"
                  value={formData.press_coverage}
                  onChange={handleChange}
                  rows={3}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Articole în presă, interviuri, reportaje..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Recepția publicului
                </label>
                <textarea
                  name="audience_reception"
                  value={formData.audience_reception}
                  onChange={handleChange}
                  rows={3}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Reacția publicului, rating-uri, feedback..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Context istoric
                </label>
                <textarea
                  name="historical_context"
                  value={formData.historical_context}
                  onChange={handleChange}
                  rows={3}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Contextul istoric în care a avut loc spectacolul..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Analiză critică
                </label>
                <textarea
                  name="critical_analysis"
                  value={formData.critical_analysis}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Analiză detaliată a spectacolului..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Impact și moștenire
                </label>
                <textarea
                  name="reception_impact"
                  value={formData.reception_impact}
                  onChange={handleChange}
                  rows={3}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Impactul spectacolului asupra teatrului și culturii..."
                />
              </div>
            </div>
          )}

          {activeTab === 'production' && (
            <div className="space-y-4">
              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Note de producție
                </label>
                <textarea
                  name="production_notes"
                  value={formData.production_notes}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Note interne despre producție..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Concept artistic
                </label>
                <textarea
                  name="artistic_concept"
                  value={formData.artistic_concept}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Conceptul artistic al spectacolului..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Cerințe tehnice
                </label>
                <textarea
                  name="technical_requirements"
                  value={formData.technical_requirements}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Cerințe de scenă, lumini, sunet, costume..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Istoric turnee
                </label>
                <textarea
                  name="tour_history"
                  value={formData.tour_history}
                  onChange={handleChange}
                  rows={3}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Orașele și sălile unde a fost prezentat spectacolul..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Bibliografie
                </label>
                <textarea
                  name="bibliography"
                  value={formData.bibliography}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Surse bibliografice, materiale de referință..."
                />
              </div>
            </div>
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

