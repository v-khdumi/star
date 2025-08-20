import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import aiSettingsService from '../../services/aiSettingsService';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import { useTextSizeToggle } from '../../hooks/useTextSizeToggle';
import apiAdapter from '../../services/apiAdapter';

// Import new component files
import TabsNavigation from './TabsNavigation';
import WorkBasicInfoTab from './WorkBasicInfoTab';
import WorkDescriptionTab from './WorkDescriptionTab';
import WorkGalleryTab from './WorkGalleryTab';
import WorkExternalLinksTab from './WorkExternalLinksTab';
import DynamicFields from '../common/DynamicFields';
import SizeToggleButton from '../common/SizeToggleButton';
import FormInput from '../form/FormInput';

const WorkForm = ({ 
  work = null, 
  editMode = false, 
  initialData = null, 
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
  } = useDynamicFields('work'); // Changed from 'works' to 'work'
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
    // State for errors
  const [errors, setErrors] = useState({});
  
  // Duplicate detection state
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [proceedWithDuplicate, setProceedWithDuplicate] = useState(false);
  
  // State for institutions
  const [availableInstitutions, setAvailableInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(false);
  
  // State for image handling
  const [imageSourceType, setImageSourceType] = useState('url');
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');
    // State for authors
  const [authors, setAuthors] = useState([]);
  
  // State for new author input
  const [newAuthor, setNewAuthor] = useState('');
    // AI Search state for auto-completion
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  
  // Gallery management state
  const [imageGallery, setImageGallery] = useState([]);
  const [uploadingToGallery, setUploadingToGallery] = useState(false);
  const [galleryUploadProgress, setGalleryUploadProgress] = useState(0);  // Dynamic options loaded from API
  const [categoryOptions, setCategoryOptions] = useState([
    { value: 1, label: 'Teatru' },
    { value: 2, label: 'Operă' },
    { value: 3, label: 'Roman' },
    { value: 4, label: 'Poezie' },
    { value: 5, label: 'Dramă' },
    { value: 6, label: 'Nuvelă' },
    { value: 7, label: 'Eseu' },
    { value: 8, label: 'Proză' },
    { value: 9, label: 'Operă' },
    { value: 10, label: 'Operetă' },
    { value: 11, label: 'Musical' },
    { value: 12, label: 'Balet' }
  ]);
  
  const [genreOptions, setGenreOptions] = useState([
    { value: 'drama', label: 'Dramă' },
    { value: 'comedie', label: 'Comedie' },
    { value: 'tragedie', label: 'Tragedie' },
    { value: 'roman', label: 'Roman' },
    { value: 'nuvela', label: 'Nuvelă' },
    { value: 'poezie', label: 'Poezie' }
  ]);
  
  const [languageOptions, setLanguageOptions] = useState([
    { value: 'romana', label: 'Română' },
    { value: 'engleza', label: 'Engleză' },
    { value: 'franceza', label: 'Franceză' },
    { value: 'germana', label: 'Germană' },
    { value: 'italiana', label: 'Italiană' },
    { value: 'spaniola', label: 'Spaniolă' },
    { value: 'rusa', label: 'Rusă' },
    { value: 'maghiara', label: 'Maghiară' },
    { value: 'bulgara', label: 'Bulgară' },
    { value: 'sarba', label: 'Sârbă' },
    { value: 'ucraineana', label: 'Ucraineană' },
    { value: 'altele', label: 'Altele' }
  ]);// Tabs configuration
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-book' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    { id: 'publication', label: 'Publicare', icon: 'fas fa-print' },
    { id: 'content', label: 'Conținut și analiză', icon: 'fas fa-search' },
    ...(isAdmin() || isEditor() ? [
      { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },
    ] : []),
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    // Only include custom fields tab if there are fields available
    ...(dynamicFields && dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-cog' }
    ] : [])
  ];
  const [formData, setFormData] = useState({
    // Basic info fields matching database schema exactly
    name_ro: '',
    name_original: '',
    title: '', // alias for name_ro
    original_title: '', // alias for name_original
    subtitle: '',
    author: '',
    author_id: '',
    category_id: '',
    country_id: '',
    genre: '',
    subgenre: '',
    type: '',
    language: '',
    original_language: '',
    // Publication info
    publication_year: '',
    publication_place: '',
    publisher: '',
    pages: '',
    isbn: '',
    // Dates and performance
    year_written: '',
    creation_year: '',
    premiere_year: '',
    first_performance_year: '',
    // Structure details
    acts_count: '',
    scenes_count: '',
    characters_count: '',
    duration_minutes: '',
    // Location
    city: '',
    country: '',
    // Content - matching database schema
    description: '',
    description_en: '',
    short_desc: '',
    short_desc_en: '',
    synopsis: '',
    notes: '',
    // Analysis and context
    historical_context: '',
    literary_analysis: '',
    reception_impact: '',
    notable_quotes: '',
    // Review and adaptation fields
    awards: '',
    reviews: '',
    adaptations: '',
    bibliography: '',
    // System fields
    code: '',
    image_url: '',
    is_active: true,
    show_ai_search: false,
    institution_id: '',
    last_edit_date: '',
    last_edit_user_id: '',
    created_at: '',
    updated_at: '',
    // Gallery fields
    imageSourceType: 'url', // 'url' or 'gallery'
    selectedGalleryImageId: null,
    profileImageFromGallery: null,
    // External links - matching database schema
    wikipedia_url: '',
    imdb_url: '',
    goodreads_url: '',
    google_books_url: '',
    amazon_url: '',
    cinemagia_url: '',
    website_url: '',
    library_url: '',
    academia_url: '',
    jstor_url: '',
    youtube_url: '',
    podcast_url: '',
    digital_library_url: '',
    other_urls_text: ''
  });

  // Handle edit mode with initialData
  useEffect(() => {
    if (editMode && initialData) {
      setFormData({
        nameRo: initialData.nameRo || initialData.name_ro || '',
        nameEn: initialData.nameEn || initialData.name_en || '',
        subtitle: initialData.subtitle || '',
        genre: initialData.genre || '',
        type: initialData.type || '',
        language: initialData.language || '',
        yearComposed: initialData.yearComposed || initialData.year_composed || '',
        yearFirstPerformed: initialData.yearFirstPerformed || initialData.year_first_performed || '',
        duration: initialData.duration || '',
        acts: initialData.acts || '',
        tableaux: initialData.tableaux || '',
        parts: initialData.parts || '',
        movements: initialData.movements || '',
        description: initialData.description || '',
        synopsis: initialData.synopsis || '',
        notes: initialData.notes || '',
        isActive: initialData.isActive !== undefined ? initialData.isActive : true,
        imageUrl: initialData.imageUrl || initialData.image_url || ''
      });

      // Set authors if available
      if (initialData.authors && Array.isArray(initialData.authors)) {
        setAuthors(initialData.authors);
      }

      // Set image preview
      if (initialData.imageUrl || initialData.image_url) {
        const imageUrl = initialData.imageUrl || initialData.image_url;
        setPreviewImage(imageUrl);
      }    }  }, [editMode, initialData]);

  // Load filter options on component mount
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        console.log('🔄 Loading work filter options...');
        
        // Load categories
        const categoriesResponse = await apiAdapter.getFilterOptions('works');
        if (categoriesResponse && categoriesResponse.categories) {
          setCategoryOptions(categoriesResponse.categories.map(cat => ({
            value: cat.id || cat.value,
            label: cat.name || cat.label
          })));
        }
        
        // Load genres
        if (categoriesResponse && categoriesResponse.genres) {
          setGenreOptions(categoriesResponse.genres.map(genre => ({
            value: genre.value || genre.name,
            label: genre.label || genre.name
          })));
        }
        
        // Load languages
        if (categoriesResponse && categoriesResponse.languages) {
          setLanguageOptions(categoriesResponse.languages.map(lang => ({
            value: lang.value || lang.name,
            label: lang.label || lang.name
          })));
        }
        
        console.log('✅ Work filter options loaded successfully');
        
      } catch (error) {
        console.error('❌ Error loading work filter options:', error);
        console.log('⚠️ Using fallback hardcoded work filter options');
        // Keep hardcoded values as fallback - they're already set in useState
      }
    };

    loadFilterOptions();
  }, []);

  // Load institutions based on user role
  useEffect(() => {
    const loadInstitutions = async () => {
      setLoadingInstitutions(true);
      try {
        const response = await apiAdapter.getInstitutions({ limit: 100 });
        
        if (response.success && response.data) {
          let institutions = response.data;
          
          // Apply access control based on user role
          const userInstitution = getUserInstitution();
          
          if (isEditor() && userInstitution) {
            // Editors can only see their own institution
            institutions = institutions.filter(inst => inst.id === userInstitution);
          }
          
          setAvailableInstitutions(institutions);
          
          // Auto-select institution for new works if user is editor
          if (!work && isEditor() && institutions.length > 0) {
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
    };

    if (isAdmin() || isEditor()) {
      loadInstitutions();
    }
  }, [isAdmin, isEditor, getUserInstitution, work]);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Basic validation
      const validationErrors = {};
      
      // Validate institution selection for admins and editors
      if ((isAdmin() || isEditor()) && !formData.institution_id) {
        validationErrors.institution_id = 'Selectarea instituției este obligatorie.';
      }
      
      // Validate dynamic fields
      const dynamicFieldValidation = validateFields(); // Changed from validateDynamicFields()
      if (!dynamicFieldValidation.isValid) {
        Object.assign(validationErrors, dynamicFieldValidation.errors);
      }
      
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }
      
      const submissionData = {
        ...formData,
        authors: authors,
        dynamicFields: dynamicValues,
        // Add force flag if user chose to proceed with duplicate
        forceDuplicateCreation: proceedWithDuplicate
      };

      console.log('Submitting work data:', submissionData);
      await onSubmit(submissionData);
      
    } catch (error) {
      console.error('Form submission error:', error);
      
      // Handle duplicate detection errors (HTTP 409)
      if (error.status === 409 && error.data) {
        console.log('🔍 Duplicate detected:', error.data);
        setDuplicateWarning(error.data);
        setShowDuplicateModal(true);
        return; // Don't show other errors when duplicate is detected
      }
      
      setErrors({ form: 'A apărut o eroare la salvarea datelor.' });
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
    // Open the duplicate work in a new tab
    window.open(`/works/${duplicateId}`, '_blank');
  };

  // Handle image source switch
  const handleSwitchToUrl = () => {
    setImageSourceType('url');
    setSelectedGalleryImage(null);
    setPreviewImage('/images/profile-placeholder.jpg');
  };

  // Handle adding new author
  const handleAddAuthor = () => {
    if (newAuthor.trim()) {
      setAuthors(prev => [...prev, { name: newAuthor.trim(), id: Date.now() }]);
      setNewAuthor('');
    }
  };  // Handle removing author
  const handleRemoveAuthor = (authorId) => {
    setAuthors(prev => prev.filter(author => author.id !== authorId));
  };

  // Gallery management functions
  const handleGalleryImageUpload = async (files) => {
    if (!isAdmin() && !isEditor()) return;
    if (!files || files.length === 0) return;

    setUploadingToGallery(true);
    setGalleryUploadProgress(0);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('image', file);
        formData.append('type', 'work');

        const response = await fetch('/api/images/gallery', {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          const result = await response.json();
          setImageGallery(prev => [...prev, result.image]);
        }

        setGalleryUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }
    } catch (error) {
      console.error('Error uploading to gallery:', error);
      setErrors(prev => ({ ...prev, galleryUpload: 'Eroare la încărcarea imaginilor' }));
    } finally {
      setUploadingToGallery(false);
      setGalleryUploadProgress(0);
    }
  };

  const handleSelectFromGallery = (image) => {
    if (!isAdmin() && !isEditor()) return;
    setSelectedGalleryImage(image);
    setFormData(prev => ({
      ...prev,
      image_url: image.url,
      imageSourceType: 'gallery'
    }));
    setPreviewImage(image.url);
    setImageSourceType('gallery');
  };

  const handleDeleteFromGallery = async (imageId) => {
    if (!isAdmin() && !isEditor()) return;

    try {
      const response = await fetch(`/api/images/gallery/${imageId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setImageGallery(prev => prev.filter(img => img.id !== imageId));
        if (selectedGalleryImage?.id === imageId) {
          setSelectedGalleryImage(null);
          setImageSourceType('url');
          setPreviewImage('/images/profile-placeholder.jpg');
        }
      }
    } catch (error) {
      console.error('Error deleting from gallery:', error);
      setErrors(prev => ({ ...prev, galleryDelete: 'Eroare la ștergerea imaginii' }));
    }
  };

  // AI Search functionality for auto-completion with form pre-population
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți numele unei opere pentru căutare' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    try {
      console.log('🔍 Searching for work data:', aiSearchQuery);
      
      // Import aiService dynamically to avoid circular imports
      const aiService = (await import('../../services/aiService')).default;
      const result = await aiService.searchWorkData(aiSearchQuery);
      
      if (result.success && result.data) {        const workData = result.data;
        setAiSearchResults(workData);        console.log('✅ AI Search results:', workData);
        console.log('📊 Available fields from AI:', Object.keys(workData).filter(key => workData[key] && workData[key] !== ''));
        console.log('📊 Fields with values:', Object.entries(workData).filter(([key, value]) => value && value !== '').map(([key, value]) => `${key}: ${typeof value === 'string' ? value.substring(0, 50) + (value.length > 50 ? '...' : '') : value}`));
        
        // Raw AI values for debugging
        console.log('🔍 Raw AI values for mapping:');
        console.log(`   - category: "${workData.category}"`);
        console.log(`   - genre: "${workData.genre}"`);
        console.log(`   - language: "${workData.language}"`);

        // Helper functions to map AI text values to dropdown values
        const mapCategoryToValue = (categoryText) => {
          if (!categoryText) return '';
          const normalizedText = categoryText.toLowerCase().trim();
          
          // Map AI text to database integer IDs (based on __work_category table)
          const categoryMapping = {
            'teatru': 1,           // ID 1: Teatru
            'literatură': 8,       // ID 8: Proză (closest match for Literature)
            'literatura': 8,       // ID 8: Proză (closest match for Literature)
            'poezie': 4,           // ID 4: Poezie
            'proză': 8,            // ID 8: Proză
            'proza': 8,            // ID 8: Proză
            'dramaturgie': 5,      // ID 5: Dramă
            'roman': 3,            // ID 3: Roman
            'drama': 5,            // ID 5: Dramă
            'dramă': 5,            // ID 5: Dramă
            'comedie': 1,          // ID 1: Teatru (comedy is a theater form)
            'tragedie': 1,         // ID 1: Teatru (tragedy is a theater form)
            'nuvelă': 6,           // ID 6: Nuvelă
          };
          
          console.log(`🔄 Mapping category "${categoryText}" -> ID ${categoryMapping[normalizedText] || 'NOT_FOUND'}"`)
          return categoryMapping[normalizedText] || '';
        };

        const mapGenreToValue = (genreText) => {
          if (!genreText) return '';
          const normalizedText = genreText.toLowerCase().trim();
          
          // Map AI text to dropdown values
          const genreMapping = {
            'dramă': 'drama',
            'drama': 'drama',
            'comedie': 'comedie',
            'comedy': 'comedie',
            'tragedie': 'tragedie',
            'tragedy': 'tragedie',
            'roman': 'roman',
            'novel': 'roman',
            'nuvelă': 'nuvela',
            'novella': 'nuvela',
            'nuvela': 'nuvela',
            'poezie': 'poezie',
            'poetry': 'poezie',
            'realism': 'roman', // Literary movement -> closest genre
            'romantism': 'poezie',
            'modernism': 'roman',
            'clasicism': 'drama'
          };
          
          console.log(`🔄 Mapping genre "${genreText}" -> "${genreMapping[normalizedText] || genreText.toLowerCase()}"`)
          return genreMapping[normalizedText] || genreText.toLowerCase();
        };

        const mapLanguageToValue = (languageText) => {
          if (!languageText) return '';
          const normalizedText = languageText.toLowerCase().trim();
          
          // Map AI text to dropdown values
          const languageMapping = {
            'română': 'romana',
            'romana': 'romana',
            'romanian': 'romana',
            'engleză': 'engleza',
            'engleza': 'engleza',
            'english': 'engleza',
            'franceză': 'franceza',
            'franceza': 'franceza',
            'french': 'franceza',
            'germană': 'germana',
            'germana': 'germana',
            'german': 'germana',
            'italiană': 'italiana',
            'italiana': 'italiana',
            'italian': 'italiana',
            'spaniolă': 'spaniola',
            'spaniola': 'spaniola',
            'spanish': 'spaniola',
            'rusă': 'rusa',
            'rusa': 'rusa',
            'russian': 'rusa'
          };
          
          console.log(`🔄 Mapping language "${languageText}" -> "${languageMapping[normalizedText] || normalizedText}"`)
          return languageMapping[normalizedText] || normalizedText;
        };

        // Map AI values to dropdown-compatible values
        const mappedCategoryId = mapCategoryToValue(workData.category);
        const mappedGenre = mapGenreToValue(workData.genre);
        const mappedLanguage = mapLanguageToValue(workData.language);

        console.log('🎯 Dropdown mapping results:');
        console.log(`   - category: "${workData.category}" -> "${mappedCategoryId}"`);
        console.log(`   - genre: "${workData.genre}" -> "${mappedGenre}"`);
        console.log(`   - language: "${workData.language}" -> "${mappedLanguage}"`);

        // Auto-populate form with found data - complete mapping
        setFormData(prev => ({
          ...prev,
          // Basic identification
          name_ro: workData.name_ro || workData.title || prev.name_ro,
          name_original: workData.name_original || workData.original_title || prev.name_original,
          subtitle: workData.subtitle || prev.subtitle,
          
          // Authors and classification (using mapped values)
          author: workData.author || prev.author,
          genre: mappedGenre || prev.genre,
          category_id: mappedCategoryId || workData.category_id || prev.category_id,          // Language and temporal info (using mapped values)
          language: mappedLanguage || prev.language,
          original_language: workData.original_language || prev.original_language,
          publication_year: workData.publication_year ? parseInt(workData.publication_year) || null : 
                          workData.year_written ? parseInt(workData.year_written) || null : 
                          prev.publication_year,
          publication_place: workData.publication_place || prev.publication_place,
          
          // Editorial information
          publisher: workData.publisher || prev.publisher,
          pages: workData.pages ? parseInt(workData.pages) || null : prev.pages,
          isbn: workData.isbn || workData.ISBN || prev.isbn,
          
          // Descriptions and content
          description: workData.description || workData.summary || prev.description,
          synopsis: workData.synopsis || workData.summary || prev.synopsis,
          notes: workData.notes || prev.notes,
          
          // Rich analysis fields
          historical_context: workData.historical_context || prev.historical_context,
          literary_analysis: workData.literary_analysis || workData.analysis || prev.literary_analysis,
          reception_impact: workData.reception_impact || workData.criticism || prev.reception_impact,
          notable_quotes: workData.notable_quotes || prev.notable_quotes,
          
          // Additional fields
          awards: workData.awards || prev.awards,
          reviews: workData.reviews || prev.reviews,
          adaptations: workData.adaptations || prev.adaptations,
          
          // Media and links
          image_url: workData.image_url || workData.imageUrl || workData.cover_image || prev.image_url,
          wikipedia_url: workData.wikipedia_url || workData.wikipediaUrl || prev.wikipedia_url,
          goodreads_url: workData.goodreads_url || prev.goodreads_url,
          google_books_url: workData.google_books_url || prev.google_books_url,
          amazon_url: workData.amazon_url || prev.amazon_url,
          cinemagia_url: workData.cinemagia_url || prev.cinemagia_url,
          website_url: workData.website_url || prev.website_url,
          library_url: workData.library_url || prev.library_url,
          academia_url: workData.academia_url || prev.academia_url,
          jstor_url: workData.jstor_url || prev.jstor_url,
          youtube_url: workData.youtube_url || prev.youtube_url,
          podcast_url: workData.podcast_url || prev.podcast_url,
          other_urls_text: workData.other_urls_text || prev.other_urls_text
        }));

        // Handle authors if provided
        if (workData.authors && Array.isArray(workData.authors)) {
          setAuthors(workData.authors.map((author, index) => ({
            id: Date.now() + index,
            name: typeof author === 'string' ? author : author.name || author.author
          })));
        } else if (workData.author && typeof workData.author === 'string') {
          setAuthors([{ id: Date.now(), name: workData.author }]);
        }        console.log('✅ Form populated with AI data');
        console.log('📝 Form state after AI population - checking key fields:');
        console.log('   - name_ro:', workData.name_ro || workData.title);
        console.log('   - subtitle:', workData.subtitle);
        console.log('   - description:', workData.description ? 'HAS VALUE' : 'EMPTY');
        console.log('   - author:', workData.author);
        console.log('   - genre:', workData.genre);
        console.log('   - category_id:', workData.category_id);
        console.log('   - language:', workData.language);
        console.log('   - original_language:', workData.original_language);
        console.log('   - publication_year:', workData.publication_year || workData.year_written);
        console.log('   - publication_place:', workData.publication_place);
        console.log('   - publisher:', workData.publisher);
        console.log('   - pages:', workData.pages);
        console.log('   - isbn:', workData.isbn || workData.ISBN);
        console.log('   - historical_context:', workData.historical_context ? 'HAS VALUE' : 'EMPTY');
        console.log('   - literary_analysis:', workData.literary_analysis ? 'HAS VALUE' : 'EMPTY');
        console.log('   - awards:', workData.awards ? 'HAS VALUE' : 'EMPTY');
        console.log('   - notes:', workData.notes ? 'HAS VALUE' : 'EMPTY');
        
      } else {
        setErrors(prev => ({ ...prev, aiSearch: result.error || 'Nu s-au găsit informații despre această operă.' }));
      }
    } catch (error) {
      console.error('❌ AI search error:', error);
      setErrors(prev => ({ ...prev, aiSearch: 'A apărut o eroare la căutarea informațiilor.' }));
    } finally {
      setIsAiSearching(false);
    }
  };  // Debug log to see what's happening with dynamic fields
  useEffect(() => {
    console.log('🔍 Work Form - Dynamic fields:', {
      fields: dynamicFields,
      fieldsLength: dynamicFields?.length,
      loading: dynamicFieldsLoading,
      entityType: 'work'
    });
  }, [dynamicFields, dynamicFieldsLoading]);  return (
    <div className="flex flex-col bg-white rounded-lg shadow h-[85vh] max-h-[800px]">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      )}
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
              placeholder="Introduceți numele operei..." 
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
            Introdu numele operei pentru a căuta automat informații despre aceasta folosind AI.
          </p>
          
          {errors.aiSearch && (
            <div className="mt-2 text-red-600 text-xs flex items-center gap-2">
              <i className="fas fa-exclamation-circle"></i>
              <span>{errors.aiSearch}</span>
            </div>
          )}
            {aiSearchResults && (
            <div className="mt-3 p-3 bg-blue-100 rounded-md border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <i className="fas fa-check-circle text-blue-600"></i>
                <span className="text-sm font-medium text-blue-700">Informații găsite</span>
              </div>
              <p className="text-xs text-blue-700">
                S-au găsit informații despre "{aiSearchResults.title || aiSearchResults.name_ro || aiSearchQuery}" și s-au completat automat în formular.
              </p>
            </div>
          )}
          </div>
        )}        {/* Tabs Navigation */}
        <div className="flex items-center justify-between">
          <TabsNavigation 
            tabs={tabs} 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
          />
          <SizeToggleButton 
            isLargeSize={isLargeSize}
            onToggle={toggleTextSize}
          />
        </div>{/* Tab Content - Flexbox to fill remaining space */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0 max-h-[calc(100vh-300px)]">          {activeTab === 'basic' && (
            <WorkBasicInfoTab 
              formData={formData}
              setFormData={setFormData}
              handleChange={handleChange}
              errors={errors}
              categoryOptions={categoryOptions}
              genreOptions={genreOptions}
              languageOptions={languageOptions}
              authors={authors}
              setAuthors={setAuthors}
              newAuthor={newAuthor}
              setNewAuthor={setNewAuthor}
              handleAddAuthor={handleAddAuthor}
              handleRemoveAuthor={handleRemoveAuthor}
              previewImage={previewImage}
              imageSourceType={imageSourceType}
              setImageSourceType={setImageSourceType}
              selectedGalleryImage={selectedGalleryImage}
              handleSwitchToUrl={handleSwitchToUrl}
              availableInstitutions={availableInstitutions}
              loadingInstitutions={loadingInstitutions}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}          {activeTab === 'description' && (
            <WorkDescriptionTab 
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}

          {/* Publication Tab */}
          {activeTab === 'publication' && (
            <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
              <div className="space-y-6 bg-gray-50 rounded-lg p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <FormInput
                      label="An publicare"
                      name="publication_year"
                      type="number"
                      value={formData.publication_year}
                      onChange={handleChange}
                      error={errors.publication_year}
                      placeholder="ex: 1603"
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                      compact={true}
                    />
                    
                    <FormInput
                      label="Editura"
                      name="publisher"
                      value={formData.publisher}
                      onChange={handleChange}
                      error={errors.publisher}
                      placeholder="ex: Editura Humanitas..."
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                      compact={true}
                    />

                    <FormInput
                      label="Loc publicare"
                      name="publication_place"
                      value={formData.publication_place}
                      onChange={handleChange}
                      error={errors.publication_place}
                      placeholder="ex: București, London..."
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                      compact={true}
                    />
                  </div>
                  
                  <div className="space-y-4">
                    <FormInput
                      label="Pagini"
                      name="pages"
                      type="number"
                      value={formData.pages}
                      onChange={handleChange}
                      error={errors.pages}
                      placeholder="ex: 350"
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                      compact={true}
                    />
                    
                    <FormInput
                      label="ISBN"
                      name="isbn"
                      value={formData.isbn}
                      onChange={handleChange}
                      error={errors.isbn}
                      placeholder="ex: 978-3-16-148410-0"
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                      compact={true}
                    />

                    <FormInput
                      label="Țară publicare"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      error={errors.country}
                      placeholder="ex: România, Franța..."
                      textSizeOverride={textSizeClass}
                      labelSizeOverride={labelSizeClass}
                      compact={true}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <FormInput
                    label="Note de publicare"
                    name="publication_notes"
                    type="textarea"
                    value={formData.publication_notes}
                    onChange={handleChange}
                    error={errors.publication_notes}
                    placeholder="Informații suplimentare despre publicare, ediții, etc."
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={3}
                    maxRows={10}
                    autoResize={true}
                    compact={true}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Content and Analysis Tab */}
          {activeTab === 'content' && (
            <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
              <div className="space-y-6 bg-gray-50 rounded-lg p-6">
                <div className="w-full">
                  <FormInput
                    label="Context istoric"
                    name="historical_context"
                    type="textarea"
                    value={formData.historical_context}
                    onChange={handleChange}
                    error={errors.historical_context}
                    placeholder="Contextul istoric în care a fost scrisă opera..."
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={3}
                    maxRows={12}
                    autoResize={true}
                    compact={true}
                  />
                </div>

                <div className="w-full">
                  <FormInput
                    label="Analiză literară"
                    name="literary_analysis"
                    type="textarea"
                    value={formData.literary_analysis}
                    onChange={handleChange}
                    error={errors.literary_analysis}
                    placeholder="Analiză literară, stilistică și tematică..."
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={4}
                    maxRows={15}
                    autoResize={true}
                    compact={true}
                  />
                </div>

                <div className="w-full">
                  <FormInput
                    label="Impact și recepție"
                    name="reception_impact"
                    type="textarea"
                    value={formData.reception_impact}
                    onChange={handleChange}
                    error={errors.reception_impact}
                    placeholder="Impactul și recepția operei..."
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={3}
                    maxRows={12}
                    autoResize={true}
                    compact={true}
                  />
                </div>

                <div className="w-full">
                  <FormInput
                    label="Teme principale"
                    name="themes"
                    type="textarea"
                    value={formData.themes}
                    onChange={handleChange}
                    error={errors.themes}
                    placeholder="Temele principale abordate în operă..."
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={3}
                    maxRows={12}
                    autoResize={true}
                    compact={true}
                  />
                </div>

                <div className="w-full">
                  <FormInput
                    label="Personaje principale"
                    name="characters"
                    type="textarea"
                    value={formData.characters}
                    onChange={handleChange}
                    error={errors.characters}
                    placeholder="Descrierea personajelor principale..."
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={3}
                    maxRows={12}
                    autoResize={true}
                    compact={true}
                  />
                </div>

                <div className="w-full">
                  <FormInput
                    label="Citate notabile"
                    name="notable_quotes"
                    type="textarea"
                    value={formData.notable_quotes}
                    onChange={handleChange}
                    error={errors.notable_quotes}
                    placeholder="Citate memorabile din operă..."
                    textSizeOverride={textSizeClass}
                    labelSizeOverride={labelSizeClass}
                    textareaRows={3}
                    maxRows={12}
                    autoResize={true}
                    compact={true}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'external' && (
            <WorkExternalLinksTab 
              formData={formData}
              handleChange={handleChange}
              textSizeOverride={textSizeClass}
              labelSizeOverride={labelSizeClass}
            />
          )}{activeTab === 'custom' && dynamicFields && dynamicFields.length > 0 && (
            <div className="h-full">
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
            </div>
          )}

          {activeTab === 'gallery' && (isAdmin() || isEditor()) && (
            <WorkGalleryTab 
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
          )}
        </div>        {/* Form Actions - Fixed at bottom */}
        <div className="flex justify-end space-x-4 pt-4 border-t bg-gray-50 px-4 py-3 flex-shrink-0">
          <button
            type="button"
            onClick={onCancel || (() => window.history.back())}
            className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors text-sm"
          >
            Anulează
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
          >
            {buttonText}          </button>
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
                  Atenție: Lucrare similară găsită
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
                    Lucrări similare găsite:
                  </h4>
                  <div className="space-y-3">
                    {duplicateWarning.duplicates.map((duplicate, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {duplicate.title || duplicate.name}
                            </p>
                            {duplicate.author && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-user mr-1"></i>
                                Autor: {duplicate.author}
                              </p>
                            )}
                            {duplicate.publication_year && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-calendar-alt mr-1"></i>
                                An publicare: {duplicate.publication_year}
                              </p>
                            )}
                            {duplicate.genre && (
                              <p className="text-xs text-gray-600 mt-1">
                                <i className="fas fa-tags mr-1"></i>
                                Gen: {duplicate.genre}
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
                  Adaugă oricum lucrarea
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkForm;