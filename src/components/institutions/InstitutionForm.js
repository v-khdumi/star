import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import aiSettingsService from '../../services/aiSettingsService';
import { useTextSizeToggle } from '../../hooks/useTextSizeToggle';

// Import utils
// Using inline implementation instead of imported mapInstitutionType
// import mapTypeToId from '../../utils/mapInstitutionType';

// Import form components
import DynamicFields from '../common/DynamicFields';
import SizeToggleButton from '../common/SizeToggleButton';
import FormInput from '../form/FormInput';

// Import tab components
import TabsNavigation from './TabsNavigation';
import BasicInfoTab from './institutionsBasicInfoTab';
import DescriptionTab from './institutionsDescriptionTab';
import ExternalLinksTab from './institutionsExternalLinksTab';
import GalleryTab from './institutionsGalleryTab';

const InstitutionForm = ({ 
  institution = null, 
  editMode = false, 
  initialData = null, 
  onSubmit, 
  onCancel,
  buttonText = 'Salvează' 
}) => {  const { isAdmin, iseditor } = useAuth();
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [searchLoading, setSearchLoading] = useState(true);
  const { fields: dynamicFields, loading: fieldsLoading, getInitialFormData, validateFields } = useDynamicFields('institution');
  const { isLargeSize, toggleTextSize, textSizeClass, labelSizeClass } = useTextSizeToggle();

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
  // Tabs configuration - Include dynamic fields tab if there are custom fields
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-building' },
    { id: 'address', label: 'Adresă & Contact', icon: 'fas fa-map-marker-alt' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    { id: 'details', label: 'Detalii și structură', icon: 'fas fa-info-circle' },
    { id: 'programs', label: 'Programe și activități', icon: 'fas fa-calendar' },
    ...(isAdmin() || iseditor() ? [
      { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },    
    ] : []),
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    ...(dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-plus-circle' }
    ] : [])
  ];

  // **NEW**: Gallery management state
  const [imageGallery, setImageGallery] = useState([]);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [imageSourceType, setImageSourceType] = useState('url');
  const [uploadingToGallery, setUploadingToGallery] = useState(false);
  const [galleryUploadProgress, setGalleryUploadProgress] = useState(0);  // AI Search state for auto-completion
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');
  // State for dynamic form validation errors
  const [dynamicFieldsErrors, setDynamicFieldsErrors] = useState({});
  
  // Duplicate detection state
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [proceedWithDuplicate, setProceedWithDuplicate] = useState(false);  const [formData, setFormData] = useState({
    // Basic Information
    name: '',
    name_en: '',
    short_name: '',
    type: '',
    is_public: null, // Default to null (unselected)
    founded_year: '',
    closed_year: '',
    // Contact & Location
    address: '',
    city: '',
    county: '',
    country: '',
    postal_code: '',
    phone: '',
    telephone: '',
    email: '',
    // Descriptions
    description: '',
    description_en: '',
    // Social Media & Links
    website: '',
    facebook: '',
    facebook_url: '',
    instagram: '',
    instagram_url: '',
    twitter: '',
    twitter_url: '',
    youtube: '',
    youtube_url: '',
    linkedin_url: '',
    digital_library_url: '',
    wikipedia_url: '',
    // Images & Media
    image_url: '',
    logo: '',
    logo_url: '',    // Structure & Facilities
    capacity: '',
    stages: '',
    facilities: '',
    architectural_style: '',
    architect: '',
    renovations: '',
    technical_specifications: '',
    accessibility_features: '',
    // Personnel & Management
    current_director: '',
    director: '', // Database field
    former_directors: '',
    key_personnel: '',
    // Institution Details  
    history: '', // Database field
    location: '', // Database field
    code: '', // Database field
    // Activities & Programs
    notable_productions: '',
    activities: '',
    achievements: '', // Database field
    educational_programs: '',
    partnerships: '',
    funding: '',
    // Operations
    ticket_office_hours: '',
    season_schedule: '',
    // Awards & Recognition
    awards: '',
    // Documentation
    bibliography: '',
    notes: '',
    // System
    isActive: true,
    // Dynamic fields will be added here via useEffect
    ...getInitialFormData()
  });

  // Handler for dynamic field changes
  const handleDynamicFieldChange = (fieldId, value) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }));
    
    // Clear error for this field if it exists
    if (dynamicFieldsErrors[fieldId]) {
      setDynamicFieldsErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldId];
        return newErrors;
      });
    }  };

  // Options for dropdowns
  const typeOptions = [
    { value: '1', label: 'Teatru' },
    { value: '2', label: 'Operă' },
    { value: '3', label: 'Filarmonică' },
    { value: '4', label: 'Universitate' },
    { value: '5', label: 'Școală' },
    { value: '6', label: 'Conservator' },
    { value: '7', label: 'Centru Cultural' },
    { value: '8', label: 'Muzeu' },
    { value: '9', label: 'Altele' }  ];
  
  // const countryOptions = [
  //   { value: '', label: 'Selectează țara' },
  //   { value: 'România', label: 'România' },
  //   { value: 'Germania', label: 'Germania' },
  //   { value: 'Franța', label: 'Franța' },
  //   { value: 'Italia', label: 'Italia' },
  //   { value: 'Austria', label: 'Austria' },
  //   { value: 'Ungaria', label: 'Ungaria' },
  //   { value: 'Spania', label: 'Spania' },
  //   { value: 'Marea Britanie', label: 'Marea Britanie' },
  //   { value: 'SUA', label: 'SUA' }
  // ];
  
  // State for errors
  const [errors, setErrors] = useState({
    aiSearch: '',
    form: '',
  });
  const [isLoading, setIsLoading] = useState(false);  // Initialize form data - FIXED: Proper data mapping and preservation
  useEffect(() => {
    console.log('🔄 Initializing form data with institution:', institution);
    
    // Only initialize if we have an institution
    if (institution) {
      // Enhanced mapping that handles different field names from backend
      const mappedData = {
        // Basic Information tab fields - Handle multiple possible field names
        name: institution.name || '',
        name_en: institution.name_en || institution.nameEn || '',
        short_name: institution.short_name || institution.shortName || '',
        
        // Handle type mapping - could be text or ID
        type: institution.type_id || institution.typeId || institution.type || '',
        is_public: institution.is_public !== undefined ? institution.is_public : null,
        
        founded_year: institution.founded_year || institution.foundedYear || '',
        closed_year: institution.closed_year || institution.closedYear || '',
        isActive: institution.isActive !== undefined ? institution.isActive : true,
        
        // Description tab fields
        description: institution.description || institution.narrative || '',
        description_en: institution.description_en || institution.narrative_en || '',
        
        // Address & Contact tab fields - Handle multiple possible field names
        address: institution.address || '',
        city: institution.city || '',
        county: institution.county || '',
        country: institution.country || 'România',
        postal_code: institution.postal_code || institution.postalCode || '',
        phone: institution.phone || institution.telephone || '',
        email: institution.email || '',
        
        // External links tab fields - Handle URL mapping
        website: institution.website || institution.website_url || '',
        facebook: institution.facebook || institution.facebook_url || '',
        instagram: institution.instagram || institution.instagram_url || '',
        twitter: institution.twitter || institution.twitter_url || '',
        youtube: institution.youtube || institution.youtube_url || '',
        digital_library_url: institution.digital_library_url || '',
        wikipedia_url: institution.wikipedia_url || '',
        
        // Media fields
        image_url: institution.image_url || institution.imageUrl || '',
        
        // Additional content fields
        mission: institution.mission || '',
        vision: institution.vision || '',
        history: institution.history || '',
        awards: institution.awards || '',
        director: institution.director || '',
        capacity: institution.capacity || '',
        notable_productions: institution.notable_productions || '',
        activities: institution.activities || '',
        achievements: institution.achievements || ''
      };
      
      console.log('✅ Mapped institution data for form:', mappedData);
      setFormData(mappedData);
    } else if (!institution) {
      // Reset to empty form
      setFormData({
        name: '',
        name_en: '',
        short_name: '',
        type: '',
        founded_year: '',
        closed_year: '',
        description: '',
        description_en: '',
        address: '',
        city: '',
        country: 'România', // Default to România
        phone: '',
        email: '',
        website: '',
        facebook: '',
        instagram: '',
        twitter: '',
        youtube: '',
        digital_library_url: '',
        wikipedia_url: '',
        image_url: '',
        isActive: true
      });
    }  }, [institution]); // Simplified dependencies to prevent infinite loop

  // Initialize dynamic fields separately to prevent conflicts
  useEffect(() => {
    if (!fieldsLoading && dynamicFields.length > 0) {
      const dynamicData = getInitialFormData();
      setFormData(prev => ({
        ...prev,
        ...dynamicData
      }));
    }
  }, [fieldsLoading, dynamicFields.length, getInitialFormData]);

  // Handle edit mode with initialData - FIXED: Only apply if no institution data
  useEffect(() => {
    if (editMode && initialData && !institution) {
      console.log('🔄 Applying initialData for edit mode:', initialData);
      setFormData(prev => ({
        ...prev,
        ...initialData
      }));
    }
  }, [editMode, initialData, institution]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // **NEW**: Gallery image upload functionality
  const handleGalleryImageUpload = async (files) => {
    try {
      if (!files || files.length === 0) return;
      
      setUploadingToGallery(true);
      setGalleryUploadProgress(0);
      
      const formData = new FormData();
      formData.append('entity_type', 'institution');
      
      if (institution?.id) {
        formData.append('entity_id', institution.id);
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
      
      // Here would be the actual API call
      // const response = await apiClient.post('/media/upload-gallery', formData);
      
      // For demo purposes, simulate successful upload with timeout
      setTimeout(() => {
        clearInterval(progressInterval);
        setGalleryUploadProgress(100);
        
        // Simulate new gallery images
        const newImages = Array.from(files).map((file, index) => ({
          id: `temp-${Date.now()}-${index}`,
          url: URL.createObjectURL(file),
          name: file.name,
          size: file.size,
          type: file.type
        }));
        
        setImageGallery(prev => [...prev, ...newImages]);
        setUploadingToGallery(false);
        
        // Auto-select first uploaded image if none is selected
        if (!selectedGalleryImage) {
          setSelectedGalleryImage(newImages[0]);
        }
      }, 2000);
      
    } catch (error) {
      console.error('Error uploading gallery images:', error);
      setUploadingToGallery(false);
      // Show error message
    }
  };

  // **NEW**: Select image from gallery as profile image
  const handleSelectFromGallery = (galleryImage) => {
    setSelectedGalleryImage(galleryImage);
    setFormData(prev => ({
      ...prev,
      image_url: galleryImage.url,
      selectedGalleryImageId: galleryImage.id,
      profileImageFromGallery: true
    }));
    
    // Update preview
    setPreviewImage(galleryImage.url);
  };

  // **NEW**: Switch to URL input mode
  const handleSwitchToUrl = () => {
    setImageSourceType('url');
    setSelectedGalleryImage(null);
    setFormData(prev => ({
      ...prev,
      profileImageFromGallery: false,
      selectedGalleryImageId: null
    }));
  };

  // **NEW**: Delete image from gallery
  const handleDeleteFromGallery = async (imageId) => {
    try {
      // Here would be the actual API call
      // await apiClient.delete(`/media/gallery-image/${imageId}`);
      
      // For demo purposes, just remove from state
      setImageGallery(prev => prev.filter(img => img.id !== imageId));
      
      // If the deleted image was selected, clear selection
      if (selectedGalleryImage?.id === imageId) {
        setSelectedGalleryImage(null);
        setFormData(prev => ({
          ...prev,
          selectedGalleryImageId: null,
          profileImageFromGallery: false
        }));
      }
      
    } catch (error) {
      console.error('Error deleting gallery image:', error);
      // Show error message
    }
  };
  // **NEW**: Load existing gallery images
  const loadGalleryImages = useCallback(async (institutionId) => {
    try {
      if (!institutionId) return;
      
      // Here would be the actual API call
      // const response = await apiClient.get(`/media/gallery/${institutionId}`);
      // setImageGallery(response.data);
      
      // For now, just set empty gallery since we don't have real gallery API yet
      setImageGallery([]);
      
      // If institution has a profile image from gallery, select it
      if (institution?.profileImageFromGallery && institution?.selectedGalleryImageId) {
        // This would be handled when we have real gallery API
      }
      
    } catch (error) {
      console.error('Error loading gallery images:', error);
    }
  }, [institution]);

  // Image effect - Update preview when URL changes
  useEffect(() => {
    if (formData.image_url) {
      setPreviewImage(formData.image_url);
    } else {
      setPreviewImage('/images/profile-placeholder.jpg');
    }
  }, [formData.image_url]);
  // Load gallery images when institution is loaded
  useEffect(() => {
    if (institution?.id) {
      loadGalleryImages(institution.id);
    }
  }, [institution, loadGalleryImages]);
  // Map institution type text to ID with enhanced matching
  const mapTypeToId = (typeText) => {
    if (!typeText) return '';
    
    const typeMapping = {
      // 1: Teatru
      'teatru': '1',      'teatrul': '1', 
      'teatrul național': '1',
      'teatru național': '1',
      'teatru national': '1',
      'teatrul national': '1',
      'teatru dramatic': '1',
      'teatrul dramatic': '1',
      'teatrul municipal': '1',
      'teatru municipal': '1',
      'teatrul de stat': '1',
      'teatru de stat': '1',
      'teatrul de comedie': '1',
      'teatru de comedie': '1',
      'companie de teatru': '1',
      
      // 2: Operă
      'operă': '2',
      'opera': '2',
      'operă națională': '2',
      'opera națională': '2',
      'opera nationala': '2',
      'teatru de operă': '2',
      'teatru de opera': '2',
      'teatrul de operă': '2',
      'teatrul de opera': '2',
      'teatrul muzical': '2',
      'teatru muzical': '2',
      'opera și balet': '2',
      'opera si balet': '2',
      
      // 3: Filarmonică
      'filarmonică': '3',
      'filarmonica': '3',
      'filarmonica națională': '3',
      'filarmonica nationala': '3',
      'orchestra': '3',
      'orchestra simfonică': '3',
      'orchestra simfonica': '3',
      'filarmonicii': '3',
      'societate filarmonică': '3',
      'societatea filarmonică': '3',
      
      // 4: Universitate
      'universitate': '4',
      'universitară': '4',
      'universitar': '4',
      'universitatea': '4',
      'facultate': '4',
      'facultatea': '4',
      'academia': '4',
      'academie': '4',
      'institut': '4',
      'instituție de învățământ superior': '4',
      'institutie de invatamant superior': '4',
      
      // 5: Școală
      'școală': '5',
      'scoala': '5',
      'școală de teatru': '5',
      'scoala de teatru': '5',
      'liceu': '5',
      'liceul': '5',
      'colegiu': '5',
      'colegiul': '5',
      'gimnaziu': '5',
      'gimnaziul': '5',
      'școală populară': '5',
      'scoala populara': '5',
      
      // 6: Conservator
      'conservator': '6',
      'conservatorul': '6',
      'conservator de muzică': '6',
      'conservatorul de muzica': '6',
      
      // 7: Centru Cultural
      'centru cultural': '7',
      'centrul cultural': '7',
      'casa de cultură': '7',
      'casa culturii': '7',
      'centru municipal': '7',
      'centru de cultură': '7',
      'centrul de cultură': '7',
      'instituție culturală': '7',
      'institutie culturala': '7',
      'așezământ cultural': '7',
      'asezamant cultural': '7',
      
      // 8: Muzeu
      'muzeu': '8',
      'muzeul': '8',
      'muzeu național': '8',
      'muzeul national': '8',
      'muzeu de artă': '8',
      'muzeul de artă': '8',
      'muzeu de arta': '8',
      'muzeul de arta': '8',
      'galerie': '8',
      'galeria': '8',
      'pinacotecă': '8',
      'pinacoteca': '8',
      
      // 9: Altele
      'altele': '9',
      'alte': '9',
      'companie': '9',
      'fundație': '9',
      'fundatia': '9',
      'asociație': '9',
      'asociatia': '9',
      'organizație': '9',
      'organizatia': '9',
      'trupă': '9',
      'trupa': '9',
      'studio': '9'
    };
    
    // Handle case and whitespace variations
    const normalizedType = (typeText || '').toLowerCase().trim();
    
    // No type provided, return empty string to trigger validation
    if (!normalizedType) {
      console.log('⚠️ No institution type provided');
      return '';
    }
    
    console.log(`🔍 Mapping institution type: "${normalizedType}"`);
    
    // First try exact match
    if (typeMapping[normalizedType]) {
      console.log(`✅ Found exact match for "${normalizedType}": ${typeMapping[normalizedType]}`);
      return typeMapping[normalizedType];
    }
    
    // Then try partial match - check if any key contains our text
    for (const [key, value] of Object.entries(typeMapping)) {
      if (normalizedType.includes(key)) {
        console.log(`✅ Found partial match for "${normalizedType}" with key "${key}": ${value}`);
        return value;
      }
    }
    
    // Try matching the other way - check if our text contains any key
    for (const [key, value] of Object.entries(typeMapping)) {
      if (key.length > 4 && key.includes(normalizedType)) {
        console.log(`✅ Found reverse partial match for "${normalizedType}" in key "${key}": ${value}`);
        return value;
      }
    }
    
    // Default to '1' (Teatru) if not found
    console.log(`⚠️ No match found for institution type: "${typeText}", defaulting to "Teatru"`);
    return '1';
  };  // AI Search functionality for auto-completion
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți un nume pentru căutare' }));
      return;
    }
    if (isAiSearching) return;
    
    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    try {
      console.log('🔍 Starting AI search for institution:', aiSearchQuery);
      
      // Import aiService directly (nu mai folosim import dinamic)
      const aiService = require('../../services/aiService').default;
        // Get the data using searchInstitutionData which returns success/error status
      const result = await aiService.searchInstitutionData(aiSearchQuery);      if (result.success && result.data) {
        // Log received data for debugging
        console.log('✅ AI Search successful! Fields received:', 
          Object.keys(result.data).filter(k => result.data[k]).join(', '));
          
        // Store the search results for UI feedback
        const institutionData = result.data;
        
        // Process type field before updating form data - convert text type to ID
        if (institutionData.type && typeof institutionData.type === 'string' && isNaN(institutionData.type)) {
          const typeId = mapTypeToId(institutionData.type);
          console.log(`🔄 Mapped institution type "${institutionData.type}" to ID: ${typeId}`);
          institutionData.type = typeId;
        }
        
        // Create a complete processed data object with all fields properly formatted
        const processedData = {
          ...institutionData,
          // Make sure these problematic fields are correctly included with default values if missing
          short_name: institutionData.short_name || institutionData.name?.substring(0, 20) || '',
          type: institutionData.type || '1',
          country: institutionData.country || 'România',
          phone: institutionData.phone || '',
          description: institutionData.description || ''
        };
        
        // Store the processed results for UI feedback and future reference
        setAiSearchResults(processedData);
        
        // Log the applied data for verification
        console.log('📋 Applied AI data to form:');
        Object.keys(processedData).forEach(key => {
          if (processedData[key]) {
            console.log(`- ${key}: ${typeof processedData[key] === 'string' ? 
              (processedData[key].length > 50 ? 
                processedData[key].substring(0, 50) + '...' : 
                processedData[key]) : 
              processedData[key]}`);
          }
        });
        
        // Set form data with the AI results - use the complete replacement approach
        console.log('🔄 Applying complete form data update with AI results');
        setFormData(processedData);
        
        // Switch to Basic tab immediately to make populated fields visible
        setActiveTab('basic');
      } else {
        console.log('❌ AI Search failed:', result.error || 'No data found');
        setErrors(prev => ({ 
          ...prev, 
          aiSearch: result.error || 'Nu s-au găsit date pentru această instituție' 
        }));
        setAiSearchResults(null);
      }
    } catch (e) {
      console.error('❌ AI Search error:', e);
      setErrors(prev => ({ ...prev, aiSearch: 'Eroare la căutarea cu AI' }));
      setAiSearchResults(null);
    } finally {
      setIsAiSearching(false);
    }
  };
  
  const handleClearAiData = () => {
    setAiSearchResults(null);
    setAiSearchQuery('');
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    // Reset form to initial state or preserve default values
    if (institution) {
      // If editing an existing institution, restore original data using same mapping logic
      const originalData = {
        // Basic Information tab fields - Handle multiple possible field names
        name: institution.name || '',
        name_en: institution.name_en || institution.nameEn || '',
        short_name: institution.short_name || institution.shortName || '',
        
        // Handle type mapping - could be text or ID  
        type: institution.type_id || institution.typeId || institution.type || '',
        
        founded_year: institution.founded_year || institution.foundedYear || '',
        closed_year: institution.closed_year || institution.closedYear || '',
        isActive: institution.isActive !== undefined ? institution.isActive : true,
        
        // Description tab fields
        description: institution.description || institution.narrative || '',
        description_en: institution.description_en || institution.narrative_en || '',
        
        // Address & Contact tab fields - Handle multiple possible field names
        address: institution.address || '',
        city: institution.city || '',
        county: institution.county || '',
        country: institution.country || 'România',
        postal_code: institution.postal_code || institution.postalCode || '',
        phone: institution.phone || institution.telephone || '',
        email: institution.email || '',
        
        // External links tab fields - Handle URL mapping
        website: institution.website || institution.website_url || '',
        facebook: institution.facebook || institution.facebook_url || '',
        instagram: institution.instagram || institution.instagram_url || '',
        twitter: institution.twitter || institution.twitter_url || '',
        youtube: institution.youtube || institution.youtube_url || '',
        digital_library_url: institution.digital_library_url || '',
        wikipedia_url: institution.wikipedia_url || '',
        
        // Media fields
        image_url: institution.image_url || institution.imageUrl || '',
        
        // Additional content fields
        mission: institution.mission || '',
        vision: institution.vision || '',
        history: institution.history || '',
        awards: institution.awards || '',
        director: institution.director || '',
        capacity: institution.capacity || '',
        notable_productions: institution.notable_productions || '',
        activities: institution.activities || '',
        achievements: institution.achievements || '',
        
        // Include any custom/dynamic fields
        ...getInitialFormData()
      };
      
      console.log('🔄 Restoring original institution data:', originalData);
      setFormData(originalData);
    } else {
      // If creating a new institution, reset to empty form
      setFormData({
        name: '',
        name_en: '',
        short_name: '',
        type: '',
        founded_year: '',
        closed_year: '',
        description: '',
        description_en: '',
        address: '',
        city: '',
        country: 'România', // Default to România
        phone: '',
        email: '',
        website: '',
        facebook: '',
        instagram: '',
        twitter: '',
        youtube: '',
        image_url: '',
        isActive: true,
        ...getInitialFormData()
      });
    }
  };// Enhanced: Map form data to backend format with special handling for problematic fields
  const mapFormDataToBackend = (formData) => {
    // Do a specific check for the problematic fields
    console.log('🔄 mapFormDataToBackend - Checking problematic fields:');
    console.log('- short_name present:', !!formData.short_name);
    console.log('- type present:', !!formData.type, 'value:', formData.type);
    console.log('- country present:', !!formData.country);
    console.log('- phone present:', !!formData.phone);
    console.log('- description present:', !!formData.description, 'length:', formData.description?.length || 0);
      return {
      name: formData.name || '',
      name_en: formData.name_en || '',
      // Ensure type_id is properly parsed as a number with fallback
      type_id: formData.type ? parseInt(formData.type) || 1 : 1, 
      short_name: formData.short_name || '', // Add short_name explicitly to backend data
      county: formData.county || '',
      city: formData.city || '',
      postal_code: formData.postal_code || '',
      address: formData.address || '',
      country: formData.country || 'România', // Add country explicitly to backend data
      telephone: formData.phone || '', // Map phone to telephone with clear mapping
      fax: formData.fax || '',
      email: formData.email || '',
      website: formData.website || '',
      narrative: formData.description || '', // Map description to narrative
      narrative_en: formData.description_en || '',
      founded_year: formData.founded_year ? parseInt(formData.founded_year) : null,
      description: formData.short_description || '', // Keep separate from narrative
      director: formData.director || '',
      capacity: formData.capacity ? parseInt(formData.capacity) : null,
      wikipedia_url: formData.wikipedia_url || '',
      image_url: formData.image_url || '',
      facebook_url: formData.facebook || '', // Map facebook to facebook_url
      instagram_url: formData.instagram || '', // Map instagram to instagram_url
      youtube_url: formData.youtube || '', // Map youtube to youtube_url
      awards: formData.awards || '',
      history: formData.history || '',
      notable_productions: formData.notable_productions || '',
      activities: formData.activities || '',
      achievements: formData.achievements || '',
      is_public: formData.is_public, // Include public/private status
      // Include dynamic fields
      ...Object.keys(formData)
        .filter(key => !['name', 'name_en', 'short_name', 'type', 'county', 'city', 'postal_code', 'address', 'phone', 'fax', 'email', 'website', 'description', 'description_en', 'founded_year', 'director', 'capacity', 'wikipedia_url', 'image_url', 'facebook', 'instagram', 'youtube', 'awards', 'history', 'notable_productions', 'activities', 'achievements', 'isActive', 'country', 'twitter', 'is_public'].includes(key))
        .reduce((obj, key) => {
          obj[key] = formData[key];
          return obj;
        }, {})
    };
  };
  // Handle form submission with enhanced field validation and processing
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    setDynamicFieldsErrors({});
    
    const validationErrors = {};
    if (!formData.name.trim()) {
      validationErrors.name = 'Numele instituției este obligatoriu';
    }
    
    if (!formData.type) {
      validationErrors.type = 'Tipul instituției este obligatoriu';
    }
    
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      validationErrors.email = 'Adresa de email nu este validă';
    }
    
    if (formData.founded_year && (isNaN(formData.founded_year) || formData.founded_year < 1000 || formData.founded_year > new Date().getFullYear())) {
      validationErrors.founded_year = 'Anul înființării trebuie să fie valid';
    }
    
    if (formData.closed_year && (isNaN(formData.closed_year) || formData.closed_year < 1000 || formData.closed_year > new Date().getFullYear())) {
      validationErrors.closed_year = 'Anul închiderii trebuie să fie valid';
    }
    
    // Check for regular validation errors first
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }
    
    // Validate dynamic fields
    const dynamicFieldValidation = validateFields();
    if (!dynamicFieldValidation.isValid) {
      setDynamicFieldsErrors(dynamicFieldValidation.errors);
      setIsLoading(false);
      return;
    }
    
    try {
      // Log the problematic fields specifically to verify they exist before mapping
      console.log('🔍 Verifying problematic fields before mapping:');
      console.log('- Nume scurt:', formData.short_name);
      console.log('- Tip instituție (ID):', formData.type);
      console.log('- Țara:', formData.country);
      console.log('- Telefon:', formData.phone);
      console.log('- Descriere (length):', formData.description?.length || 0);
      
      // Fix any missing values for the problematic fields before mapping
      // This ensures they get saved even if they weren't properly populated
      const correctedFormData = {
        ...formData,
        // Make sure type is at least the default '1' (Teatru) if it's empty
        type: formData.type || '1',
        // Ensure short_name has a value if it's missing
        short_name: formData.short_name || formData.name?.substring(0, 20) || '',
        // Default country to România if missing
        country: formData.country || 'România',
        // Ensure phone is a string
        phone: formData.phone || '',
        // Ensure description is a string
        description: formData.description || ''
      };
      
      // Map form data to backend format before submitting
      const backendData = mapFormDataToBackend(correctedFormData);
      console.log('📤 Original form data:', formData);
      console.log('📤 Corrected form data:', correctedFormData);
      console.log('📤 Mapped backend data:', backendData);
      
      // Verify problematic fields are properly mapped in the backend data
      console.log('✅ Verification of problematic fields after mapping:');
      console.log('- Nume scurt (mapped?):', !!backendData.short_name);
      console.log('- Tip instituție (mapped to type_id):', backendData.type_id);
      console.log('- Țara (mapped?):', !!backendData.country);
      console.log('- Telefon (mapped to telephone):', backendData.telephone);
      console.log('- Descriere (mapped to narrative, length):', backendData.narrative?.length || 0);
      
      // Add a final verification that the backend data contains all necessary fields
      if (!backendData.type_id) {
        console.warn('⚠️ type_id is missing in backend data, setting default value');
        backendData.type_id = 1; // Default to Teatru if still missing
      }
      
      if (!backendData.short_name) {
        console.warn('⚠️ short_name is missing in backend data, setting default value');
        backendData.short_name = backendData.name?.substring(0, 20) || '';
      }
      
      if (!backendData.country) {
        console.warn('⚠️ country is missing in backend data, setting default value');
        backendData.country = 'România';
      }
      
      if (!backendData.telephone) {
        console.warn('⚠️ telephone is missing in backend data, setting to empty string');
        backendData.telephone = '';
      }
        if (!backendData.narrative) {
        console.warn('⚠️ narrative (description) is missing in backend data, setting to empty string');
        backendData.narrative = '';
      }
      
      // Add forceDuplicateCreation flag if we're proceeding with duplicate
      if (proceedWithDuplicate) {
        backendData.forceDuplicateCreation = true;
      }
      
      await onSubmit(backendData);
    } catch (error) {
      console.error('❌ Error submitting form:', error);
      
      // Handle duplicate detection
      if (error.status === 409 && error.data) {
        console.log('🔍 Duplicate detected:', error.data);
        setDuplicateWarning(error.data);
        setShowDuplicateModal(true);
        setIsLoading(false);
        return; // Don't show other errors when duplicate is detected
      }
      
      setErrors({ form: 'Eroare la salvarea instituției' });
    } finally {      setIsLoading(false);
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
    // Open the duplicate institution in a new tab
    window.open(`/institutions/${duplicateId}`, '_blank');
  };
  return (
    <div className="flex flex-col bg-white rounded-lg shadow h-[85vh] max-h-[800px]">
      {errors.form ? (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      ) : null}
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
        {/* AI Search Area - Only show if AI search is enabled */}
        {!searchLoading && searchEnabled && (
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
                placeholder="Introduceți numele instituției..." 
                className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                disabled={isAiSearching}
                autoComplete="off"
              />
              <button 
                type="button"
                onClick={handleAiSearch}
                disabled={isAiSearching || !aiSearchQuery.trim()}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1"
                title="Căutare cu inteligență artificială"
              >
                {isAiSearching ? (
                  <>
                    <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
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
              Introdu numele instituției pentru a căuta automat informații despre aceasta folosind AI.
            </p>
            {errors.aiSearch ? (
              <div className="mt-2 text-red-600 text-sm flex items-center gap-2">
                <i className="fas fa-exclamation-circle"></i>
                <span>{errors.aiSearch}</span>
              </div>
            ) : null}
            
            {aiSearchResults && !isAiSearching && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-green-700 font-medium mb-1">
                  <i className="fas fa-check-circle"></i>
                  <span>Informații găsite și pre-completate</span>
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  <p>S-au găsit informații despre "{aiSearchResults.name || aiSearchQuery}" și s-au completat automat în formular.</p>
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
            )}          </div>
        )}
          {/* Tabs Navigation with Size Toggle - Fixed below AI search */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1 min-w-0">
            <TabsNavigation 
              tabs={tabs} 
              activeTab={activeTab} 
              setActiveTab={setActiveTab} 
            />
          </div>
          
          {/* Size Toggle Button */}
          <div className="flex-shrink-0 ml-4">
            <SizeToggleButton 
              isLargeSize={isLargeSize}
              onToggle={toggleTextSize}
              className="flex-shrink-0"
            />
          </div>
        </div>

        {/* Tab Content - Scrollable area with proper height management */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0 max-h-[calc(100vh-300px)]">          {/* Basic Information Tab */}          {activeTab === 'basic' ? (
            <BasicInfoTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              typeOptions={typeOptions}
              previewImage={previewImage}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
              handleSwitchToUrl={handleSwitchToUrl}
              selectedGalleryImage={selectedGalleryImage}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          ) : null}          {/* Address & Contact Tab */}
          {activeTab === 'address' ? (
            <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
              <div className="space-y-6 bg-gray-50 rounded-lg p-6">
                {/* Address section */}
                <div>
                  <h3 className="text-base font-medium text-gray-900 mb-4 flex items-center gap-2">
                  </h3>
                  
                  {/* Two-column layout for address fields */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                          Adresa completă
                        </label>
                        <input
                          type="text"
                          name="address"
                          value={formData.address || ''}
                          onChange={handleChange}
                          placeholder="ex: Strada Teatrului Nr. 5"
                          className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                        />
                        {errors.address && <p className="text-red-500 text-sm">{errors.address}</p>}
                      </div>
                      
                      <div className="space-y-2">
                        <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                          Orașul
                        </label>
                        <input
                          type="text"
                          name="city"
                          value={formData.city || ''}
                          onChange={handleChange}
                          placeholder="ex: București"
                          className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                        />
                        {errors.city && <p className="text-red-500 text-sm">{errors.city}</p>}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                          Județul
                        </label>
                        <input
                          type="text"
                          name="county"
                          value={formData.county || ''}
                          onChange={handleChange}
                          placeholder="ex: Ilfov"
                          className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                        />
                        {errors.county && <p className="text-red-500 text-sm">{errors.county}</p>}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                            Cod poștal
                          </label>
                          <input
                            type="text"
                            name="postal_code"
                            value={formData.postal_code || ''}
                            onChange={handleChange}
                            placeholder="ex: 010101"
                            className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                          />
                          {errors.postal_code && <p className="text-red-500 text-sm">{errors.postal_code}</p>}
                        </div>
                        
                        <div className="space-y-2">
                          <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                            Țara
                          </label>
                          <input
                            type="text"
                            name="country"
                            value={formData.country || 'România'}
                            onChange={handleChange}
                            placeholder="ex: România"
                            className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                          />
                          {errors.country && <p className="text-red-500 text-sm">{errors.country}</p>}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact section */}
                <div>
                  <h3 className="text-base font-medium text-gray-900 mb-4 flex items-center gap-2">
                  </h3>
                  
                  {/* Two-column layout for contact fields */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                          Telefon principal
                        </label>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone || ''}
                          onChange={handleChange}
                          placeholder="ex: +40 21 123 4567"
                          className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                        />
                        {errors.phone && <p className="text-red-500 text-sm">{errors.phone}</p>}
                      </div>
                      
                      <div className="space-y-2">
                        <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                          Email oficial
                        </label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email || ''}
                          onChange={handleChange}
                          placeholder="ex: contact@teatru.ro"
                          className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                        />
                        {errors.email && <p className="text-red-500 text-sm">{errors.email}</p>}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className={`block font-medium text-gray-700 ${labelSizeClass}`}>
                          Fax
                        </label>
                        <input
                          type="tel"
                          name="fax"
                          value={formData.fax || ''}
                          onChange={handleChange}
                          placeholder="ex: +40 21 123 4568"
                          className={`w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${textSizeClass}`}
                        />
                        {errors.fax && <p className="text-red-500 text-sm">{errors.fax}</p>}
                      </div>
                      
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h4 className="text-sm font-medium text-blue-800 mb-2 flex items-center gap-2">
                          <i className="fas fa-info-circle text-blue-600"></i>
                          Informații utile
                        </h4>
                        <ul className="text-sm text-blue-700 space-y-1">
                          <li>• Folosește format internațional pentru telefon (+40)</li>
                          <li>• Verifică corectitudinea adresei de email</li>
                          <li>• Câmpurile opționale pot fi lăsate goale</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
            {/* Description Tab */}
          {activeTab === 'description' ? (            <DescriptionTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              aiSuggestions={null} // Don't show suggestions - we're auto-populating directly
              handleAiSuggestionApply={(suggestion) => {
                setFormData(prev => ({
                  ...prev,
                  description: suggestion
                }));
              }}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          ) : null}

          {/* Details and Structure Tab */}
          {activeTab === 'details' ? (
            <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
              <div className="space-y-6 bg-gray-50 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <i className="fas fa-info-circle text-blue-600"></i>
                  <h3 className="text-lg font-medium text-gray-900">Detalii și structură</h3>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <FormInput
                      label="Director/Manager"
                      name="director"
                      type="text"
                      value={formData.director || ''}
                      onChange={handleChange}
                      placeholder="ex: Ion Popescu"
                      error={errors.director}
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                    />
                    
                    <FormInput
                      label="Capacitate"
                      name="capacity"
                      type="number"
                      value={formData.capacity || ''}
                      onChange={handleChange}
                      placeholder="ex: 500"
                      error={errors.capacity}
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                    />
                    
                    <FormInput
                      label="Cod intern"
                      name="code"
                      type="text"
                      value={formData.code || ''}
                      onChange={handleChange}
                      placeholder="ex: TNB-001"
                      error={errors.code}
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                    />
                  </div>
                  
                  <div className="space-y-4">
                    <FormInput
                      label="Localizare detaliată"
                      name="location"
                      type="textarea"
                      value={formData.location || ''}
                      onChange={handleChange}
                      placeholder="Detalii despre localizare, orientare, accesibilitate"
                      error={errors.location}
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                      textareaRows={3}
                      autoResize={true}
                    />
                  </div>
                </div>
                
                <div className="w-full">
                  <FormInput
                    label="Istoric instituțional"
                    name="history"
                    type="textarea"
                    value={formData.history || ''}
                    onChange={handleChange}
                    placeholder="Istoricul instituției, evenimente importante, transformări majore"
                    error={errors.history}
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={6}
                    autoResize={true}
                  />
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-800 mb-2 flex items-center gap-2">
                    <i className="fas fa-info-circle text-blue-600"></i>
                    Informații utile
                  </h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Capacitatea se referă la numărul de locuri disponibile</li>
                    <li>• Istoricul poate include informații despre fondatori, renovări, evenimente importante</li>
                    <li>• Localizarea detaliată poate include informații despre accesibilitate și transport</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : null}

          {/* Programs and Activities Tab */}
          {activeTab === 'programs' ? (
            <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
              <div className="space-y-6 bg-gray-50 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <i className="fas fa-calendar text-blue-600"></i>
                  <h3 className="text-lg font-medium text-gray-900">Programe și activități</h3>
                </div>
                
                <div className="grid grid-cols-1 gap-6">
                  <FormInput
                    label="Activități principale"
                    name="activities"
                    type="textarea"
                    value={formData.activities || ''}
                    onChange={handleChange}
                    placeholder="Descrieți activitățile principale ale instituției: spectacole, evenimente, programe educaționale"
                    error={errors.activities}
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={5}
                    autoResize={true}
                  />
                  
                  <FormInput
                    label="Producții remarcabile"
                    name="notable_productions"
                    type="textarea"
                    value={formData.notable_productions || ''}
                    onChange={handleChange}
                    placeholder="Spectacole, producții sau evenimente care au marcat istoria instituției"
                    error={errors.notable_productions}
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={5}
                    autoResize={true}
                  />
                  
                  <FormInput
                    label="Realizări și performanțe"
                    name="achievements"
                    type="textarea"
                    value={formData.achievements || ''}
                    onChange={handleChange}
                    placeholder="Realizări artistice, performanțe notabile, recorduri, impact cultural"
                    error={errors.achievements}
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={5}
                    autoResize={true}
                  />
                  
                  <FormInput
                    label="Premii și distincții"
                    name="awards"
                    type="textarea"
                    value={formData.awards || ''}
                    onChange={handleChange}
                    placeholder="Premii obținute, distincții, recunoașteri oficiale"
                    error={errors.awards}
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={4}
                    autoResize={true}
                  />
                </div>
                
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-green-800 mb-2 flex items-center gap-2">
                    <i className="fas fa-lightbulb text-green-600"></i>
                    Sugestii pentru completare
                  </h4>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• Includeți cronologic producțiile remarcabile</li>
                    <li>• Menționați colaborările importante cu artiști renumiți</li>
                    <li>• Specificați premiile cu anul obținerii</li>
                    <li>• Descrieți impactul cultural și social al instituției</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : null}{/* Gallery Tab */}          {activeTab === 'gallery' ? (
            <GalleryTab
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
          ) : null}          {/* External Links Tab */}          {activeTab === 'external' ? (
            <ExternalLinksTab
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          ) : null}

          {/* Custom Fields Tab */}          {activeTab === 'custom' && dynamicFields.length > 0 ? (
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
              ) : (
                <DynamicFields
                  fields={dynamicFields}
                  formData={formData}
                  onChange={handleDynamicFieldChange}
                  errors={dynamicFieldsErrors}
                  disabled={false}
                />
              )}
            </div>
          ) : null}
        </div>

        {/* Submit Button - Fixed at bottom with proper spacing */}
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
          </button>        </div>
      </form>
      
      {/* Duplicate detection modal */}
      {showDuplicateModal && duplicateWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-96 overflow-y-auto">
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-t-lg">
              <div className="flex items-center gap-2">
                <i className="fas fa-exclamation-triangle text-yellow-600"></i>
                <h3 className="text-lg font-medium text-yellow-800">
                  Atenție: Instituție similară găsită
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
                    Instituții similare găsite:
                  </h4>
                  <div className="space-y-3">
                    {duplicateWarning.duplicates.map((duplicate, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {duplicate.name}
                            </p>
                            {duplicate.nameEn && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-language mr-1"></i>
                                EN: {duplicate.nameEn}
                              </p>
                            )}
                            {duplicate.city && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-map-marker-alt mr-1"></i>
                                {duplicate.city}
                                {duplicate.county && `, ${duplicate.county}`}
                              </p>
                            )}
                            {duplicate.type && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-building mr-1"></i>
                                Tip: {duplicate.type}
                              </p>
                            )}
                            {duplicate.foundedYear && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-calendar-alt mr-1"></i>
                                Înființată: {duplicate.foundedYear}
                              </p>
                            )}
                            {duplicate.address && (
                              <p className="text-xs text-gray-500 mt-2">
                                {duplicate.address}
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
              
              <div className="flex justify-end space-x-3 pt-6 border-t">
                <button 
                  onClick={handleCancelDuplicate}
                  className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors text-sm"
                >
                  Anulează
                </button>
                <button 
                  onClick={handleProceedWithDuplicate}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors text-sm flex items-center gap-2"
                >
                  <i className="fas fa-exclamation-triangle mr-2"></i>
                  Adaugă oricum
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstitutionForm;
