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
import UnifiedGallery from '../galleries/UnifiedGallery';
import ProductionExternalLinksTab from './ProductionExternalLinksTab';
import ProductionRoleMapper from './ProductionRoleMapper';
import DynamicFields from '../common/DynamicFields';
import SizeToggleButton from '../common/SizeToggleButton';

const ProductionForm = ({ 
  production = null, 
  editMode = false, 
  readOnlyMode = false,
  showSubmitButton = true,
  onSubmit = null, 
  onCancel,
  onRequestClose, // New prop for handling close requests with confirmation
  buttonText = 'Salveaza',
  isFullPage = false
}) => {
  console.log('?? ProductionForm component rendered with props:', { 
    onSubmit, 
    production, 
    editMode, 
    readOnlyMode,
    hasOnSubmit: !!onSubmit,
    onSubmitType: typeof onSubmit
  });

  const { isAdmin, isEditor, getUserInstitution } = useAuth();
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [searchLoading, setSearchLoading] = useState(true);
  const { 
    fields: dynamicFields, 
    values: dynamicValues, 
    setValues: setDynamicValues, 
    validateFields,
    loading: dynamicFieldsLoading   } = useDynamicFields('production');
  const { isLargeSize, toggleTextSize, textSizeClass, labelSizeClass } = useTextSizeToggle();// Changed from 'productions' to 'production'
  // Form change tracking
  // (removed unused state variables)

  // Check AI search availability on component mount
  useEffect(() => {
    const checkSearchEnabled = async () => {
      try {
        setSearchLoading(true);
        const enabled = await aiSettingsService.isSearchEnabled();
        setSearchEnabled(enabled);
        console.log('?? AI Search status checked:', enabled);
      } catch (error) {
        console.error('? Error checking AI Search status:', error);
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
  // No forced re-render needed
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
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');  // Institution selection state
  const [availableInstitutions, setAvailableInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(false);

  // Related persons state for role mapping
  const [relatedPersons, setRelatedPersons] = useState([]);// Form data state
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

  // Production type options
  const productionTypeOptions = [
    { value: 'teatru', label: 'Teatru' },
    { value: 'opera', label: 'Opera' },
    { value: 'balet', label: 'Balet' },
    { value: 'opereta', label: 'Opereta' },
    { value: 'musical', label: 'Musical' },
    { value: 'dans', label: 'Dans' },
    { value: 'concert', label: 'Concert' },
    { value: 'spectacol_coupe', label: 'Spectacol coupé' },
    { value: 'film', label: 'Film' },
    { value: 'altele', label: 'Altele' }
  ];  // Tabs configuration
  const tabs = [
    { id: 'basic', label: 'Informa?ii de baza', icon: 'fas fa-theater-masks' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },    { id: 'team', label: 'Echipa', icon: 'fas fa-users' },
    { id: 'performance', label: 'Detalii spectacol', icon: 'fas fa-calendar-alt' },
    ...(production && production.id ? [
      { id: 'roles', label: 'Roluri specifice', icon: 'fas fa-users-cog' }
    ] : []),
    { id: 'reception', label: 'Recep?ie & critica', icon: 'fas fa-comments' },
    { id: 'production', label: 'Note de produc?ie', icon: 'fas fa-clipboard' },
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
      });      // Set dynamic field values if available
      if (production.dynamicFields) {
        setDynamicValues(production.dynamicFields);
      }      // Set dynamic field values if available
      if (production.dynamicFields) {
        setDynamicValues(production.dynamicFields);
      }
    }
  }, [production, setDynamicValues]); // Keep required dependencies  // OPTIMIZED: Memoized function to check if form has unsaved changes
  const checkUnsavedChanges = useCallback(() => {
    // For edit mode, check if current form differs from original production
    if (production && production.id) {
      const currentTitle = formData.title.trim();
      const currentType = formData.production_type;
      const currentDate = formData.premiere_date;
      const currentSynopsis = formData.synopsis.trim();
      const currentDirector = formData.director.trim();
      const currentVenue = formData.venue.trim();
      
      const originalTitle = (production.title || production.name_ro || '').trim();
      const originalType = production.production_type || production.type || '';
      const originalDate = production.premiere_date || '';
      const originalSynopsis = (production.synopsis || production.description || '').trim();
      const originalDirector = (production.director || '').trim();
      const originalVenue = (production.venue || production.theater || '').trim();
      
      return (currentTitle !== originalTitle ||
              currentType !== originalType ||
              currentDate !== originalDate ||
              currentSynopsis !== originalSynopsis ||
              currentDirector !== originalDirector ||
              currentVenue !== originalVenue);
    } else {
      // For new productions, check if any field has been filled
      return (formData.title.trim() !== '' ||
              formData.production_type !== '' ||
              formData.premiere_date !== '' ||
              formData.synopsis.trim() !== '' ||
              formData.director.trim() !== '' ||
              formData.venue.trim() !== '');
    }
  }, [formData, production]);  // Function to handle form exit with confirmation
  const handleFormExit = useCallback(() => {
    if (checkUnsavedChanges()) {
      const confirmExit = window.confirm('E?ti sigur ca ie?i fara sa salvezi?');
      if (confirmExit) {
        if (onCancel) {
          onCancel();
        } else if (onRequestClose) {
          onRequestClose();
        } else {
          window.history.back();
        }
      }
      // If user doesn't confirm, do nothing (stay in form)
    } else {
      // No unsaved changes, close immediately
      if (onCancel) {
        onCancel();
      } else if (onRequestClose) {
        onRequestClose();
      } else {
        window.history.back();
      }
    }
  }, [checkUnsavedChanges, onCancel, onRequestClose]);

  // Expose the exit handler for the parent component's X button
  useEffect(() => {
    // Store the exit handler globally so the X button can access it
    window.productionFormExitHandler = handleFormExit;
    
    return () => {
      // Cleanup when component unmounts
      window.productionFormExitHandler = null;
    };
  }, [handleFormExit]);  // Handle form field changes - OPTIMIZED: Memoized with useCallback
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    setFormData(prev => ({ 
      ...prev, 
      [name]: newValue
    }));
    
    setErrors(prev => {
      if (prev[name]) {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      }
      return prev;
    });
  }, []);

  // Gallery management functions - now handled by UnifiedGallery
  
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
  }, [production, loadGalleryImages]);  // AI Search functionality for auto-completion with form pre-population
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduce?i un titlu pentru cautare' }));
      return;
    }
    if (isAiSearching) {
      return;
    }
    
    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    try {
      const result = await aiService.searchProductionData(aiSearchQuery);
      
      if (result.success && result.data) {
        // Map the AI response fields to form fields using dedicated mapper
        const mappedData = mapProductionDataToFormFields(result.data);
        
        // Preserve existing form selections that shouldn't be overridden by AI
        mappedData.institution_id = formData.institution_id || '';
        mappedData.works = formData.works || [];
        mappedData.isActive = true;
        
        // Set form data with mapped values
        setAiSearchResults(result.data);
        setFormData(mappedData);
        
        // Switch to basic tab to show the user the results
        setActiveTab('basic');
      } else {
        setErrors(prev => ({ 
          ...prev, 
          aiSearch: result.error || 'Nu s-au gasit date pentru aceasta produc?ie' 
        }));
        setAiSearchResults(null);
      }
    } catch (error) {
      console.error('? AI Search error:', error);
      
      let errorMessage = 'Eroare la cautarea cu AI';
      if (error.message?.includes('not available')) {
        errorMessage = 'Serviciul AI nu este disponibil momentan. Contacta?i administratorul.';
      } else if (error.message?.includes('timeout') || error.code === 'ECONNABORTED') {
        errorMessage = 'Cautarea a durat prea mult. Încerca?i din nou.';
      } else if (error.response?.status === 429) {
        errorMessage = 'Prea multe cautari în timp scurt. Încerca?i din nou în câteva momente.';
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
          const selectedInstitutionId = String(institutions[0].id);
          setFormData(prev => ({
            ...prev,
            institution_id: selectedInstitutionId
          }));
        }
      }
    } catch (error) {
      console.error('Error loading institutions:', error);
      setAvailableInstitutions([]);
    } finally {
      setLoadingInstitutions(false);
    }
  }, [isEditor, getUserInstitution, production]);  // Load related persons for role mapping (only for existing productions)
  const loadRelatedPersons = useCallback(async (productionId) => {
    if (!productionId) return;
    
    try {
      const personsResponse = await apiAdapter.get(`/productions/${productionId}/persons`);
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
      console.log('? ProductionForm: Related persons loaded for role mapping:', persons.length, '->', uniquePersons.length);
    } catch (error) {
      console.warn('Could not load related persons for role mapping:', error);
      setRelatedPersons([]);
    }
  }, []);

  // Load institutions on component mount
  useEffect(() => {
    loadInstitutions();
  }, [loadInstitutions]);

  // Load related persons when production changes (only for existing productions)
  useEffect(() => {
    if (production && production.id) {
      loadRelatedPersons(production.id);
    }
  }, [production, loadRelatedPersons]);
  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // CRITICAL FIX: Prevent multiple submissions with enhanced protection
    if (isLoading) {
      console.log('?? Form is already submitting, ignoring duplicate submission');
      return;
    }
    
    // Set loading state IMMEDIATELY to prevent race conditions
    setIsLoading(true);
    
    // Enhanced debugging for onSubmit function
    console.log('?? handleSubmit called - detailed onSubmit analysis:', {
      onSubmit,
      typeofOnSubmit: typeof onSubmit,
      isFunction: typeof onSubmit === 'function',
      truthyCheck: !!onSubmit,
      constructorName: onSubmit?.constructor?.name
    });
    
    // Validate onSubmit function exists and is callable
    if (!onSubmit) {
      console.error('? onSubmit is null or undefined');
      setErrors({ form: 'Func?ia de salvare nu este disponibila. Contacta?i administratorul.' });
      setIsLoading(false);
      return;
    } else if (typeof onSubmit !== 'function') {
      console.error('? onSubmit is not a function, received:', typeof onSubmit, onSubmit);
      setErrors({ form: 'Func?ia de salvare este invalida. Contacta?i administratorul.' });
      setIsLoading(false);
      return;
    } else {
      console.log('? onSubmit validation passed');
    }
    setErrors({});
    
    // Validation
    const validationErrors = {};
    if (!formData.title.trim()) {
      validationErrors.title = 'Titlul este obligatoriu';
    }    if (!formData.production_type) {
      validationErrors.production_type = 'Tipul spectacolului este obligatoriu';
    }
    if (!formData.institution_id) {
      validationErrors.institution_id = 'Institu?ia este obligatorie';
    }
      // Validate dynamic fields
    const dynamicFieldValidation = validateFields();
    if (!dynamicFieldValidation.isValid) {
      Object.assign(validationErrors, dynamicFieldValidation.errors);
    }
    
    if (Object.keys(validationErrors).length > 0) {
      console.log('? Validation errors:', validationErrors);
      setErrors(validationErrors);
      setIsLoading(false);      // Switch to the tab with the first error
      if (validationErrors.title || validationErrors.production_type || validationErrors.premiere_date || validationErrors.institution_id) {
        setActiveTab('basic');
      }
      return;    }    try {
      const submissionData = {
        ...formData,
        dynamicFields: dynamicValues,
        // Add force flag if user chose to proceed with duplicate
        forceDuplicateCreation: proceedWithDuplicate
      };      console.log('? Validation passed, submitting data:', {
        title: submissionData.title,
        type: submissionData.production_type,
        institution_id: submissionData.institution_id,
        hasDynamicFields: !!submissionData.dynamicFields
      });
      
      // Call onSubmit function (already validated earlier)
      console.log('?? Calling onSubmit function...');
      const result = await onSubmit(submissionData);
      console.log('? Production saved successfully:', result);
    } catch (error) {
      console.error('? Error submitting form:', error);
      
      // Handle duplicate detection errors (HTTP 409)
      if (error.status === 409 && error.data) {
        console.log('?? Duplicate detected:', error.data);
        setDuplicateWarning(error.data);
        setShowDuplicateModal(true);
        setIsLoading(false);
        return; // Don't show other errors when duplicate is detected
      }
      
      setErrors({ form: error.message || 'Eroare la salvarea produc?iei' });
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
  
  return (
    <div className="flex flex-col h-[90vh] max-h-[900px]">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      )}
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">        {/* AI Search Area */}
        {!searchLoading && searchEnabled && !readOnlyMode && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100 mb-4 flex-shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <i className="fas fa-robot text-blue-600"></i>
              <span className="text-xs font-medium text-blue-700">Cautare inteligenta</span>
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
                placeholder="Introduce?i titlul produc?iei..." 
                className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                disabled={isAiSearching}
                autoComplete="off"
              />              <button 
                type="button"
                onClick={handleAiSearch}
                disabled={isAiSearching || !aiSearchQuery.trim()}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1.5"
                title="Cautare cu inteligen?a artificiala"
              >
                {isAiSearching ? (
                  <>
                    <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 818-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Cauta</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-search text-xs"></i>
                    <span>Cauta</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Introdu titlul produc?iei pentru a cauta automat informa?ii despre aceasta folosind AI.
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
                  <span>Informa?ii gasite ?i pre-completate</span>
                </div>
                <div className="text-xs text-gray-600 mb-2">
                  <p>S-au gasit informa?ii despre "{aiSearchResults.title || aiSearchQuery}" ?i s-au completat automat în formular.</p>
                </div>
                <button
                  type="button"
                  onClick={handleClearAiData}
                  className="text-xs bg-white border border-gray-300 text-gray-700 px-2 py-1 rounded hover:bg-gray-50"
                >
                  <i className="fas fa-times mr-1"></i>
                  ?terge datele
                </button>
              </div>
            )}
          </div>
        )}        {/* Tabs Navigation with Size Toggle - Only in edit mode */}
        {!readOnlyMode && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <TabsNavigation 
                tabs={tabs} 
                activeTab={activeTab} 
                setActiveTab={setActiveTab} 
              />
            </div>
            
            {/* Size Toggle Button */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <SizeToggleButton 
                isLargeSize={isLargeSize}
                onToggle={toggleTextSize}
                className="flex-shrink-0"
              />
            </div>
          </div>
        )}

        {/* In read-only mode, show size toggle at top */}
        {readOnlyMode && (
          <div className="flex justify-end mb-4">
            <SizeToggleButton 
              isLargeSize={isLargeSize}
              onToggle={toggleTextSize}
              className="flex-shrink-0"
            />
          </div>
        )}{/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0 max-h-[calc(100vh-300px)]">
          
          {/* Read-only Header - Beautiful header with image and title */}
          {readOnlyMode && (
            <div className="mb-8 -mx-4 -mt-4">
              <div className="relative">
                <div className="relative h-24 sm:h-32 rounded-t-lg" style={{background: 'rgb(44, 82, 130)'}}>
                  <div className="absolute inset-0 opacity-20 rounded-t-lg" style={{
                    backgroundImage: 'url("/assets/images/pattern.png")', 
                    backgroundRepeat: 'repeat', 
                    backgroundSize: '120px'
                  }}></div>
                  
                  {/* Production Image */}
                  <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">
                    <img 
                      src={formData.poster_url || '/images/profile-placeholder.jpg'} 
                      alt={`Afi? pentru ${formData.title || 'Spectacol'}`}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200 cursor-pointer"
                      onError={(e) => { 
                        e.target.src = '/images/profile-placeholder.jpg';
                      }}
                    />
                  </div>
                  
                  {/* Production Title */}
                  <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
                    <h1 className="text-lg sm:text-xl font-bold truncate">
                      {formData.title || 'Spectacol fara titlu'}
                    </h1>
                    {formData.original_title && formData.original_title !== formData.title && (
                      <p className="text-sm opacity-90 truncate mt-1">
                        {formData.original_title}
                      </p>
                    )}
                  </div>
                </div>
                
                {/* Spacer for the overlapping image */}
                <div className="mt-20 sm:mt-24"></div>
              </div>
            </div>
          )}
            {/* In read-only mode, show all sections */}
          {activeTab === 'basic' && (            <ProductionBasicInfoTab 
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
            />
          )}          {activeTab === 'roles' && production && production.id && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-4">
              <div className="text-center py-4">
                <div className="mb-4">
                  <i className="fas fa-info-circle text-blue-500 text-2xl mb-2"></i>
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">
                    Mapare roluri specifice produc?iei
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Aici pute?i specifica rolurile exacte pe care le joaca persoanele în acest spectacol, 
                    diferit de profesiile lor generale.
                  </p>
                </div>
                
                <ProductionRoleMapper
                  productionId={production.id}
                  relatedPersons={relatedPersons}
                  onRolesUpdated={() => {
                    // Callback pentru actualizarea datelor când rolurile se modifica
                    console.log('? Roles updated in ProductionForm');
                    // Reîncarca persoanele asociate pentru a reflecta noile roluri
                    loadRelatedPersons(production.id);
                  }}
                />
              </div>
            </div>
          )}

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
                    <option value="">Selecteaza limba</option>
                    <option value="româna">Româna</option>
                    <option value="engleza">Engleza</option>
                    <option value="franceza">Franceza</option>
                    <option value="germana">Germana</option>
                    <option value="italiana">Italiana</option>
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
                    placeholder="Drama, Comedie, Tragedie..."
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                    Restric?ie de vârsta
                  </label>
                  <select
                    name="age_restriction"
                    value={formData.age_restriction}
                    onChange={handleChange}
                    className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 ${textSizeClass}`}
                  >
                    <option value="">Fara restric?ii</option>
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
                    Numar de reprezenta?ii din sezon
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
                    Total reprezenta?ii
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
                  Premii ?i distinc?ii
                </label>
                <textarea
                  name="awards"
                  value={formData.awards}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Premii câ?tigate, nominalizari, distinc?ii..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Recep?ia critica
                </label>
                <textarea
                  name="critical_reception"
                  value={formData.critical_reception}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Recenzii ?i opinii ale criticilor..."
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
                  placeholder="Articole în presa, interviuri, reportaje..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Recep?ia publicului
                </label>
                <textarea
                  name="audience_reception"
                  value={formData.audience_reception}
                  onChange={handleChange}
                  rows={3}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Reac?ia publicului, rating-uri, feedback..."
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
                  Analiza critica
                </label>
                <textarea
                  name="critical_analysis"
                  value={formData.critical_analysis}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Analiza detaliata a spectacolului..."
                />
              </div>

              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Impact ?i mo?tenire
                </label>
                <textarea
                  name="reception_impact"
                  value={formData.reception_impact}
                  onChange={handleChange}
                  rows={3}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Impactul spectacolului asupra teatrului ?i culturii..."
                />
              </div>
            </div>
          )}

          {activeTab === 'production' && (
            <div className="space-y-4">
              <div>
                <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                  Note de produc?ie
                </label>
                <textarea
                  name="production_notes"
                  value={formData.production_notes}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Note interne despre produc?ie..."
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
                  Cerin?e tehnice
                </label>
                <textarea
                  name="technical_requirements"
                  value={formData.technical_requirements}
                  onChange={handleChange}
                  rows={4}
                  className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-y ${textSizeClass}`}
                  placeholder="Cerin?e de scena, lumini, sunet, costume..."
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
                  placeholder="Ora?ele ?i salile unde a fost prezentat spectacolul..."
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
                  placeholder="Surse bibliografice, materiale de referin?a..."
                />
              </div>
            </div>
          )}          {activeTab === 'gallery' && (
            <UnifiedGallery
              entityType="production"
              entityId={production?.id}
              gallery={imageGallery}
              onGalleryUpdate={setImageGallery}
              formMode={true}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
              selectedGalleryImage={selectedGalleryImage}
              handleSelectFromGallery={handleSelectFromGallery}
              handleSwitchToUrl={handleSwitchToUrl}
              previewImage={previewImage}
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
              showTitle={false}
              showExtended={false}
              showManagement="auto"
            />
          )}{activeTab === 'external' && (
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
              <h3 className="text-xs font-medium text-gray-700 flex items-start gap-1">
                <i className="fas fa-plus-circle text-gray-500"></i>
                Câmpuri personalizate
              </h3>
              
              {dynamicFieldsLoading ? (
                <div className="text-center py-8">
                  <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
                  <p className="text-gray-600 text-xs">Se încarca câmpurile...</p>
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
        </div>        {/* Submit Button - Fixed at bottom */}
        <div className="flex justify-end space-x-4 pt-4 border-t bg-gray-50 px-4 py-3 flex-shrink-0">          <button
            type="button"
            onClick={handleFormExit}
            className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors text-sm"
          >
            Anuleaza
          </button>          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Se salveaza...</span>
              </>
            ) : (
              <span>{buttonText}</span>
            )}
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
                  Aten?ie: Spectacol similar gasit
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
                    Spectacole similare gasite:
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
                Ce dori?i sa face?i?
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
                  Adauga oricum spectacolul
                </button>
              </div>
            </div>
          </div>        </div>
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
        
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        
        textarea.resize-y {
          min-height: 2.5rem;
        }
        
        /* Responsive tabs improvements */
        @media (max-width: 640px) {
          .tabs-container {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }
          
          .tabs-container::-webkit-scrollbar {
            display: none;
          }
        }
      `}</style>
    </div>
  );
};

export default ProductionForm;

