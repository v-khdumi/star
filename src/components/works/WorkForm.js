import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import aiSettingsService from '../../services/aiSettingsService';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import { useTextSizeToggle } from '../../hooks/useTextSizeToggle';
import apiAdapter from '../../services/apiAdapter';

// Import new component files
import TabsNavigation from './TabsNavigation';
import WorkBasicInfoTab from './WorkBasicInfoTab';
import WorkDescriptionTab from './WorkDescriptionTab';
import UnifiedGallery from '../galleries/UnifiedGallery';
import WorkExternalLinksTab from './WorkExternalLinksTab';
import DynamicFields from '../common/DynamicFields';
import SizeToggleButton from '../common/SizeToggleButton';
// FormInput removed - no longer used directly in WorkForm (moved to tab components)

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
  
  // State for loading
  const [isLoading, setIsLoading] = useState(false);
  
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
  // Dynamic options loaded from API
  const [categoryOptions, setCategoryOptions] = useState([
    { value: 1, label: 'Teatru' },
    { value: 2, label: 'Muzică' },
    { value: 3, label: 'Operă' },
    { value: 4, label: 'Operetă' },
    { value: 5, label: 'Balet' },
    { value: 6, label: 'Musical' },
    { value: 7, label: 'Roman' },
    { value: 8, label: 'Poezie' },
    { value: 9, label: 'Dramă' },
    { value: 10, label: 'Nuvelă' },
    { value: 11, label: 'Eseu' },
    { value: 12, label: 'Proză' }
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
    { value: 'altele', label: 'Altele' }  ]);// Tabs configuration
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-book' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    { id: 'gallery', label: 'Galerie', icon: 'fas fa-images' },
    { id: 'external', label: 'Linkuri externe', icon: 'fas fa-link' },
    // Only include custom fields tab if there are fields available
    ...(dynamicFields && dynamicFields.length > 0 ? [
      { id: 'custom', label: 'Câmpuri personalizate', icon: 'fas fa-cog' }
    ] : [])
  ];const [formData, setFormData] = useState({
    // Basic info - ONLY fields from __work schema
    name_ro: '',
    name_original: '',
    name_en: '',
    title: '',
    title_ro: '',
    title_en: '',
    original_title: '',
    author: '', // VARCHAR(255) - author name
    composer: '', // VARCHAR(255) - composer name (for music works)
    librettist: '', // VARCHAR(255) - librettist name (for music works)
    translator: '',
    category_id: '',
    country_id: '',
    genre: '',
    type: '',
    language: '',
    original_language: '',
    // Publication info
    publication_year: '',
    publication_place: '',
    publisher: '',
    isbn: '',
    edition: '',
    year_written: '',
    premiere_year: '',
    first_performed_date: '',
    year: '',
    // Structure details
    acts_count: '',
    number_of_acts: '',
    acts: '',
    characters: '',
    themes: '',
    // Location
    country: '',
    // Content
    description: '',
    description_en: '',
    description_ro: '',
    short_desc: '',
    short_desc_en: '',
    synopsis: '',
    synopsis_ro: '',
    synopsis_en: '',
    program_notes: '',
    notes_ro: '',
    notes_en: '',
    // Analysis
    historical_context: '',
    literary_analysis: '',
    critical_analysis: '',
    // Additional
    awards: '',
    adaptations: '',
    bibliography: '',
    // System fields
    code: '',
    slug: '',
    image_url: '',
    image: '',
    is_active: true,
    is_translation: false,
    institution_id: '',
    last_edit_date: '',
    last_edit_user_id: '',
    created_at: '',
    updated_at: '',
    status: '',
    internal_notes: '',
    // Gallery fields (frontend only)
    imageSourceType: 'url',
    selectedGalleryImageId: null,
    profileImageFromGallery: null,
    // External links - ONLY from __work schema
    wikipedia_url: '',
    imdb_url: '',
    goodreads_url: '',
    google_books_url: '',
    website_url: '',
    academia_url: '',
    jstor_url: '',
    youtube_url: '',
    podcast_url: ''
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
        composer: initialData.composer || '',
        librettist: initialData.librettist || '',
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
        
        // Load all filter options - now returns objects with {id, value, name, label}
        const filterOptions = await apiAdapter.getFilterOptions('works');
        console.log('📦 Filter options received:', filterOptions);
        
        // Load categories - handle both object format and string format
        if (filterOptions && filterOptions.categories) {
          const cats = filterOptions.categories.map(cat => {
            if (typeof cat === 'object') {
              return {
                value: cat.id || cat.value,
                label: cat.name || cat.label
              };
            }
            return { value: cat, label: cat };
          });
          console.log('✅ Categories loaded:', cats);
          setCategoryOptions(cats);
        }
        
        // Load genres - handle both string and object format
        if (filterOptions && filterOptions.genres) {
          const genreList = filterOptions.genres.map(genre => {
            if (typeof genre === 'object') {
              return {
                value: genre.value || genre.name || genre.id,
                label: genre.label || genre.name
              };
            }
            return { value: genre, label: genre };
          });
          setGenreOptions(genreList);
        }
        
        // Load languages - handle both string and object format
        if (filterOptions && filterOptions.languages) {
          const langList = filterOptions.languages.map(lang => {
            if (typeof lang === 'object') {
              return {
                value: lang.value || lang.name || lang.code,
                label: lang.label || lang.name
              };
            }
            return { value: lang, label: lang };
          });
          setLanguageOptions(langList);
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
  // OPTIMIZED: Memoized handleChange to prevent re-renders
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  }, []);

  // Gallery management functions
  
  // Select image from gallery as main image
  const handleSelectFromGallery = useCallback((galleryImage) => {
    setSelectedGalleryImage(galleryImage);
    setFormData(prev => ({
      ...prev,
      image_url: galleryImage.url,
      selectedGalleryImageId: galleryImage.id,
      profileImageFromGallery: true
    }));
    setPreviewImage(galleryImage.url);
    setImageSourceType('gallery');
  }, []);

  // Switch to URL input mode
  const handleSwitchToUrl = useCallback(() => {
    setImageSourceType('url');
    setSelectedGalleryImage(null);
    setFormData(prev => ({
      ...prev,
      profileImageFromGallery: false,
      selectedGalleryImageId: null
    }));
  }, []);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // CRITICAL FIX: Prevent multiple submissions with enhanced protection
    if (isLoading) {
      console.log('🚫 Form is already submitting, ignoring duplicate submission');
      return;
    }
    
    // Set loading state IMMEDIATELY to prevent race conditions
    setIsLoading(true);
    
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
        setIsLoading(false);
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
        setIsLoading(false);
        return; // Don't show other errors when duplicate is detected
      }
      
      setErrors({ form: 'A apărut o eroare la salvarea datelor.' });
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
    // Open the duplicate work in a new tab
    window.open(`/works/${duplicateId}`, '_blank');
  };
  // Handle adding new author
  const handleAddAuthor = () => {
    if (newAuthor.trim()) {
      setAuthors(prev => [...prev, { name: newAuthor.trim(), id: Date.now() }]);
      setNewAuthor('');
    }
  };

  // Handle removing author
  const handleRemoveAuthor = (authorId) => {
    setAuthors(prev => prev.filter(author => author.id !== authorId));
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
    <div className="bg-white rounded-lg shadow">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 text-xs">
          {errors.form}
        </div>
      )}
          <form onSubmit={handleSubmit} className="space-y-4">          {/* AI Search Area - Only show if AI search is enabled */}
        {!searchLoading && searchEnabled && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100 mb-4">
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
            onToggle={toggleTextSize}          />
        </div>

{/* Tab Content - Normal flow */}
        <div className="p-4">
          {activeTab === 'basic' && (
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

          {/* Publication and Content tabs REMOVED as per requirements */}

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
                <h3 className="text-xs font-medium text-gray-700 flex items-start gap-1">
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
          )}          {activeTab === 'gallery' && (isAdmin() || isEditor()) && (
            <UnifiedGallery
              entityType="work"
              entityId={work?.id}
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
          )}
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