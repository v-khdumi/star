import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useContentAccess } from '../../services/contentAccessService';
import { useAIEnabled } from '../../hooks/useAIEnabled';
import { useDynamicFields } from '../../hooks/useDynamicFields';

// Import form components
import FormInput from '../form/FormInput';
import DynamicFields from '../common/DynamicFields';

// Import new component files
import TabsNavigation from './TabsNavigation';
import BasicInfoTab from './BasicInfoTab';
import DescriptionTab from './DescriptionTab';
import ExternalLinksTab from './ExternalLinksTab';

const PersonForm = ({ 
  person = null, 
  editMode = false, 
  initialData = null, 
  onSubmit, 
  onCancel,
  buttonText = 'Salvează' 
}) => {
  const { isAdmin, isModerator } = useAuth();
  const { getAvailableInstitutions, getDefaultInstitution, addUserContext } = useContentAccess();
  const { aiEnabled } = useAIEnabled();
  const { fields: dynamicFields, loading: fieldsLoading, getInitialFormData, validateDynamicFields } = useDynamicFields('person');
  
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');

  // Tabs configuration - Include dynamic fields tab if there are custom fields
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-user' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    ...(isAdmin() || isModerator() ? [
      { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },    ] : []),
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    ...(dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-plus-circle' }
    ] : [])
  ];
  // **NEW**: Gallery management state
  const [imageGallery, setImageGallery] = useState([]);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [imageSourceType, setImageSourceType] = useState('url'); // 'url' or 'gallery'
  const [uploadingToGallery, setUploadingToGallery] = useState(false);
  const [galleryUploadProgress, setGalleryUploadProgress] = useState(0);
  
  // **NEW**: Institution management state
  const [availableInstitutions, setAvailableInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(true);

  // State for dynamic form validation errors
  const [dynamicFieldsErrors, setDynamicFieldsErrors] = useState({});

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    otherNames: '',
    qualification: '',
    profession: '',
    birthDate: '',
    deathDate: '',
    birthPlace: '',
    deathPlace: '',
    birthYear: '',
    deathYear: '',
    countriesOfActivity: [],
    nationality: '',
    biography: '',
    description: '',
    wikipediaUrl: '',
    imdbUrl: '',    
    cinemagiaProfil: '',
    imageUrl: '',
    // Institution field for access control
    institution_id: '',
    // NEW: Additional fields for enhanced AI data
    awards: '',
    education: '',
    careerHighlights: '',
    sex: '',
    isActive: true,
    showAiSearch: false,
    // **NEW**: Gallery fields
    imageSourceType: 'url', // 'url' or 'gallery'
    selectedGalleryImageId: null,
    profileImageFromGallery: null,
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
    }
  };

  // **NEW**: Gallery image upload functionality
  const handleGalleryImageUpload = async (files) => {
    if (!files || files.length === 0 || (!isAdmin() && !isModerator())) return;

    setUploadingToGallery(true);
    setGalleryUploadProgress(0);

    try {
      const uploadPromises = Array.from(files).map(async (file, index) => {        // 1. Upload imaginea la backend prin proxy
        const formDataUpload = new FormData();
        formDataUpload.append('image', file);
        // Poți adăuga title/description dacă vrei
        const uploadResp = await axios.post('/api/images/upload', formDataUpload, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setGalleryUploadProgress(prev => Math.max(prev, percentCompleted));
          }
        });
        if (!uploadResp.data.success || !uploadResp.data.file?.id) throw new Error('Upload failed');        // 2. Check if we have a person ID (editing existing person)
        const personId = person?.id;
        
        if (personId) {          // For existing persons, associate immediately
          const associateResp = await axios.post(`/api/person/${personId}/images`, {
            image_id: uploadResp.data.file.id
          });
          
          return {
            id: uploadResp.data.file.id,
            url: uploadResp.data.file.path || `/assets/${uploadResp.data.file.filename}`,
            filename: uploadResp.data.file.filename,
            uploadedAt: new Date().toISOString(),
            size: uploadResp.data.file.size,
            success: associateResp.data.success
          };
        } else {
          // For new persons, store as pending association (will be linked after person creation)
          return {
            id: uploadResp.data.file.id,
            url: uploadResp.data.file.path || `/assets/${uploadResp.data.file.filename}`,
            filename: uploadResp.data.file.filename,
            uploadedAt: new Date().toISOString(),
            size: uploadResp.data.file.size,
            success: true,
            pendingAssociation: true // Flag to indicate this needs to be associated later
          };
        }
      });      const results = await Promise.all(uploadPromises);
      setGalleryUploadProgress(100);

      // Adaugă imaginile noi la galerie
      const newImages = results.filter(result => result.success).map(result => ({
        id: result.id,
        url: result.url,
        filename: result.filename,
        uploadedAt: result.uploadedAt,
        size: result.size,
        pendingAssociation: result.pendingAssociation || false
      }));
      
      setImageGallery(prev => {
        const updatedGallery = [...prev, ...newImages];
        
        // Dacă nu există o imagine de profil selectată și tocmai am încărcat prima imagine
        if (newImages.length > 0 && !selectedGalleryImage && (!formData.imageUrl || formData.imageUrl.trim() === '')) {
          const firstImage = newImages[0];
          
          // Setează prima imagine încărcată ca imagine de profil
          setSelectedGalleryImage(firstImage);
          setFormData(prevFormData => ({
            ...prevFormData,
            imageSourceType: 'gallery',
            selectedGalleryImageId: firstImage.id,
            profileImageFromGallery: firstImage.url,
            imageUrl: firstImage.url
          }));
          setPreviewImage(firstImage.url);
          setImageSourceType('gallery');
          
          console.log('🖼️ Prima imagine încărcată a fost setată automat ca imagine de profil');
        }
        
        return updatedGallery;
      });
      
      const pendingCount = newImages.filter(img => img.pendingAssociation).length;
      const associatedCount = newImages.length - pendingCount;
      
      if (pendingCount > 0 && !person?.id) {
        console.log('✅ Gallery images uploaded successfully. Images will be associated with person after saving the form.');
      } else {
        console.log('✅ Gallery images uploaded and associated successfully:', associatedCount);
      }
    } catch (error) {
      if (error.response) {
        console.error('❌ Gallery upload failed:', error, error.response, error.response.data);
        alert('UPLOAD ERROR: ' + (error.response.status || '') + '\n' + JSON.stringify(error.response.data));
      } else if (error.request) {
        console.error('❌ Gallery upload failed (no response):', error, error.request);
        alert('UPLOAD ERROR: No response from server.');
      } else {
        console.error('❌ Gallery upload failed (other):', error);
        alert('UPLOAD ERROR: ' + error.message);
      }
      setErrors(prev => ({ ...prev, galleryUpload: 'Eroare la încărcarea imaginilor în galerie' }));
    } finally {
      setUploadingToGallery(false);
      setGalleryUploadProgress(0);
    }
  };
  // **NEW**: Select image from gallery as profile image
  const handleSelectFromGallery = (galleryImage) => {
    if (!isAdmin() && !isModerator()) return;
    setSelectedGalleryImage(galleryImage);
    setFormData(prev => ({
      ...prev,
      imageSourceType: 'gallery',
      selectedGalleryImageId: galleryImage.id,
      profileImageFromGallery: galleryImage.url,
      imageUrl: galleryImage.url // Update the actual imageUrl field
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
    }));
  };
  // **NEW**: Delete image from gallery
  const handleDeleteFromGallery = async (imageId) => {
    if (!isAdmin() && !isModerator()) return;

    try {
      await axios.delete(`/api/images/gallery/${imageId}`);
      setImageGallery(prev => prev.filter(img => img.id !== imageId));
      
      // If this was the selected profile image, reset to URL mode
      if (selectedGalleryImage?.id === imageId) {
        handleSwitchToUrl();
        setPreviewImage('/images/profile-placeholder.jpg');
        setFormData(prev => ({
          ...prev,
          imageUrl: '',
          imageSourceType: 'url',
          selectedGalleryImageId: null,
          profileImageFromGallery: null
        }));
      }
      
      console.log('✅ Image deleted from gallery:', imageId);
    } catch (error) {
      console.error('❌ Failed to delete gallery image:', error);
      setErrors(prev => ({ ...prev, galleryDelete: 'Eroare la ștergerea imaginii din galerie' }));
    }
  };

  // **NEW**: Load existing gallery images
  const loadGalleryImages = async (personId) => {
    if (!personId) return;

    try {
      const response = await axios.get(`/api/images/gallery/person/${personId}`);
      if (response.data.success) {
        setImageGallery(response.data.images || []);
      }
    } catch (error) {
      console.error('❌ Failed to load gallery images:', error);
    }
  };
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
    'Scenograf lumini', 'Traducător', 'Profesor', 'Critic teatral', 'Altele'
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
      try {        // Load institutions with access control
        setLoadingInstitutions(true);
        try {
          const institutionsResponse = await axios.get('/api/institutions');
          console.log('🏛️ Raw institutions response:', institutionsResponse.data);
          
          // Handle different response formats
          let allInstitutions = [];
          if (Array.isArray(institutionsResponse.data)) {
            allInstitutions = institutionsResponse.data;
          } else if (institutionsResponse.data?.institutions && Array.isArray(institutionsResponse.data.institutions)) {
            allInstitutions = institutionsResponse.data.institutions;
          } else if (institutionsResponse.data?.data && Array.isArray(institutionsResponse.data.data)) {
            allInstitutions = institutionsResponse.data.data;
          } else {
            console.warn('⚠️ Unexpected institutions API response format:', institutionsResponse.data);
            allInstitutions = [];
          }
          
          console.log('🏛️ Processed institutions array:', allInstitutions);
          const filteredInstitutions = getAvailableInstitutions(allInstitutions);
          console.log('🏛️ Filtered institutions for user:', filteredInstitutions);
          setAvailableInstitutions(filteredInstitutions || []);
          
          // Set default institution for new persons
          if (!person && filteredInstitutions && filteredInstitutions.length > 0) {
            const defaultInstitution = getDefaultInstitution();
            if (defaultInstitution) {
              setFormData(prev => ({
                ...prev,
                institution_id: defaultInstitution
              }));
            }
          }
        } catch (error) {
          console.error('Error loading institutions:', error);
          setAvailableInstitutions([]); // Ensure it's always an array
        } finally {
          setLoadingInstitutions(false);
        }
        
        const countriesResponse = await axios.get('/api/countries').catch(() => ({
          data: ['România', 'Franța', 'Germania', 'Italia', 'Spania', 
                'Marea Britanie', 'SUA', 'Canada', 'Rusia', 'Ucraina', 
                'Republica Moldova', 'Ungaria', 'Bulgaria', 'Serbia']
        }));
        // Ensure countryOptions is always an array
        const countriesData = Array.isArray(countriesResponse.data) ? countriesResponse.data : [];
        setCountryOptions(countriesData);
        
        // Load professions from API if available
        try {
          const professionsResponse = await axios.get('/api/professions');
          if (professionsResponse?.data && Array.isArray(professionsResponse.data) && professionsResponse.data.length > 0) {
            setProfessionOptions(professionsResponse.data);
          }
        } catch (err) {
          console.log('Using default professions list');
        }
          if (person) {
          const data = {
            firstName: person.firstName || person.first_name || '',
            lastName: person.lastName || person.last_name || '',
            otherNames: person.otherNames || person.other_names || '',
            qualification: person.qualification || person.qualifier || '',
            profession: person.profession || person.qualifier || '',
            birthDate: person.birthDate || person.birth_date ? new Date(person.birthDate || person.birth_date).toISOString().split('T')[0] : '',
            deathDate: person.deathDate || person.death_date ? new Date(person.deathDate || person.death_date).toISOString().split('T')[0] : '',
            birthPlace: person.birthPlace || person.birth_place || person.birth?.place || '',
            deathPlace: person.deathPlace || person.death_place || person.death?.place || '',
            birthYear: person.birthYear || person.birth_year || (person.birthDate || person.birth_date ? new Date(person.birthDate || person.birth_date).getFullYear() : ''),
            deathYear: person.deathYear || person.death_year || (person.deathDate || person.death_date ? new Date(person.deathDate || person.death_date).getFullYear() : ''),
            nationality: person.nationality || person.country || '',
            countriesOfActivity: person.countriesOfActivity || person.countries_of_activity || person.countries || [],
            description: person.description || person.biography || '',
            biography: person.biography || person.description || '',
            wikipediaUrl: person.wikipediaUrl || person.wikipedia_url || '',
            imdbUrl: person.imdbUrl || person.imdb_url || '',
            cinemagiaProfil: person.cinemagiaProfil || person.cinemagia_url || '',
            imageUrl: person.imageUrl || person.image_url || person.image || '',
            // AI enhanced fields
            awards: person.awards || '',
            education: person.education || '',
            achievements: person.achievements || '',
            careerHighlights: person.careerHighlights || person.career_highlights || '',
            sex: person.sex || person.gender || '',
            isActive: person.isActive !== undefined ? person.isActive : true,
            showAiSearch: false,
            // Gallery fields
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
  }, [person]); // Removed function dependencies to prevent infinite loop

  // Handle edit mode with initialData
  useEffect(() => {
    if (editMode && initialData) {
      const data = {
        firstName: initialData.firstName || initialData.first_name || '',
        lastName: initialData.lastName || initialData.last_name || '',
        otherNames: initialData.otherNames || initialData.other_names || '',
        qualification: initialData.qualification || initialData.qualifier || '',
        profession: initialData.profession || initialData.qualifier || '',
        birthDate: initialData.birthDate || initialData.birth_date ? new Date(initialData.birthDate || initialData.birth_date).toISOString().split('T')[0] : '',
        deathDate: initialData.deathDate || initialData.death_date ? new Date(initialData.deathDate || initialData.death_date).toISOString().split('T')[0] : '',
        birthPlace: initialData.birthPlace || initialData.birth_place || '',
        deathPlace: initialData.deathPlace || initialData.death_place || '',
        birthYear: initialData.birthYear || initialData.birth_year || '',
        deathYear: initialData.deathYear || initialData.death_year || '',
        nationality: initialData.nationality || '',
        countriesOfActivity: initialData.countriesOfActivity || [],
        description: initialData.description || initialData.biography || '',
        biography: initialData.biography || initialData.description || '',
        wikipediaUrl: initialData.wikipediaUrl || initialData.wikipedia_url || '',
        imdbUrl: initialData.imdbUrl || initialData.imdb_url || '',
        cinemagiaProfil: initialData.cinemagiaProfil || initialData.cinemagia_url || '',
        imageUrl: initialData.imageUrl || initialData.image_url || initialData.image || '',
        awards: initialData.awards || '',
        education: initialData.education || '',
        achievements: initialData.achievements || '',
        careerHighlights: initialData.careerHighlights || initialData.career_highlights || '',
        sex: initialData.sex || initialData.gender || '',
        isActive: initialData.isActive !== undefined ? initialData.isActive : true,
        showAiSearch: false,
        profileImageFromGallery: initialData.profileImageFromGallery || '',
        institution_id: initialData.institution_id || ''
      };
      setFormData(data);
      
      // Set image preview
      if (data.imageUrl) {
        const img = new Image();
        img.onload = () => setPreviewImage(data.imageUrl);
        img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
        img.src = data.imageUrl;
      }
    }
  }, [editMode, initialData]);

  // Image handling
  useEffect(() => {
    if (formData.imageUrl && formData.imageUrl.trim() !== '') {
      const img = new Image();
      img.onload = () => setPreviewImage(formData.imageUrl);
      img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
      img.src = formData.imageUrl;
    } else {
      setPreviewImage('/images/profile-placeholder.jpg');
    }
  }, [formData.imageUrl]);
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };
  
  // Handle adding and removing countries
  const handleAddCountry = () => {
    if (!newCountry.trim()) return;
    if (!formData.countriesOfActivity.includes(newCountry)) {
      setFormData(prev => ({
        ...prev,
        countriesOfActivity: [...prev.countriesOfActivity, newCountry]
      }));
    }
    setNewCountry('');
  };
  
  const handleRemoveCountry = (country) => {
    setFormData(prev => ({
      ...prev,
      countriesOfActivity: prev.countriesOfActivity.filter(c => c !== country)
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

  // AI Search functionality for auto-completion with form pre-population
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți un nume pentru căutare' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    try {
      console.log('🔍 Searching for person data:', aiSearchQuery);
      
      // Import aiService dynamically to avoid circular imports
      const aiService = (await import('../../services/aiService')).default;
      const result = await aiService.searchPersonData(aiSearchQuery);
      
      if (result.success && result.data) {
        const personData = result.data;
        setAiSearchResults(personData);
        console.log('✅ AI Search results:', personData);
          // Validate and clean location data
        const cleanBirthPlace = personData.birth_place || personData.birthPlace || '';
        const cleanDeathPlace = personData.death_place || personData.deathPlace || '';
        
        // Check for common location errors and provide warnings
        if (cleanBirthPlace.includes('Pârcon') && aiSearchQuery.toLowerCase().includes('creangă')) {
          console.warn('⚠️ Possible location error detected for Ion Creangă. Expected: Humulești, Neamț, România');
        }        // Auto-populate form with found data
        console.log('🔍 AI Data received:', personData);
        console.log('🔍 Mapping profession from:', personData.profession, 'or', personData.qualifier);
        console.log('🔍 Mapping sex from:', personData.sex, 'or', personData.gender);
        
        // Helper function to map AI sex values to dropdown values
        const mapSexValue = (sexValue) => {
          if (!sexValue) return '';
          const normalizedSex = sexValue.toLowerCase().trim();
          if (normalizedSex.includes('masculin') || normalizedSex.includes('bărbat') || normalizedSex === 'm') return 'M';
          if (normalizedSex.includes('feminin') || normalizedSex.includes('femeie') || normalizedSex === 'f') return 'F';
          return 'X'; // Alt/Nedefinit
        };
        
        // Helper function to map AI profession to available options
        const mapProfessionValue = (professionValue) => {
          if (!professionValue) return '';
          const normalizedProf = professionValue.toLowerCase().trim();
          
          // Check exact matches first
          const exactMatch = professionOptions.find(opt => 
            opt.toLowerCase() === normalizedProf
          );
          if (exactMatch) return exactMatch;
          
          // Check partial matches for common variations
          if (normalizedProf.includes('actor')) return 'Actor';
          if (normalizedProf.includes('regizor')) return 'Regizor';
          if (normalizedProf.includes('compozitor')) return 'Compozitor';
          if (normalizedProf.includes('dramaturg')) return 'Dramaturg';
          if (normalizedProf.includes('scenograf')) return 'Scenograf';
          if (normalizedProf.includes('coregraf')) return 'Coregraf';
          if (normalizedProf.includes('director')) return 'Director';
          if (normalizedProf.includes('critic')) return 'Critic';
          if (normalizedProf.includes('producător')) return 'Producător';
          if (normalizedProf.includes('profesor')) return 'Profesor';
          if (normalizedProf.includes('traducător')) return 'Traducător';
          
          // If no match found, try to add it to options and return it
          const newProfession = professionValue.trim();
          if (newProfession && !professionOptions.includes(newProfession)) {
            setProfessionOptions(prev => [...prev, newProfession]);
          }
          
          return newProfession;
        };
        
        setFormData(prev => ({
          ...prev,
          firstName: personData.first_name || personData.firstName || prev.firstName,
          lastName: personData.last_name || personData.lastName || prev.lastName,
          otherNames: personData.other_names || personData.otherNames || prev.otherNames,
          qualification: personData.qualification || prev.qualification,
          profession: mapProfessionValue(personData.profession || personData.qualifier) || prev.profession,
          birthDate: personData.birth_date || personData.birthDate || prev.birthDate,
          deathDate: personData.death_date || personData.deathDate || prev.deathDate,
          birthPlace: cleanBirthPlace || prev.birthPlace,
          deathPlace: cleanDeathPlace || prev.deathPlace,
          birthYear: personData.birth_year || personData.birthYear || prev.birthYear,          deathYear: personData.death_year || personData.deathYear || prev.deathYear,
          countriesOfActivity: personData.countries_of_activity || personData.countriesOfActivity || prev.countriesOfActivity,
          nationality: personData.nationality || prev.nationality,
          description: personData.description || prev.description,
          biography: personData.biography || prev.biography,
          wikipediaUrl: personData.wikipedia_url || personData.wikipediaUrl || prev.wikipediaUrl,
          imdbUrl: personData.imdb_url || personData.imdbUrl || prev.imdbUrl,
          imageUrl: personData.image_url || personData.imageUrl || personData.image || prev.imageUrl,
          sex: mapSexValue(personData.sex || personData.gender) || prev.sex,
          awards: personData.awards || prev.awards,
          education: personData.education || prev.education,
          careerHighlights: personData.career_highlights || personData.careerHighlights || prev.careerHighlights
        }));
        
        // Update image preview if found
        if (personData.image_url || personData.imageUrl || personData.image) {
          const imageUrl = personData.image_url || personData.imageUrl || personData.image;
          const img = new Image();
          img.onload = () => setPreviewImage(imageUrl);
          img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
          img.src = imageUrl;
        }
        
      } else {
        setErrors(prev => ({ 
          ...prev, 
          aiSearch: result.error || 'Nu s-au găsit informații pentru această persoană' 
        }));
        setAiSearchResults(null);
      }
    } catch (error) {
      console.error('❌ AI Search error:', error);
      setErrors(prev => ({ 
        ...prev, 
        aiSearch: 'A apărut o eroare la căutare. Încercați din nou.' 
      }));
      setAiSearchResults(null);
    } finally {
      setIsAiSearching(false);
    }  };
  const handleClearAiData = () => {
    setAiSearchResults(null);
    setAiSearchQuery('');
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    // Optionally reset form to default values, keeping only essential fields
    setFormData(prev => ({
      firstName: prev.firstName, // Keep current name
      lastName: prev.lastName,   // Keep current name
      otherNames: '',
      qualification: '',
      profession: '',
      birthDate: '',
      deathDate: '',
      birthPlace: '',
      deathPlace: '',
      birthYear: '',
      deathYear: '',
      nationality: '',
      countriesOfActivity: [],
      description: '',
      biography: '',
      wikipediaUrl: '',
      imdbUrl: '',
      cinemagiaProfil: '',
      imageUrl: '',
      awards: '',
      education: '',
      careerHighlights: '',
      sex: '',
      isActive: true,
      imageSourceType: 'url',
      selectedGalleryImageId: null,
      profileImageFromGallery: null
    }));
    
    // Reset image preview    setPreviewImage('/images/profile-placeholder.jpg');
  };

  // URL formatting helpers - Fixed Wikipedia URL generation
  const formatWikipediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    
    // Handle case where only the page name is provided
    let pageName = url;
    
    // Remove any Wikipedia base URL if partially provided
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
  
  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    setDynamicFieldsErrors({});
    
    const validationErrors = {};
    if (!formData.firstName) validationErrors.firstName = 'Prenumele este obligatoriu';
    if (!formData.lastName) validationErrors.lastName = 'Numele este obligatoriu';
    
    if (formData.birthDate && formData.deathDate) {
      const birthDate = new Date(formData.birthDate);
      const deathDate = new Date(formData.deathDate);
      if (birthDate > deathDate) {
        validationErrors.deathDate = 'Data decesului nu poate fi anterioară datei nașterii';
      }
    }

    // Validate dynamic fields
    const dynamicValidationErrors = validateDynamicFields(formData);
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }    if (Object.keys(dynamicValidationErrors).length > 0) {
      setDynamicFieldsErrors(dynamicValidationErrors);
      setIsLoading(false);
      return;
    }

    try {
      const submissionData = {
        ...formData,
        variants: personVariants,
        wikipediaUrl: formatWikipediaUrl(formData.wikipediaUrl),
        imdbUrl: formatImdbUrl(formData.imdbUrl),
        cinemagiaProfil: formatCinemagiaUrl(formData.cinemagiaProfil),
        // Add force flag if user chose to proceed with duplicate
        forceDuplicateCreation: proceedWithDuplicate
      };

      // Add user context and access control
      const finalSubmissionData = addUserContext(submissionData);

      // Submit the main form data
      const result = await onSubmit(finalSubmissionData);
      
      // If this is a new person creation and we have pending gallery images, associate them
      if (!person && result && result.id && imageGallery.length > 0) {
        const pendingImages = imageGallery.filter(img => img.pendingAssociation);
        
        if (pendingImages.length > 0) {
          console.log('🔗 Associating pending gallery images with new person:', result.id);
          
          try {
            // Associate each pending image with the newly created person
            const associationPromises = pendingImages.map(async (image) => {
              return await axios.post(`/person/${result.id}/images`, {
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
      }    } catch (error) {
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
  };

  return (
    <div className="flex flex-col bg-white rounded-lg shadow h-full">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      )}
          <form onSubmit={handleSubmit} className="flex flex-col h-full">
        
        {/* AI Search Area - Only show if AI is enabled */}
        {aiEnabled && (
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
          )}
          </div>
        )}
          {/* Tabs Navigation - Fixed below AI search */}        <TabsNavigation 
          tabs={tabs} 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
        />

        {/* Tab Content - Scrollable area */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Basic Information Tab */}
          {activeTab === 'basic' && (            <BasicInfoTab 
              formData={formData}              setFormData={setFormData}
              handleChange={handleChange}
              errors={errors}
              professionOptions={professionOptions}
              countryOptions={countryOptions}
              newCountry={newCountry}
              setNewCountry={setNewCountry}
              handleAddCountry={handleAddCountry}
              handleRemoveCountry={handleRemoveCountry}
              previewImage={previewImage}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
              selectedGalleryImage={selectedGalleryImage}              handleSwitchToUrl={handleSwitchToUrl}
              availableInstitutions={availableInstitutions}
              loadingInstitutions={loadingInstitutions}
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
          )}

          {/* Gallery Tab */}
          {activeTab === 'gallery' && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-0" style={{overflow: 'visible', maxHeight: 'none'}}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
                  <i className="fas fa-images text-gray-500"></i>
                  Galeria de imagini
                </h3>
              </div>
              {isAdmin() || isModerator() ? (
                <>
                  {/* Upload section */}
                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    <h4 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
                      <i className="fas fa-cloud-upload-alt text-gray-500"></i>
                      Încarcă imagini noi
                    </h4>
                    
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 transition-colors">
                      <input
                        type="file"
                        id="gallery-upload"
                        multiple
                        accept="image/*"
                        onChange={(e) => handleGalleryImageUpload(e.target.files)}
                        className="hidden"
                        disabled={uploadingToGallery}
                      />
                      <label
                        htmlFor="gallery-upload"
                        className={`cursor-pointer flex flex-col items-center gap-2 ${
                          uploadingToGallery ? 'pointer-events-none opacity-50' : ''
                        }`}
                      >
                        <i className="fas fa-images text-2xl text-gray-400"></i>
                        <div className="text-xs text-gray-600">
                          <p className="font-medium">
                            {uploadingToGallery ? 'Se încarcă...' : 'Faceți clic pentru a selecta imagini'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Acceptă: JPG, PNG, GIF • Maxim 5MB per imagine • Multiple imagini
                          </p>
                        </div>
                      </label>
                      
                      {uploadingToGallery && (
                        <div className="mt-3">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${galleryUploadProgress}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-gray-600 mt-1">{galleryUploadProgress}% încărcat</p>
                        </div>
                      )}
                    </div>
                    
                    {errors.galleryUpload && (
                      <div className="mt-2 text-red-600 text-xs flex items-center gap-1">
                        <i className="fas fa-exclamation-circle"></i>
                        <span>{errors.galleryUpload}</span>
                      </div>
                    )}
                  </div>

                  {/* Gallery grid */}
                  <div className="bg-white p-4 rounded-lg border border-gray-200">                    <h4 className="text-xs font-medium text-gray-700 mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <i className="fas fa-th text-gray-500"></i>
                        Galeria imaginilor ({imageGallery.length})
                      </span>
                      <div className="flex items-center gap-2">
                        {selectedGalleryImage && (
                          <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                            <i className="fas fa-check-circle text-xs mr-1"></i>
                            Imagine de profil selectată
                          </span>
                        )}
                        {selectedGalleryImage && (
                          <button
                            type="button"
                            onClick={handleSwitchToUrl}
                            className="text-xs text-gray-600 hover:text-gray-800 underline"
                            title="Reveniți la URL manual"
                          >
                            Folosește URL manual
                          </button>
                        )}
                      </div>
                    </h4>
                    
                    {imageGallery.length > 0 ? (
                      <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">                        {imageGallery.map((image) => (
                          <div
                            key={image.id}
                            className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer ${
                              selectedGalleryImage?.id === image.id
                                ? 'border-blue-500 shadow-lg'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => handleSelectFromGallery(image)}
                            title={`${selectedGalleryImage?.id === image.id ? 'Imagine de profil activă' : 'Faceți clic pentru a selecta ca imagine de profil'} - ${image.filename}`}
                          >
                            <img
                              src={image.url}
                              alt="Gallery"
                              className="w-full h-full object-cover"
                            />
                            
                            {/* Selection indicator */}
                            {selectedGalleryImage?.id === image.id && (
                              <div className="absolute inset-0 bg-blue-500 bg-opacity-20 flex items-center justify-center">
                                <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                                  <i className="fas fa-check text-xs"></i>
                                </div>
                              </div>
                            )}
                            
                            {/* Hover overlay with actions */}
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectFromGallery(image);
                                }}
                                className="bg-blue-500 text-white p-1.5 rounded-full hover:bg-blue-600 transition-colors"
                                title="Selectează ca imagine de profil"
                              >
                                <i className="fas fa-check text-xs"></i>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (window.confirm('Ștergeți această imagine din galerie?')) {
                                    handleDeleteFromGallery(image.id);
                                  }
                                }}
                                className="bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors"
                                title="Șterge din galerie"
                              >
                                <i className="fas fa-trash text-xs"></i>
                              </button>
                            </div>
                            
                            {/* Image info overlay */}
                            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                              <p className="truncate" title={image.filename}>
                                {image.filename}
                              </p>
                              {image.size && (
                                <p className="text-xs opacity-75">
                                  {(image.size / 1024).toFixed(1)} KB
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <i className="fas fa-images text-3xl text-gray-300 mb-2"></i>
                        <p className="text-xs">Nu există imagini în galerie</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Încărcați prima imagine folosind zona de mai sus
                        </p>
                      </div>
                    )}
                    
                    {errors.galleryDelete && (
                      <div className="mt-3 text-red-600 text-xs flex items-center gap-1">
                        <i className="fas fa-exclamation-circle"></i>
                        <span>{errors.galleryDelete}</span>
                      </div>
                    )}
                  </div>                  {/* Gallery instructions */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <h4 className="text-xs font-medium text-blue-800 mb-2 flex items-center gap-1">
                      <i className="fas fa-info-circle text-blue-600"></i>
                      Cum să folosești galeria
                    </h4>                    <ul className="text-xs text-blue-700 space-y-1">
                      <li className="flex items-start gap-1">
                        <span className="text-blue-500 mt-0.5">•</span>
                        <span>Încărcați multiple imagini deodată pentru a crea o galerie</span>
                      </li>
                      <li className="flex items-start gap-1">
                        <span className="text-blue-500 mt-0.5">•</span>
                        <span><strong>Faceți clic pe oricare imagine</strong> pentru a o selecta ca imagine de profil</span>
                      </li>
                      <li className="flex items-start gap-1">
                        <span className="text-blue-500 mt-0.5">•</span>
                        <span>Prima imagine încărcată este setată automat, dar <strong>puteți schimba oricând</strong></span>
                      </li>
                      <li className="flex items-start gap-1">
                        <span className="text-blue-500 mt-0.5">•</span>
                        <span>Imaginea selectată (cu bifa albastră) va fi folosită ca imagine de profil</span>
                      </li>
                      <li className="flex items-start gap-1">
                        <span className="text-blue-500 mt-0.5">•</span>
                        <span>Treceți cursorul peste imagini pentru a vedea opțiunile de ștergere</span>
                      </li>
                    </ul>
                  </div>
                </>
              ) : (
                <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
                  <i className="fas fa-lock text-3xl text-gray-300 mb-3"></i>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Acces restricționat
                  </h4>
                  <p className="text-xs text-gray-500">
                    Funcționalitatea galeriei de imagini este disponibilă doar pentru moderatori sau admini.
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    Pentru a obține acces, contactați un administrator.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Name Variants Tab */}
          {activeTab === 'variants' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-4">
              <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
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
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Tip
                    </label>
                    <select
                      name="variantType"
                      value={newVariant.variantType}
                      onChange={handleVariantChange}
                      className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
                    >
                      {variantTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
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
