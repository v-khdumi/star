import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useContentAccess } from '../../services/contentAccessService';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import { useTextSizeToggle } from '../../hooks/useTextSizeToggle';
import aiSettingsService from '../../services/aiSettingsService';

// Import API adapter - same as ProductionForm
import apiAdapter from '../../services/apiAdapter';

// Import form components
import FormInput from '../form/FormInput';
import DynamicFields from '../common/DynamicFields';
import SearchableSelect from '../common/SearchableSelect';

// Import new component files
import TabsNavigation from './TabsNavigation';
import BasicInfoTab from './BasicInfoTab';
import DescriptionTab from './DescriptionTab';
import ExternalLinksTab from './ExternalLinksTab';
import PersonNameVariantsTab from './PersonNameVariantsTab';
import UnifiedGallery from '../galleries/UnifiedGallery';
import SizeToggleButton from '../common/SizeToggleButton';

const PersonForm = ({ 
  person = null, 
  editMode = false, 
  initialData = null, 
  onSubmit, 
  onCancel,
  buttonText = 'Salvează' 
}) => {
  const { isAdmin, isEditor, getUserInstitution } = useAuth();
  const { getAvailableInstitutions, getDefaultInstitution, addUserContext } = useContentAccess();
  const [searchEnabled, setSearchEnabled] = useState(false);  const { 
    fields: dynamicFields, 
    values: dynamicValues, 
    setValues: setDynamicValues, 
    loading: fieldsLoading, 
    validateDynamicFields 
  } = useDynamicFields('person');
  const { textSizeClass, labelSizeClass, isLargeSize, toggleTextSize } = useTextSizeToggle();
  // Check AI search availability on component mount
  useEffect(() => {
    const checkSearchEnabled = async () => {
      try {
        const enabled = await aiSettingsService.isSearchEnabled();
        setSearchEnabled(enabled);
        console.log('🔍 AI Search status checked:', enabled);
      } catch (error) {
        console.error('❌ Error checking AI Search status:', error);
        setSearchEnabled(false);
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
  // Tabs configuration - Include dynamic fields tab if there are custom fields
  // Note: Videos functionality is integrated in Gallery tab
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-user' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    ...(isAdmin() || isEditor() ? [
      { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },    ] : []),
    { id: 'variants', label: 'Variante nume', icon: 'fas fa-id-card' },
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    ...(dynamicFields && dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-plus-circle' }
    ] : [])
  ];// **NEW**: Gallery management state
  const [imageGallery, setImageGallery] = useState([]);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [imageSourceType, setImageSourceType] = useState('url'); // 'url' or 'gallery'
  
  // **NEW**: Institution management state
  const [availableInstitutions, setAvailableInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(true);

  // State for dynamic form validation errors
  const [dynamicFieldsErrors, setDynamicFieldsErrors] = useState({});  const [formData, setFormData] = useState({
    // ===== ALL FIELDS FROM __person SCHEMA (64 columns) =====
    
    // Basic identification
    id: null,
    code: '',
    name: '',
    name_ro: '',
    name_en: '',
    first_name: '',
    last_name: '',
    full_name: '',
    other_names: '',
    birth_name: '',
    stage_name: '',
    
    // Dates and places
    dates: '',
    birth_date: '',
    death_date: '',
    birth_year: '',
    death_year: '',
    birth_place: '',
    death_place: '',
    
    // Professional info
    qualifier: '',
    qualification: '',
    profession: '',
    specialization: '',
    role: '',
    cast_role: '',
      // Personal info
    sex: '',
    gender: '',
    nationality: '',
    country_id: '',
    countries_of_activity: [], // FIXED: Must be array, not string
    
    // Biographies and descriptions
    biography: '',
    biography_ro: '',
    biography_en: '',
    short_biography: '',
    description: '',
    description_en: '',
    notes: '',
    notes_ro: '',
    notes_en: '',
    internal_notes: '',
    
    // Career details
    awards: '',
    education: '',
    career_highlights: '',
    achievements: '',
    bibliography: '',
    artistic_style: '',
    influences: '',
    
    // Media
    image_url: '',
    
    // External links
    wikipedia_url: '',
    imdb_url: '',
    cinemagia_url: '',
    digital_library_url: '',
    website: '',
    facebook: '',
    instagram: '',
    twitter: '',
    
    // System fields
    actor: false,
    institution_id: '',
    last_edit_user_id: '',
    last_edit_date: '',
    slug: '',
    status: '',
    created_at: '',
    updated_at: '',
    
    // Gallery fields (frontend only - for UI state)
    imageSourceType: 'url', // 'url' or 'gallery'
    selectedGalleryImageId: null,
    profileImageFromGallery: null
    // Dynamic fields will be added here via useEffect
  });

  // URL formatting functions
  const formatWikipediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    
    // Handle case where only page name is provided
    let pageName = url;
    if (pageName.includes('wikipedia.org/wiki/')) {
      pageName = pageName.split('wikipedia.org/wiki/')[1];
    }
    
    // Clean and format the page name
    pageName = pageName
      .replace(/\s+/g, '_')           // Replace spaces with underscores
      .replace(/[^\w\u0080-\uFFFF_.-]/g, '') // Remove invalid characters, keep Unicode
      .replace(/_+/g, '_');           // Remove duplicate underscores
    
    return `https://ro.wikipedia.org/wiki/${pageName}`;
  };
  
  const formatImdbUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    
    // Handle case where only the ID is provided
    let imdbId = url;
    if (imdbId.includes('imdb.com/name/')) {
      imdbId = imdbId.split('imdb.com/name/')[1];
    }
    
    // Clean the ID
    imdbId = imdbId.replace(/[^\w]/g, '');
    
    return `https://www.imdb.com/name/${imdbId}`;
  };
  
  const formatCinemagiaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    
    // Handle case where only the profile path is provided
    let profilePath = url;
    if (profilePath.includes('cinemagia.ro/actor/')) {
      profilePath = profilePath.split('cinemagia.ro/actor/')[1];
    }
    
    return `https://www.cinemagia.ro/actor/${profilePath}`;
  };

  // **NEW**: Select image from gallery as profile image
  const handleSelectFromGallery = (galleryImage) => {
    if (!isAdmin() && !isEditor()) return;
    setSelectedGalleryImage(galleryImage);
    setFormData(prev => ({
      ...prev,      imageSourceType: 'gallery',
      selectedGalleryImageId: galleryImage.id,
      profileImageFromGallery: galleryImage.url,
      image_url: galleryImage.url // Update the actual image_url field
    }));
    setPreviewImage(galleryImage.url);
    setImageSourceType('gallery');
  };

  // **NEW**: Switch to URL input mode
  const handleSwitchToUrl = () => {
    setImageSourceType('url');
    setSelectedGalleryImage(null);
    setFormData(prev => ({
      ...prev,
      imageSourceType: 'url',
      selectedGalleryImageId: null,
      profileImageFromGallery: null
    }));  };  // **NEW**: Load existing gallery images - OPTIMIZED: Memoized to prevent re-creation
  const loadGalleryImages = useCallback(async (personId) => {
    if (!personId) return;

    try {
      const response = await apiClient.get(`/images/gallery/person/${personId}`);
      if (response.data.success) {
        setImageGallery(response.data.images || []);
      }
    } catch (error) {
      console.error('❌ Failed to load gallery images:', error);
    }
  }, []);
  // State for person variants (from person_variants table)
  const [personVariants, setPersonVariants] = useState([]);
  const [newVariant, setNewVariant] = useState({ firstName: '', lastName: '', variantType: 'alias' });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Duplicate detection state
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [proceedWithDuplicate, setProceedWithDuplicate] = useState(false);  const [countryOptions, setCountryOptions] = useState([]);
  const [newCountry, setNewCountry] = useState('');
  
  // AI Search state for auto-completion
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');
  
  // Profession options
  const [professionOptions, setProfessionOptions] = useState([
    'Actor', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
    'Compozitor', 'Director', 'Critic', 'Producător', 'Scenograf sunet',
    'Scenograf lumini', 'Traducător', 'Profesor', 'Critic theatrical', 'Altele'
  ]);
  
  // Qualification options - Add this state
  const [qualificationOptions, setQualificationOptions] = useState([
    'Actor principal', 'Actor secundar', 'Regizor principal', 'Regizor asistent',
    'Dramaturg', 'Scenograf', 'Coregraf', 'Compozitor', 'Director artistic',
    'Director executiv', 'Critic theatrical', 'Professor', 'Altele'
  ]);
  
  // Variant type options
  const variantTypeOptions = [
    { value: 'alias', label: 'Alias' },
    { value: 'stage_name', label: 'Nume de scenă' },
    { value: 'maiden_name', label: 'Nume de fată' },
    { value: 'previous_name', label: 'Nume anterior' },
    { value: 'transliteration', label: 'Transliterație' },
    { value: 'other', label: 'Altele' },
  ];
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {        // Load institutions with access control - SAME AS ProductionForm
        setLoadingInstitutions(true);
        console.log('🏛️ PersonForm - Starting to load institutions using apiAdapter...');
        
        try {
          // Use same method as ProductionForm
          const institutionsResponse = await apiAdapter.getInstitutions({ limit: 100 });
          console.log('🏛️ PersonForm - Raw institutions response from apiAdapter:', institutionsResponse);
          
          if (institutionsResponse.success && institutionsResponse.data) {
            let allInstitutions = institutionsResponse.data;
            console.log('🏛️ PersonForm - Institutions from apiAdapter:', allInstitutions);
            
            // Apply access control based on user role - same as ProductionForm
            const userInstitution = getUserInstitution();
            
            if (isEditor() && userInstitution) {
              // editors can only see their own institution
              allInstitutions = allInstitutions.filter(inst => inst.id === userInstitution);
              console.log('🏛️ PersonForm - Filtered institutions for editor:', allInstitutions);
            }
            
            setAvailableInstitutions(allInstitutions);
            
            // Set default institution for new persons if user is editor - same logic as ProductionForm
            if (!person && isEditor() && allInstitutions.length > 0) {
              const selectedInstitutionId = String(allInstitutions[0].id); // Ensure string consistency
              console.log('🏛️ PersonForm - Auto-selecting institution for editor:', {
                institution: allInstitutions[0],
                id: allInstitutions[0].id,
                idAsString: selectedInstitutionId,
                idType: typeof allInstitutions[0].id
              });
              
              setFormData(prev => ({
                ...prev,
                institution_id: selectedInstitutionId
              }));
              console.log('🏛️ PersonForm - Auto-selected institution for editor:', allInstitutions[0].name, selectedInstitutionId);
            }
            
            console.log('🏛️ PersonForm - Available institutions loaded:', allInstitutions.map(i => ({ 
              id: i.id, 
              name: i.name,
              idType: typeof i.id 
            })));
          } else {
            console.warn('⚠️ PersonForm - No institutions data received from apiAdapter');
            setAvailableInstitutions([]);
          }
        } catch (error) {
          console.error('❌ PersonForm - Error loading institutions from apiAdapter:', error);
          setAvailableInstitutions([]); // Ensure it's always an array
        } finally {
          setLoadingInstitutions(false);
          console.log('🏛️ PersonForm - Finished loading institutions. Final state:', {
            availableInstitutions: availableInstitutions?.length || 0,
            loadingInstitutions: false
          });
        }
          const countriesResponse = await apiClient.get('/countries').catch(() => ({
          data: ['România', 'Franța', 'Germania', 'Italia', 'Spania', 
                'Marea Britanie', 'SUA', 'Canada', 'Rusia', 'Ucraina', 
                'Republica Moldova', 'Ungaria', 'Bulgaria', 'Serbia']
        }));
        // Ensure countryOptions is always an array
        const countriesData = Array.isArray(countriesResponse.data) ? countriesResponse.data : [];
        setCountryOptions(countriesData);
          // Load professions from API if available
        try {
          const professionsResponse = await apiClient.get('/professions');
          if (professionsResponse?.data && Array.isArray(professionsResponse.data) && professionsResponse.data.length > 0) {
            setProfessionOptions(professionsResponse.data);
          }
        } catch (err) {        console.log('Using default professions list');
        }
        
        // Load qualifications from API if available
        try {
          const qualificationsResponse = await apiClient.get('/qualifications');
          if (qualificationsResponse?.data && Array.isArray(qualificationsResponse.data) && qualificationsResponse.data.length > 0) {
            setQualificationOptions(qualificationsResponse.data);
          }
        } catch (err) {
          console.log('Using default qualifications list');
        }          if (person && person.id) {
          const data = {
            // Map ALL fields from __person schema (correct snake_case)
            id: person.id,
            code: person.code || '',
            name: person.name || '',
            name_ro: person.name_ro || '',
            name_en: person.name_en || '',
            first_name: person.first_name || '',
            last_name: person.last_name || '',
            full_name: person.full_name || '',
            other_names: person.other_names || '',
            birth_name: person.birth_name || '',
            stage_name: person.stage_name || '',
            
            dates: person.dates || '',
            birth_date: person.birth_date ? new Date(person.birth_date).toISOString().split('T')[0] : '',
            death_date: person.death_date ? new Date(person.death_date).toISOString().split('T')[0] : '',
            birth_year: person.birth_year || (person.birth_date ? new Date(person.birth_date).getFullYear() : ''),
            death_year: person.death_year || (person.death_date ? new Date(person.death_date).getFullYear() : ''),
            birth_place: person.birth_place || '',
            death_place: person.death_place || '',
            
            qualifier: person.qualifier || '',
            qualification: person.qualification || '',
            profession: person.profession || '',
            specialization: person.specialization || '',
            role: person.role || '',
            cast_role: person.cast_role || '',
            
            sex: person.sex || '',
            gender: person.gender || '',
            nationality: person.nationality || '',
            country_id: person.country_id || '',
            countries_of_activity: person.countries_of_activity || [],
            
            biography: person.biography || '',
            biography_ro: person.biography_ro || '',
            biography_en: person.biography_en || '',
            short_biography: person.short_biography || '',
            description: person.description || '',
            description_en: person.description_en || '',
            notes: person.notes || '',
            notes_ro: person.notes_ro || '',
            notes_en: person.notes_en || '',
            internal_notes: person.internal_notes || '',
            
            awards: person.awards || '',
            education: person.education || '',
            career_highlights: person.career_highlights || '',
            achievements: person.achievements || '',
            bibliography: person.bibliography || '',
            artistic_style: person.artistic_style || '',
            influences: person.influences || '',
            
            image_url: person.image_url || '',
            
            wikipedia_url: person.wikipedia_url || '',
            imdb_url: person.imdb_url || '',
            cinemagia_url: person.cinemagia_url || '',
            digital_library_url: person.digital_library_url || '',
            website: person.website || '',
            facebook: person.facebook || '',
            instagram: person.instagram || '',
            twitter: person.twitter || '',
            
            actor: person.actor || false,
            institution_id: person.institution_id || '',
            last_edit_user_id: person.last_edit_user_id || '',
            last_edit_date: person.last_edit_date || '',
            slug: person.slug || '',
            status: person.status || '',
            created_at: person.created_at || '',
            updated_at: person.updated_at || '',
            
            // Gallery fields (frontend only)
            imageSourceType: person.imageSourceType || 'url',
            selectedGalleryImageId: person.selectedGalleryImageId || null,
            profileImageFromGallery: person.profileImageFromGallery || null
          };
          setFormData(data);
          
          // Load gallery images for existing person
          if (person.id) {
            loadGalleryImages(person.id);
          }
          
          // Set image source type and preview
          if (data.imageSourceType === 'gallery' && data.profileImageFromGallery) {
            setImageSourceType('gallery');
            setPreviewImage(data.profileImageFromGallery);
            // Also find and set the selected gallery image
            if (data.selectedGalleryImageId) {
              setSelectedGalleryImage({
                id: data.selectedGalleryImageId,
                url: data.profileImageFromGallery
              });
            }
          } else if (data.imageUrl) {
            setImageSourceType('url');
            const img = new Image();
            img.onload = () => setPreviewImage(data.imageUrl);
            img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
            img.src = data.imageUrl;
          } else {
            setPreviewImage('/images/profile-placeholder.jpg');
          }
          
          // Load variants if any
          if (person.variants && Array.isArray(person.variants)) {
            setPersonVariants(person.variants);
          }
        }
      } catch (error) {
        console.error('Error loading form data:', error);
      }
      setIsLoading(false);    };    fetchData();
  }, [person, getAvailableInstitutions, getDefaultInstitution, loadGalleryImages, getUserInstitution, isEditor, availableInstitutions?.length]);
  // Handle edit mode with initialData
  useEffect(() => {
    if (editMode && initialData) {      const data = {
        // Map ALL fields from __person schema (correct snake_case)
        id: initialData.id,
        code: initialData.code || '',
        name: initialData.name || '',
        name_ro: initialData.name_ro || '',
        name_en: initialData.name_en || '',
        first_name: initialData.first_name || '',
        last_name: initialData.last_name || '',
        full_name: initialData.full_name || '',
        other_names: initialData.other_names || '',
        birth_name: initialData.birth_name || '',
        stage_name: initialData.stage_name || '',
        
        dates: initialData.dates || '',
        birth_date: initialData.birth_date ? new Date(initialData.birth_date).toISOString().split('T')[0] : '',
        death_date: initialData.death_date ? new Date(initialData.death_date).toISOString().split('T')[0] : '',
        birth_year: initialData.birth_year || '',
        death_year: initialData.death_year || '',
        birth_place: initialData.birth_place || '',
        death_place: initialData.death_place || '',
        
        qualifier: initialData.qualifier || '',
        qualification: initialData.qualification || '',
        profession: initialData.profession || '',
        specialization: initialData.specialization || '',
        role: initialData.role || '',
        cast_role: initialData.cast_role || '',
        
        sex: initialData.sex || '',
        gender: initialData.gender || '',
        nationality: initialData.nationality || '',
        country_id: initialData.country_id || '',
        countries_of_activity: initialData.countries_of_activity || [],
        
        biography: initialData.biography || '',
        biography_ro: initialData.biography_ro || '',
        biography_en: initialData.biography_en || '',
        short_biography: initialData.short_biography || '',
        description: initialData.description || '',
        description_en: initialData.description_en || '',
        notes: initialData.notes || '',
        notes_ro: initialData.notes_ro || '',
        notes_en: initialData.notes_en || '',
        internal_notes: initialData.internal_notes || '',
        
        awards: initialData.awards || '',
        education: initialData.education || '',
        career_highlights: initialData.career_highlights || '',
        achievements: initialData.achievements || '',
        bibliography: initialData.bibliography || '',
        artistic_style: initialData.artistic_style || '',
        influences: initialData.influences || '',
        
        image_url: initialData.image_url || '',
        
        wikipedia_url: initialData.wikipedia_url || '',
        imdb_url: initialData.imdb_url || '',
        cinemagia_url: initialData.cinemagia_url || '',
        digital_library_url: initialData.digital_library_url || '',
        website: initialData.website || '',
        facebook: initialData.facebook || '',
        instagram: initialData.instagram || '',
        twitter: initialData.twitter || '',
        
        actor: initialData.actor || false,
        institution_id: initialData.institution_id || '',
        last_edit_user_id: initialData.last_edit_user_id || '',
        last_edit_date: initialData.last_edit_date || '',
        slug: initialData.slug || '',
        status: initialData.status || '',
        created_at: initialData.created_at || '',
        updated_at: initialData.updated_at || '',
        
        // Gallery fields (frontend only)
        imageSourceType: 'url',
        selectedGalleryImageId: null,
        profileImageFromGallery: initialData.profileImageFromGallery || ''
      };
      setFormData(data);
        // Set image preview
      if (data.image_url) {
        const img = new Image();
        img.onload = () => setPreviewImage(data.image_url);
        img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
        img.src = data.image_url;
      }
    }
  }, [editMode, initialData]);
  // Image handling
  useEffect(() => {
    if (formData.image_url && formData.image_url.trim() !== '') {
      const img = new Image();
      img.onload = () => setPreviewImage(formData.image_url);
      img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
      img.src = formData.image_url;    } else {
      setPreviewImage('/images/profile-placeholder.jpg');
    }
  }, [formData.image_url]);
    // Initialize form data from person (only for EDIT mode) - similar to ProductionForm
  useEffect(() => {
    // Only populate form if we're in EDIT mode (person exists and has an id)
    if (person && person.id) {
      console.log('🔄 PersonForm - Initializing edit data for person:', person);
      setFormData({
        // Map ALL fields from __person schema (correct snake_case)
        id: person.id,
        code: person.code || '',
        name: person.name || '',
        name_ro: person.name_ro || '',
        name_en: person.name_en || '',
        first_name: person.first_name || '',
        last_name: person.last_name || '',
        full_name: person.full_name || '',
        other_names: person.other_names || '',
        birth_name: person.birth_name || '',
        stage_name: person.stage_name || '',
        
        dates: person.dates || '',
        birth_date: person.birth_date ? new Date(person.birth_date).toISOString().split('T')[0] : '',
        death_date: person.death_date ? new Date(person.death_date).toISOString().split('T')[0] : '',
        birth_year: person.birth_year || (person.birth_date ? new Date(person.birth_date).getFullYear() : ''),
        death_year: person.death_year || (person.death_date ? new Date(person.death_date).getFullYear() : ''),
        birth_place: person.birth_place || '',
        death_place: person.death_place || '',
        
        qualifier: person.qualifier || '',
        qualification: person.qualification || '',
        profession: person.profession || '',
        specialization: person.specialization || '',
        role: person.role || '',
        cast_role: person.cast_role || '',
        
        sex: person.sex || '',
        gender: person.gender || '',
        nationality: person.nationality || '',
        country_id: person.country_id || '',
        countries_of_activity: person.countries_of_activity || [],
        
        biography: person.biography || '',
        biography_ro: person.biography_ro || '',
        biography_en: person.biography_en || '',
        short_biography: person.short_biography || '',
        description: person.description || '',
        description_en: person.description_en || '',
        notes: person.notes || '',
        notes_ro: person.notes_ro || '',
        notes_en: person.notes_en || '',
        internal_notes: person.internal_notes || '',
        
        awards: person.awards || '',
        education: person.education || '',
        career_highlights: person.career_highlights || '',
        achievements: person.achievements || '',
        bibliography: person.bibliography || '',
        artistic_style: person.artistic_style || '',
        influences: person.influences || '',
        
        image_url: person.image_url || '',
        
        wikipedia_url: person.wikipedia_url || '',
        imdb_url: person.imdb_url || '',
        cinemagia_url: person.cinemagia_url || '',
        digital_library_url: person.digital_library_url || '',
        website: person.website || '',
        facebook: person.facebook || '',
        instagram: person.instagram || '',
        twitter: person.twitter || '',
        
        actor: person.actor || false,
        institution_id: person.institution_id || '',
        last_edit_user_id: person.last_edit_user_id || '',
        last_edit_date: person.last_edit_date || '',
        slug: person.slug || '',
        status: person.status || '',
        created_at: person.created_at || '',
        updated_at: person.updated_at || '',
        
        // Gallery fields (frontend only)
        imageSourceType: person.imageSourceType || 'url',
        selectedGalleryImageId: person.selectedGalleryImageId || null,
        profileImageFromGallery: person.profileImageFromGallery || null
      });

      // Set variants if available
      if (person.variants && Array.isArray(person.variants)) {
        setPersonVariants(person.variants);
      }      // Load gallery images for existing person
      if (person.id) {
        loadGalleryImages(person.id);
      }

      // Set image preview
      if (person.image_url) {
        setPreviewImage(person.image_url);
      }
    }
  }, [person, loadGalleryImages]); // Keep necessary dependencies but memoize loadGalleryImages// OPTIMIZED: Memoized handleChange to prevent re-renders
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    setFormData(prev => ({ ...prev, [name]: newValue }));
    setErrors(prev => {
      if (prev[name]) {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      }
      return prev;
    });
  }, []);
  
  // Handle adding and removing countries
  const handleAddCountry = () => {
    if (!newCountry.trim()) return;
    if (!formData.countries_of_activity.includes(newCountry)) {
      setFormData(prev => ({
        ...prev,
        countries_of_activity: [...prev.countries_of_activity, newCountry]
      }));
    }
    setNewCountry('');
  };
  
  const handleRemoveCountry = (country) => {
    setFormData(prev => ({
      ...prev,
      countries_of_activity: prev.countries_of_activity.filter(c => c !== country)
    }));
  };
  
  // Handle person variants
  const handleVariantChange = (e) => {
    const { name, value } = e.target;
    setNewVariant(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAddVariant = () => {
    if (!newVariant.firstName.trim() && !newVariant.lastName.trim()) {
      setErrors(prev => ({ ...prev, variant: 'Introduceți cel puțin un nume sau prenume' }));
      return;
    }
    
    setPersonVariants(prev => [...prev, { ...newVariant, id: Date.now() }]);
    setNewVariant({ firstName: '', lastName: '', variantType: 'alias' });
    setErrors(prev => ({ ...prev, variant: '' }));
  };
    const handleRemoveVariant = (id) => {
    setPersonVariants(prev => prev.filter(variant => variant.id !== id));
  };
  // AI Search functions
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți numele persoanei pentru căutare' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));

    try {
      console.log('🔍 Searching for person data:', aiSearchQuery);
      
      // Import aiService dynamically to avoid circular imports
      const aiService = (await import('../../services/aiService')).default;
      const result = await aiService.searchPersonData(aiSearchQuery);      if (result.success && result.data) {
        console.log('✅ AI Search successful! Data received:', result.data);
        setAiSearchResults(result.data);        // Use the correct field names from __person schema (snake_case)
        const mappedData = {
          // Preserve important selections that shouldn't be overwritten
          institution_id: formData.institution_id || '',
          
          // Map AI data using correct snake_case field names
          first_name: result.data.firstName || result.data.first_name || '',
          last_name: result.data.lastName || result.data.last_name || '',
          other_names: result.data.otherNames || result.data.other_names || '',
          full_name: result.data.fullName || result.data.full_name || '',
          qualification: result.data.qualification || '',
          profession: result.data.profession || '',
          nationality: result.data.nationality || 'română',
          countries_of_activity: result.data.countriesOfActivity || result.data.countries_of_activity || formData.countries_of_activity || [],
          
          // Date fields - correct snake_case
          birth_date: result.data.birthDate || result.data.birth_date || '',
          birth_place: result.data.birthPlace || result.data.birth_place || '',
          birth_year: result.data.birthYear || result.data.birth_year || '',
          death_date: result.data.deathDate || result.data.death_date || '',
          death_place: result.data.deathPlace || result.data.death_place || '',
          death_year: result.data.deathYear || result.data.death_year || '',
          
          // Other fields
          sex: result.data.sex || '',
          gender: result.data.gender || '',
          biography: result.data.biography || '',
          biography_ro: result.data.biography_ro || '',
          biography_en: result.data.biography_en || '',
          short_biography: result.data.short_biography || '',
          description: result.data.description || '',
          description_en: result.data.description_en || '',
          
          // URLs - correct snake_case
          image_url: result.data.imageUrl || result.data.image_url || formData.image_url || '',
          wikipedia_url: result.data.wikipediaUrl || result.data.wikipedia_url || '',
          imdb_url: result.data.imdbUrl || result.data.imdb_url || '',
          cinemagia_url: result.data.cinemagiaProfil || result.data.cinemagia_url || '',
          website: result.data.website || '',
          facebook: result.data.facebook || '',
          instagram: result.data.instagram || '',
          twitter: result.data.twitter || '',
          
          // Additional fields
          awards: result.data.awards || '',
          education: result.data.education || '',
          career_highlights: result.data.careerHighlights || result.data.career_highlights || '',
          qualifier: result.data.qualification || formData.qualifier || '',
          dates: formData.dates || '',
          code: formData.code || '',
          actor: formData.actor || false,
          achievements: formData.achievements || '',
          bibliography: formData.bibliography || '',
          digital_library_url: formData.digital_library_url || '',
          is_active: result.data.isActive !== undefined ? result.data.isActive : true
        };

        setFormData(mappedData);
        
        // Switch to basic tab to show results (same as ProductionForm)
        setActiveTab('basic');
        
        console.log('✅ Form data updated with AI results:', mappedData);} else {
        console.log('❌ AI Search failed:', result.error || 'No data found');
        setErrors(prev => ({ 
          ...prev, 
          aiSearch: result.error || 'Nu s-au găsit date pentru această persoană' 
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
    // Optionally clear form data or restore to initial state
    if (!editMode) {
      setFormData({
        firstName: '',
        lastName: '',
        otherNames: '',
        qualification: '',
        profession: '',
        birth_date: '',
        death_date: '',
        birth_place: '',
        death_place: '',
        birth_year: '',
        death_year: '',
        countries_of_activity: [],
        nationality: '',
        biography: '',
        description: '',
        wikipedia_url: '',
        imdb_url: '',
        cinemagia_url: '',
        image_url: '',
        institution_id: '',
        qualifier: '',
        dates: '',
        code: '',
        actor: false,
        achievements: '',
        bibliography: '',
        digital_library_url: '',
        awards: '',
        education: '',
        career_highlights: '',
        sex: '',
        is_active: true,
        showAiSearch: false,
        imageSourceType: 'url'
      });
    }
  };  const handleSubmit = async (e) => {
    console.log('🔵 PersonForm handleSubmit called', e);
    e.preventDefault();
    
    // CRITICAL FIX: Prevent multiple submissions with enhanced protection
    if (isLoading) {
      console.log('🚫 Form is already submitting, ignoring duplicate submission');
      return;
    }
    
    // Set loading state IMMEDIATELY to prevent race conditions
    setIsLoading(true);
    setErrors({});
    setDynamicFieldsErrors({});
      const validationErrors = {};
    // Use correct snake_case field names from __person schema
    if (!formData.first_name) validationErrors.first_name = 'Prenumele este obligatoriu';
    if (!formData.last_name) validationErrors.last_name = 'Numele este obligatoriu';
      if (formData.birth_date && formData.death_date) {
      const birthDate = new Date(formData.birth_date);
      const deathDate = new Date(formData.death_date);
      if (birthDate > deathDate) {
        validationErrors.death_date = 'Data decesului nu poate fi anterioară datei nașterii';
      }
    }

    // Validate dynamic fields
    const dynamicValidationErrors = validateDynamicFields(formData);
    
    if (Object.keys(validationErrors).length > 0) {
      console.log('❌ Validation errors:', validationErrors);
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }if (Object.keys(dynamicValidationErrors).length > 0) {
      setDynamicFieldsErrors(dynamicValidationErrors);
      setIsLoading(false);
      return;
    }    try {
      const submissionData = {
        ...formData,        variants: personVariants,
        wikipedia_url: formatWikipediaUrl(formData.wikipedia_url),
        imdb_url: formatImdbUrl(formData.imdb_url),
        cinemagia_url: formatCinemagiaUrl(formData.cinemagia_url),
        // Add force flag if user chose to proceed with duplicate
        forceDuplicateCreation: proceedWithDuplicate
      };      // Add user context and access control
      const finalSubmissionData = addUserContext(submissionData);

      console.log('🚀 Calling onSubmit with data:', finalSubmissionData);
      // Submit the main form data
      const result = await onSubmit(finalSubmissionData);
      console.log('✅ onSubmit returned:', result);
      
      // If this is a new person creation and we have pending gallery images, associate them
      if (!person && result && result.id && imageGallery.length > 0) {
        const pendingImages = imageGallery.filter(img => img.pendingAssociation);
        
        if (pendingImages.length > 0) {
          console.log('🔗 Associating pending gallery images with new person:', result.id);
          
          try {
            // Associate each pending image with the newly created person
            const associationPromises = pendingImages.map(async (image) => {
              return await apiClient.post(`/person/${result.id}/images`, {
                image_id: image.id
              });
            });
            
            await Promise.all(associationPromises);
            
            // Update the image gallery to remove pending flags
            setImageGallery(prev => prev.map(img => 
              img.pendingAssociation ? { ...img, pendingAssociation: false } : img
            ));
            
            console.log('✅ Successfully associated pending gallery images');
          } catch (associationError) {
            console.error('❌ Failed to associate some gallery images:', associationError);
            // Don't fail the whole form submission for this
          }
        }
      }
      
      // SUCCESS - reset loading state
      setIsLoading(false);
      
    } catch (error) {
      console.error('Form submission error:', error);
      
      // Handle duplicate detection errors (HTTP 409)
      if (error.status === 409 && error.data) {
        console.log('🔍 Duplicate detected:', error.data);
        setDuplicateWarning(error.data);
        setShowDuplicateModal(true);
        setIsLoading(false);
        return; // Don't show other errors when duplicate is detected
      }
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        setErrors({ form: error.response?.data?.message || 'A apărut o eroare la salvarea datelor.' });
      }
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
      handleSubmit(new Event('submit'));
    }, 100);
  };
  
  const handleCancelDuplicate = () => {
    setShowDuplicateModal(false);
    setDuplicateWarning(null);
    setProceedWithDuplicate(false);
  };
  
  const handleViewDuplicate = (duplicateId) => {
    // Open the duplicate person in a new tab or modal
    window.open(`/person/${duplicateId}`, '_blank');
  };  return (
    <div className="flex flex-col bg-white rounded-lg shadow">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      )}
      
      {/* Show validation errors */}
      {Object.keys(errors).length > 0 && !errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          <div className="font-bold mb-1">⚠️ Câmpuri obligatorii lipsă:</div>
          <ul className="list-disc list-inside">
            {errors.first_name && <li>{errors.first_name}</li>}
            {errors.last_name && <li>{errors.last_name}</li>}
            {errors.death_date && <li>{errors.death_date}</li>}
          </ul>
        </div>
      )}
          <form onSubmit={handleSubmit} className="flex flex-col h-full">
          {/* AI Search Area - Only show if AI search is enabled */}
        {searchEnabled && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100 mb-4 flex-shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <i className="fas fa-robot text-blue-600"></i>
              <span className="text-sm font-medium text-blue-700">Căutare inteligentă</span>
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
              placeholder="Introduceți numele persoanei..." 
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm shadow-sm hover:border-gray-400 transition-colors"
              disabled={isAiSearching}
              autoComplete="off"
            />
            <button 
              type="button"
              onClick={handleAiSearch}
              disabled={isAiSearching || !aiSearchQuery.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-1 transition-colors"
              title="Căutare cu inteligență artificială"
            >
              {isAiSearching ? (
                <>
                  <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 414 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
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
            Introdu numele persoanei pentru a căuta automat informații despre aceasta folosind AI.
          </p>
          
          {errors.aiSearch && (
            <div className="mt-2 text-red-600 text-sm flex items-center gap-2">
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
              <div className="text-sm text-gray-600 mb-2">
                <p>S-au găsit informații despre "{aiSearchResults.first_name || aiSearchResults.firstName || aiSearchQuery} {aiSearchResults.last_name || aiSearchResults.lastName || ''}" și s-au completat automat în formular.</p>
              </div>
              <button
                type="button"
                onClick={handleClearAiData}
                className="text-xs bg-white border border-gray-300 text-gray-700 px-2 py-1 rounded hover:bg-gray-50"              >
                <i className="fas fa-times mr-1"></i>
                Șterge datele AI
              </button>
            </div>
          )}          </div>
        )}
          {/* Tabs Navigation with Size Toggle - Fixed below AI search */}
        <div className="flex items-center justify-between gap-2 flex-shrink-0 border-b border-gray-200 bg-white px-2">
          <TabsNavigation 
            tabs={tabs} 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
          />
          
          <SizeToggleButton 
            isLargeSize={isLargeSize}
            onToggle={toggleTextSize}
            className="flex-shrink-0"
          />        </div>

        {/* Tab Content - Scrollable area */}
        <div className="flex-1 p-4">
          {/* Basic Information Tab */}
          {activeTab === 'basic' && (
            <BasicInfoTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              professionOptions={professionOptions}
              qualificationOptions={qualificationOptions}
              countryOptions={countryOptions}
              newCountry={newCountry}
              setNewCountry={setNewCountry}
              handleAddCountry={handleAddCountry}
              handleRemoveCountry={handleRemoveCountry}
              setFormData={setFormData}
              availableInstitutions={availableInstitutions}
              loadingInstitutions={loadingInstitutions}
              isAdmin={isAdmin()}
              isEditor={isEditor()}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}

          {/* Description Tab */}
          {activeTab === 'description' && (
            <DescriptionTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
            />
          )}          {/* External Links Tab */}
          {activeTab === 'external' && (
            <ExternalLinksTab 
              formData={formData}
              handleChange={handleChange}
              formatWikipediaUrl={formatWikipediaUrl}
              formatImdbUrl={formatImdbUrl}
              formatCinemagiaUrl={formatCinemagiaUrl}
            />
          )}

          {/* Custom Fields Tab */}
          {activeTab === 'custom' && dynamicFields.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <i className="fas fa-plus-circle text-blue-600"></i>
                <h3 className="text-lg font-medium text-gray-900">Câmpuri personalizate</h3>
              </div>
              
              {fieldsLoading ? (
                <div className="text-center py-8">
                  <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
                  <p className="text-gray-600">Se încarcă câmpurile...</p>
                </div>
              ) : (                <DynamicFields
                  fields={dynamicFields}
                  values={dynamicValues}
                  onChange={setDynamicValues}
                  errors={dynamicFieldsErrors}
                  disabled={false}
                />
              )}
            </div>
          )}          {/* Gallery Tab */}
          {activeTab === 'gallery' && (
            <UnifiedGallery
              entityType="person"
              entityId={person?.id}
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
          )}          {/* Name Variants Tab */}
          {activeTab === 'variants' && (
            <PersonNameVariantsTab
              personVariants={personVariants}
              setPersonVariants={setPersonVariants}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}

          {/* Legacy Name Variants Section - Keep for backwards compatibility */}
          {activeTab === 'variants_old' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-4">
              <h3 className="text-xs font-medium text-gray-700 flex items-start gap-1">
                <i className="fas fa-font text-gray-500"></i>
                Variante de nume
              </h3>
              
              <div className="bg-white p-3 rounded-lg border border-gray-200">
                <p className="text-xs text-gray-600 mb-3">
                  Adăugați variante alternative ale numelui persoanei (pseudonime, nume de scenă, transliterații).
                </p>
                
                {/* Current variants list */}
                {personVariants.length > 0 ? (
                  <div className="mb-3 border rounded-lg overflow-hidden text-xs">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Prenume</th>
                          <th scope="col" className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nume</th>
                          <th scope="col" className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tip</th>
                          <th scope="col" className="px-2 py-1 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">Acțiune</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {personVariants.map((variant, index) => (
                          <tr key={variant.id || index}>
                            <td className="px-2 py-1.5 whitespace-nowrap text-xs text-gray-900">{variant.firstName || '-'}</td>
                            <td className="px-2 py-1.5 whitespace-nowrap text-xs text-gray-900">{variant.lastName || '-'}</td>
                            <td className="px-2 py-1.5 whitespace-nowrap text-xs text-gray-900">
                              {variantTypeOptions.find(opt => opt.value === variant.variantType)?.label || variant.variantType}
                            </td>
                            <td className="px-2 py-1.5 whitespace-nowrap text-right text-xs font-medium">
                              <button
                                type="button"
                                onClick={() => handleRemoveVariant(variant.id || index)}
                                className="text-red-600 hover:text-red-900"
                              >
                                <i className="fas fa-trash-alt text-xs"></i>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs italic mb-3">Nu există variante de nume</p>
                )}
                
                {/* Add new variant form */}
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-4">
                    <FormInput
                      label="Prenume"
                      name="firstName"
                      value={newVariant.firstName}
                      onChange={handleVariantChange}
                      placeholder="Prenume alternativ"
                      compact={true}
                    />
                  </div>
                  
                  <div className="col-span-4">
                    <FormInput
                      label="Nume"
                      name="lastName"
                      value={newVariant.lastName}
                      onChange={handleVariantChange}
                      placeholder="Nume alternativ"
                      compact={true}
                    />
                  </div>
                    <div className="col-span-3">
                    <SearchableSelect
                      label="Tip"
                      name="variantType"
                      value={newVariant.variantType}
                      onChange={handleVariantChange}
                      options={variantTypeOptions}
                      placeholder="Selectează tip..."
                      emptyMessage="Niciun tip disponibil"
                      className="text-xs"
                      icon="fa-tag"
                    />
                  </div>
                  
                  <div className="col-span-1 flex items-end">
                    <button
                      type="button"
                      onClick={handleAddVariant}
                      className="px-2 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs flex items-center w-full justify-center"
                    >
                      <i className="fas fa-plus"></i>
                    </button>
                  </div>
                </div>                  
                {errors.variant && (
                  <div className="mt-1 text-red-600 text-xs">
                    {errors.variant}
                  </div>
                )}
              </div>
            </div>          )}
        </div>        {/* Form Actions - Fixed at bottom */}
        <div className="flex justify-end space-x-4 pt-4 border-t bg-gray-50 px-4 py-3 flex-shrink-0">
          <button
            type="button"
            onClick={onCancel || (() => window.history.back())}
            className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors text-sm"
          >
            Anulează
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
                <span>Se salvează...</span>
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
                  Atenție: Persoană similară găsită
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
                    Persoane similare găsite:
                  </h4>
                  <div className="space-y-3">
                    {duplicateWarning.duplicates.map((duplicate, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {duplicate.name}
                            </p>
                            {duplicate.dates && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-calendar-alt mr-1"></i>
                                {duplicate.dates}
                              </p>
                            )}
                            {duplicate.profession && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-briefcase mr-1"></i>
                                {duplicate.profession}
                              </p>
                            )}
                            {duplicate.country && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-globe mr-1"></i>
                                {duplicate.country}
                              </p>
                            )}
                            {duplicate.biography && (
                              <p className="text-xs text-gray-500 mt-2">
                                {duplicate.biography}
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
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors text-sm flex items-center justify-center gap-2"
                >
                  <i className="fas fa-exclamation-triangle"></i>
                  Continuă oricum
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PersonForm;
