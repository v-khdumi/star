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
import ProductionBibliographyTab from './ProductionBibliographyTab';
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
    // ===== ALL FIELDS FROM __production SCHEMA (103 columns) =====
    
    // Basic identification
    id: null,
    title: '',
    title_ro: '',
    title_en: '',
    name_original: '',
    subtitle: '',
    
    // Descriptions
    description: '',
    description_ro: '',
    description_en: '',
    synopsis: '',
    synopsis_ro: '',
    synopsis_en: '',
    program_notes: '',
    internal_notes: '',
    
    // Dates and venues
    premiere_date: '',
    premiere_year: '',
    closing_date: '',
    venue: '',
    premiere_venue: '',
    premiere_hall: '',
    city: '',
    country: '',
      // Production details
    production_type: '',
    genre: '',
    duration: '',
    language: '',
    age_restriction: '',
    season: '',
    acts: '',
    tableaux: '',
    performances_count: '',
    total_performances: '',
    
    // Creative team
    director: '',
    music_composer: '',
    choreographer: '',
    scenographer: '',
    costume_designer: '',
    lighting_designer: '',
    sound_designer: '',
    assistant_director: '',
    dramaturg: '',
    video_designer: '',
    producer: '',
    executive_producer: '',
    team_members: '',
    cast: '',
    
    // Analysis and awards
    awards: '',
    historical_context: '',
    critical_analysis: '',
    production_notes: '',
    bibliography: '',
    bibliography_entries: [],
    
    // Web presence
    website: '',
    facebook: '',
    instagram: '',
    youtube: '',
    wikipedia_url: '',
    imdb_url: '',
    trailer_url: '',
    
    // Media
    poster_url: '',
    image_url: '',
    image: '',
    
    // System fields
    institution_id: '',
    slug: '',
    status: '',
    created_at: '',
    updated_at: '',
    created_by: '',
    updated_by: '',
    is_active: true,
    
    // Work relationship
    work_id: '',
    works: [],
    
    // Production version
    adaptation: '',
    translation: '',
    version: '',
    
    // Business details
    production_company: '',
    financial_info: '',
    sponsors: '',
    budget: '',
    ticket_info: '',
    
    // Technical details
    accessibility_features: '',
    technical_requirements: '',
    stage_dimensions: '',
    
    // Tour information
    tour_dates: '',
    tour_venues: '',
    
    // Collaborations and events
    collaborations: '',
    festivals: '',
    
    // Media and documentation
    media_coverage: '',
    reviews_url: '',
    video_recording_url: '',
    audio_recording_url: '',
    script_available: '',
    costume_sketches_url: '',
    set_design_url: '',
    rehearsal_notes: '',
    
    // Reception and impact
    premiere_reception: '',
    audience_demographics: '',
    educational_programs: '',
    post_show_discussions: '',
    social_impact: '',
    innovation_features: '',
    digitalization_efforts: '',
    archive_materials: ''
  });
  // Production type options
  const productionTypeOptions = [
    { value: 'teatru', label: 'Teatru' },
    { value: 'opera', label: 'Operă' },
    { value: 'balet', label: 'Balet' },
    { value: 'opereta', label: 'Operetă' },
    { value: 'musical', label: 'Musical' },
    { value: 'dans', label: 'Dans' },
    { value: 'concert', label: 'Concert' },
    { value: 'spectacol_coupe', label: 'Spectacol coupé' },
    { value: 'film', label: 'Film' },
    { value: 'altele', label: 'Altele' }
  ];  // Tabs configuration
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-theater-masks' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    { id: 'team', label: 'Echipa', icon: 'fas fa-users' },
    ...(production && production.id ? [
      { id: 'roles', label: 'Roluri specifice', icon: 'fas fa-users-cog' }
    ] : []),
    { id: 'bibliography', label: 'Bibliografie', icon: 'fas fa-book' },
    ...(isAdmin() || isEditor() ? [
      { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },
    ] : []),
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    ...(dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-cog' }
    ] : [])
  ];  // Initialize form data from production (only for EDIT mode)
  useEffect(() => {
    // Only populate form if we're in EDIT mode (production exists and has an id)
    if (production && production.id) {
      setFormData({
        // Map ALL fields from __production schema (103 columns)
        id: production.id,
        title: production.title || '',
        title_ro: production.title_ro || production.name_ro || '',
        title_en: production.title_en || production.name_en || '',
        name_original: production.name_original || production.original_title || '',
        subtitle: production.subtitle || '',
        
        description: production.description || '',
        description_ro: production.description_ro || '',
        description_en: production.description_en || '',
        synopsis: production.synopsis || '',
        synopsis_ro: production.synopsis_ro || '',
        synopsis_en: production.synopsis_en || '',
        program_notes: production.program_notes || '',
        internal_notes: production.internal_notes || '',
        
        premiere_date: production.premiere_date || '',
        premiere_year: production.premiere_year || '',
        closing_date: production.closing_date || '',
        venue: production.venue || production.theater || '',
        premiere_venue: production.premiere_venue || '',
        premiere_hall: production.premiere_hall || '',        city: production.city || '',
        country: production.country || 'România',
        // Use ID if available (from type_id, genre_id, language_id), fallback to name
        production_type: production.type_id || production.production_type || production.type || '',
        genre: production.genre_id || production.genre || '',
        duration: production.duration || production.runtime || '',
        language: production.language_id || production.language || '',
        age_restriction: production.age_restriction || '',
        season: production.season || '',
        acts: production.acts || '',
        tableaux: production.tableaux || '',
        performances_count: production.performances_count || '',
        total_performances: production.total_performances || '',
        
        director: production.director || '',
        music_composer: production.music_composer || '',
        choreographer: production.choreographer || '',
        scenographer: production.scenographer || '',
        costume_designer: production.costume_designer || '',
        lighting_designer: production.lighting_designer || '',
        sound_designer: production.sound_designer || '',
        assistant_director: production.assistant_director || '',
        dramaturg: production.dramaturg || '',
        video_designer: production.video_designer || '',
        producer: production.producer || '',
        executive_producer: production.executive_producer || '',
        team_members: production.team_members || '',
        cast: production.cast || '',
        
        awards: production.awards || '',
        historical_context: production.historical_context || '',
        critical_analysis: production.critical_analysis || '',
        production_notes: production.production_notes || '',
        bibliography: production.bibliography || '',
        bibliography_entries: production.bibliography_entries || [],
        
        website: production.website || '',
        facebook: production.facebook || '',
        instagram: production.instagram || production.instagram_url || '',
        youtube: production.youtube || production.youtube_url || '',
        wikipedia_url: production.wikipedia_url || '',
        imdb_url: production.imdb_url || '',
        trailer_url: production.trailer_url || '',
        
        poster_url: production.poster_url || production.image_url || '',
        image_url: production.image_url || '',
        image: production.image || '',
        
        institution_id: production.institution_id || '',
        slug: production.slug || '',
        status: production.status || '',
        created_at: production.created_at || '',
        updated_at: production.updated_at || '',
        created_by: production.created_by || '',
        updated_by: production.updated_by || '',
        is_active: production.is_active !== undefined ? production.is_active : true,
        
        work_id: production.work_id || '',
        works: production.works || [],
        
        adaptation: production.adaptation || '',
        translation: production.translation || '',
        version: production.version || '',
        
        production_company: production.production_company || '',
        financial_info: production.financial_info || '',
        sponsors: production.sponsors || '',
        budget: production.budget || '',
        ticket_info: production.ticket_info || '',
        
        accessibility_features: production.accessibility_features || '',
        technical_requirements: production.technical_requirements || '',
        stage_dimensions: production.stage_dimensions || '',
        
        tour_dates: production.tour_dates || '',
        tour_venues: production.tour_venues || '',
        
        collaborations: production.collaborations || '',
        festivals: production.festivals || '',
        
        media_coverage: production.media_coverage || '',
        reviews_url: production.reviews_url || '',
        video_recording_url: production.video_recording_url || '',
        audio_recording_url: production.audio_recording_url || '',
        script_available: production.script_available || '',
        costume_sketches_url: production.costume_sketches_url || '',
        set_design_url: production.set_design_url || '',
        rehearsal_notes: production.rehearsal_notes || '',
        
        premiere_reception: production.premiere_reception || '',
        audience_demographics: production.audience_demographics || '',
        educational_programs: production.educational_programs || '',
        post_show_discussions: production.post_show_discussions || '',
        social_impact: production.social_impact || '',
        innovation_features: production.innovation_features || '',
        digitalization_efforts: production.digitalization_efforts || '',
        archive_materials: production.archive_materials || ''
      });

      // Set dynamic field values if available
      if (production.dynamicFields) {
        setDynamicValues(production.dynamicFields);
      }
    }
  }, [production, setDynamicValues]);// OPTIMIZED: Memoized function to check if form has unsaved changes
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
  const handleFormExit = useCallback(() => {    if (checkUnsavedChanges()) {
      const confirmExit = window.confirm('Ești sigur că ieși fără să salvezi?');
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
      
      console.log('🖼️ Loading gallery images for production:', productionId);
      const response = await apiAdapter.get(`/images/gallery/production/${productionId}`);
      
      if (response.success && Array.isArray(response.images)) {
        console.log('✅ Loaded', response.images.length, 'gallery images');
        setImageGallery(response.images);
      } else {
        console.log('⚠️ No images found or invalid response');
        setImageGallery([]);
      }
    } catch (error) {
      console.error('Error loading gallery images:', error);
      setImageGallery([]);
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
        setActiveTab('basic');      } else {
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
        country: production.country || 'Rom�nia',
        poster_url: production.poster_url || production.image_url || '',
        synopsis: production.synopsis || production.description || '',
        synopsis_en: production.synopsis_en || production.description_en || '',
        program_notes: production.program_notes || '',
        internal_notes: production.internal_notes || '',
        team_members: production.team_members || '',        director: production.director || '',
        writer: production.writer || production.playwright || '',
        duration: production.duration || production.runtime || '',
        language: production.language || '',
        genre: production.genre || '',
        acts: production.acts || '',
        tableaux: production.tableaux || '',
        performances_count: production.performances_count || '',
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
          setAvailableInstitutions(institutions);        // Auto-select institution for editors ONLY for NEW productions
        // Do NOT auto-set for existing productions to prevent unwanted institution attachment
        if (isEditor() && institutions.length > 0 && !production) {
          const selectedInstitutionId = String(institutions[0].id);
          
          // Only set institution_id for NEW productions (when production is null)
          console.log('🏛️ Auto-selecting institution for editor (new production only):', selectedInstitutionId);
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
  }, [isEditor, getUserInstitution, production]);// Load related persons for role mapping (only for existing productions)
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
      
      setErrors({ form: error.message || 'Eroare la salvarea productiei' });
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
    <div className="flex flex-col">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      )}
        <form onSubmit={handleSubmit} className="flex flex-col">        {/* AI Search Area */}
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
                placeholder="Introduceți titlul producției..." 
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm shadow-sm hover:border-gray-400 transition-colors"
                disabled={isAiSearching}
                autoComplete="off"
              />              <button 
                type="button"
                onClick={handleAiSearch}
                disabled={isAiSearching || !aiSearchQuery.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-1.5 transition-colors"
                title="Căutare cu inteligență artificială"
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
              Introdu titlul productiei pentru a cauta automat informa?ii despre aceasta folosind AI.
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
                  <p>S-au gasit informa?ii despre "{aiSearchResults.title || aiSearchQuery}" ?i s-au completat automat �n formular.</p>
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
          </div>        )}{/* Tab Content */}
        <div className="flex-1 p-4">
          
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
            />          )}          {activeTab === 'team' && (
            <ProductionTeamTab 
              productionId={production?.id || formData?.id}
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
              readOnlyMode={readOnlyMode}
            />
          )}          {activeTab === 'roles' && production && production.id && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-4">
              <div className="text-center py-4">
                <div className="mb-4">
                  <i className="fas fa-info-circle text-blue-500 text-2xl mb-2"></i>
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">
                    Mapare roluri specifice productiei
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Aici pute?i specifica rolurile exacte pe care le joaca persoanele �n acest spectacol, 
                    diferit de profesiile lor generale.
                  </p>
                </div>
                
                <ProductionRoleMapper
                  productionId={production.id}
                  relatedPersons={relatedPersons}
                  onRolesUpdated={() => {
                    // Callback pentru actualizarea datelor c�nd rolurile se modifica
                    console.log('? Roles updated in ProductionForm');
                    // Re�ncarca persoanele asociate pentru a reflecta noile roluri
                    loadRelatedPersons(production.id);
                  }}
                />
              </div>
            </div>
          )}

          {activeTab === 'gallery' && (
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

          {activeTab === 'bibliography' && (
            <ProductionBibliographyTab 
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
                Campuri personalizate
              </h3>
              
              {dynamicFieldsLoading ? (
                <div className="text-center py-8">
                  <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
                  <p className="text-gray-600 text-xs">Se �ncarca c�mpurile...</p>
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
                  �napoi la formular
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

