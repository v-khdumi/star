import React, { useState, useEffect } from 'react';
import axios from 'axios';
import apiClient from '../../services/apiClient';
import FormInput from '../form/FormInput';
import { useAuth } from '../../context/AuthContext';
import Modal from '../Modal';
import PersonForm from '../persons/PersonForm.new';
import Button from '../common/Button';
import aiService from '../../services/aiService';

const WorkForm = ({ work = null, onSubmit, buttonText = 'Salvează' }) => {
  const { user } = useAuth();
  
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');
  
  // Tabs configuration - Standardized with other forms
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-info-circle' },
    { id: 'content', label: 'Conținut & Descriere', icon: 'fas fa-file-alt' },
    { id: 'authors', label: 'Autori', icon: 'fas fa-users' },
    { id: 'images', label: 'Imagini', icon: 'fas fa-images' },
    { id: 'links', label: 'Linkuri externe', icon: 'fas fa-link' }
  ];
    // State for form data - Complete coverage of database schema
  const [formData, setFormData] = useState({
    title: '',
    originalTitle: '',
    language: '',
    yearWritten: '',
    publicationYear: '',
    description: '',
    genre: '',
    imageUrl: '',
    fileUrl: '',
    isActive: true
  });
  
  // State for form errors and loading states
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [authors, setAuthors] = useState([]);
  const [workAuthors, setWorkAuthors] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [genres, setGenres] = useState([]);  // Initialize as empty array to prevent map errors
  const [showPersonModal, setShowPersonModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [workPerformances, setWorkPerformances] = useState([]);
  
  // State for managing work images
  const [workImages, setWorkImages] = useState([]);
  const [newImage, setNewImage] = useState({ imageUrl: '', caption: '', source: '' });
  
  // State for managing external links
  const [externalLinks, setExternalLinks] = useState([]);
  const [newLink, setNewLink] = useState({ title: '', url: '' });
  
  // AI search state
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  
  // Preview image
  const [previewImage, setPreviewImage] = useState('/images/work-placeholder.jpg');
  const [selectedPersonSearch, setSelectedPersonSearch] = useState('');
  const [searchResultAuthors, setSearchResultAuthors] = useState([]);
  const [selectedAuthor, setSelectedAuthor] = useState(null);
  
  // Static data for dropdowns
  const languageOptions = [
    { value: 'română', label: 'Română' },
    { value: 'maghiară', label: 'Maghiară' },
    { value: 'germană', label: 'Germană' },
    { value: 'engleză', label: 'Engleză' },
    { value: 'franceză', label: 'Franceză' },
    { value: 'italiană', label: 'Italiană' },
    { value: 'spaniolă', label: 'Spaniolă' },
    { value: 'rusă', label: 'Rusă' },
    { value: 'greacă', label: 'Greacă' },
    { value: 'latină', label: 'Latină' },
    { value: 'altele', label: 'Altele' },
  ];
  
  const genreOptions = [
    'Dramă',
    'Comedie',
    'Tragedie',
    'Tragicomedy',
    'Monodramă',
    'Musical',
    'Istoric',
    'Romantic',
    'Satiră',
    'Biografie',
    'Contemporan',
    'Absurd',
    'Experimentală',
    'Poezie dramatică',
    'Realism magic',
    'Science Fiction',
    'Fantezie',
    'Social',
    'Politic',
    'Thriller',
    'Mister',
    'Altele'
  ];
  
  const authorRoleOptions = [
    { value: 'author', label: 'Autor' },
    { value: 'coauthor', label: 'Co-autor' },
    { value: 'translator', label: 'Traducător' },
    { value: 'adapter', label: 'Adaptator' },
    { value: 'editor', label: 'Editor' },
    { value: 'contributor', label: 'Contributor' },
  ];
  
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Fetch languages from API
        try {
          const languagesResponse = await apiClient.get('/api/languages');
          if (languagesResponse?.data?.length > 0) {
            setLanguages(languagesResponse.data);
          }
        } catch (error) {
          console.log('Using default language list');
        }
        
        // Fetch genres from API
        try {
          const genresResponse = await apiClient.get('/api/genres');
          if (genresResponse?.data && Array.isArray(genresResponse.data) && genresResponse.data.length > 0) {
            setGenres(genresResponse.data);
          } else {
            setGenres(genreOptions || []);
          }
        } catch (error) {
          console.log('Using default genre list');
          setGenres(genreOptions || []);
        }
        
        // Load work data if editing
        if (work) {
          const data = {
            title: work.title || '',
            originalTitle: work.originalTitle || '',
            language: work.language || '',
            yearWritten: work.yearWritten || '',
            publicationYear: work.publicationYear || '',
            description: work.description || '',
            genre: work.genre || '',
            imageUrl: work.imageUrl || '',
            fileUrl: work.fileUrl || '',
            isActive: work.isActive !== undefined ? work.isActive : true
          };
          
          setFormData(data);
          
          // Load image preview if available
          if (data.imageUrl) {
            const img = new Image();
            img.onload = () => setPreviewImage(data.imageUrl);
            img.onerror = () => setPreviewImage('/images/work-placeholder.jpg');
            img.src = data.imageUrl;
          }
          
          // Load work authors if available
          if (work.authors && Array.isArray(work.authors)) {
            setWorkAuthors(work.authors);
          }
          
          // Load work images if available
          if (work.images && Array.isArray(work.images)) {
            setWorkImages(work.images);
          }
          
          // Load external links if available
          if (work.externalLinks && Array.isArray(work.externalLinks)) {
            setExternalLinks(work.externalLinks);
          }
          
          // Load work performances if available
          if (work.performances && Array.isArray(work.performances)) {
            setWorkPerformances(work.performances);
          }
        }
        
        // Fetch list of available authors
        try {
          const authorsResponse = await apiClient.get('/api/persons?role=author');
          if (authorsResponse?.data?.length > 0) {
            setAuthors(authorsResponse.data);
          }
        } catch (error) {
          console.log('Could not fetch authors list');
        }
      } catch (error) {
        console.error('Error loading form data:', error);
      }
      setIsLoading(false);
    };
    
    fetchData();
  }, [work]);
  
  useEffect(() => {
    if (formData.imageUrl && formData.imageUrl.trim() !== '') {
      const img = new Image();
      img.onload = () => setPreviewImage(formData.imageUrl);
      img.onerror = () => setPreviewImage('/images/work-placeholder.jpg');
      img.src = formData.imageUrl;
    } else {
      setPreviewImage('/images/work-placeholder.jpg');
    }
  }, [formData.imageUrl]);
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };
  
  // Search for authors
  const handleAuthorSearch = async () => {
    if (!selectedPersonSearch.trim()) {
      setErrors(prev => ({ ...prev, authorSearch: 'Introduceți un nume pentru căutare' }));
      return;
    }
    
    try {
      const response = await apiClient.get(`/api/persons/search?q=${encodeURIComponent(selectedPersonSearch)}`);
      setSearchResultAuthors(response.data);
      
      if (response.data.length === 0) {
        setErrors(prev => ({ ...prev, authorSearch: 'Nu s-a găsit niciun autor cu acest nume' }));
      } else {
        setErrors(prev => ({ ...prev, authorSearch: '' }));
      }
    } catch (error) {
      console.error('Author search error:', error);
      setErrors(prev => ({ ...prev, authorSearch: 'Eroare la căutarea autorilor' }));
    }
  };
  
  // Handle adding author to work
  const handleAddAuthor = () => {
    if (!selectedAuthor) {
      setErrors(prev => ({ ...prev, authorAdd: 'Selectați un autor' }));
      return;
    }
    
    // Check if author is already added
    if (workAuthors.some(author => author.id === selectedAuthor.id)) {
      setErrors(prev => ({ ...prev, authorAdd: 'Autorul este deja adăugat' }));
      return;
    }
    
    // Add author with default role
    setWorkAuthors(prev => [...prev, { 
      ...selectedAuthor, 
      role: 'author',
      id: selectedAuthor.id || Date.now()
    }]);
    
    // Reset selection
    setSelectedAuthor(null);
    setSelectedPersonSearch('');
    setSearchResultAuthors([]);
    setErrors(prev => ({ ...prev, authorAdd: '', authorSearch: '' }));
  };
  
  // Handle removing author from work
  const handleRemoveAuthor = (id) => {
    setWorkAuthors(prev => prev.filter(author => author.id !== id));
  };
  
  // Handle changing author role
  const handleAuthorRoleChange = (id, role) => {
    setWorkAuthors(prev => prev.map(author => {
      if (author.id === id) {
        return { ...author, role };
      }
      return author;
    }));
  };
  
  // Handle person modal
  const handleAddNewAuthor = () => {
    setShowPersonModal(true);
  };
  
  const handlePersonSubmit = async (personData) => {
    try {
      const response = await apiClient.post('/api/persons', personData);
      const newAuthor = response.data;
      
      // Add new author to work authors
      setWorkAuthors(prev => [...prev, { 
        ...newAuthor, 
        role: 'author',
        id: newAuthor.id || Date.now()
      }]);
      
      // Add to authors list
      setAuthors(prev => [...prev, newAuthor]);
      
      setShowPersonModal(false);
    } catch (error) {
      console.error('Error saving new person:', error);
      setErrors(prev => ({ ...prev, personForm: 'Eroare la salvarea persoanei' }));
    }
  };
  
  // Handle work images
  const handleImageChange = (e) => {
    const { name, value } = e.target;
    setNewImage(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAddImage = () => {
    if (!newImage.imageUrl.trim()) {
      setErrors(prev => ({ ...prev, imageUrl: 'URL-ul imaginii este obligatoriu' }));
      return;
    }
    
    setWorkImages(prev => [...prev, { ...newImage, id: Date.now() }]);
    setNewImage({ imageUrl: '', caption: '', source: '' });
    setErrors(prev => ({ ...prev, imageUrl: '' }));
  };
  
  const handleRemoveImage = (id) => {
    setWorkImages(prev => prev.filter(image => image.id !== id));
  };
  
  // Handle external links
  const handleLinkChange = (e) => {
    const { name, value } = e.target;
    setNewLink(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAddLink = () => {
    if (!newLink.url.trim()) {
      setErrors(prev => ({ ...prev, linkUrl: 'URL-ul linkului este obligatoriu' }));
      return;
    }
    
    setExternalLinks(prev => [...prev, { ...newLink, id: Date.now() }]);
    setNewLink({ title: '', url: '' });
    setErrors(prev => ({ ...prev, linkUrl: '' }));
  };
  
  const handleRemoveLink = (id) => {
    setExternalLinks(prev => prev.filter(link => link.id !== id));
  };
  
  // Format URL helper
  const formatUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `https://${url}`;
  };
  
  // Enhanced AI auto-completion with one-click data population
  const handleOneClickAiCompletion = async () => {
    if (!formData.title && !aiSearchQuery) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți titlul lucrării în căutare sau completați titlul în formular' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    setAiSearchResults(null);

    try {
      // Use either the search query or the form title
      const searchTitle = aiSearchQuery.trim() || formData.title.trim();
      
      // Use the enhanced aiService method for work completion
      const enhancedFormData = await aiService.autoCompleteWorkForm(searchTitle, formData);
      
      // Apply the enhanced data with proper structure mapping
      setFormData(prev => ({
        ...prev,
        title: enhancedFormData.title || prev.title,
        originalTitle: enhancedFormData.originalTitle || prev.originalTitle,
        language: enhancedFormData.language || prev.language,
        yearWritten: enhancedFormData.yearWritten || enhancedFormData.writtenYear || prev.yearWritten,
        publicationYear: enhancedFormData.publicationYear || enhancedFormData.publishedYear || prev.publicationYear,
        description: enhancedFormData.description || enhancedFormData.summary || prev.description,
        genre: enhancedFormData.genre || prev.genre,
        imageUrl: enhancedFormData.imageUrl || prev.imageUrl
      }));
      
      setAiSearchResults({ workData: enhancedFormData });
      setAiSearchQuery(searchTitle);

      // Update image preview if available
      if (enhancedFormData.imageUrl) {
        const img = new Image();
        img.onload = () => setPreviewImage(enhancedFormData.imageUrl);
        img.onerror = () => setPreviewImage('/images/work-placeholder.jpg');
        img.src = enhancedFormData.imageUrl;
      }

      // If authors are found, add them to work authors
      if (enhancedFormData.authors && Array.isArray(enhancedFormData.authors)) {
        const newAuthors = enhancedFormData.authors.map(author => ({
          id: Date.now() + Math.random(),
          firstName: author.firstName || author.name?.split(' ')[0] || author,
          lastName: author.lastName || author.name?.split(' ').slice(1).join(' ') || '',
          role: 'author'
        }));
        setWorkAuthors(prev => [...prev, ...newAuthors]);
      }

    } catch (error) {
      console.error('One-click AI completion error:', error);
      setErrors(prev => ({ ...prev, aiSearch: 'Eroare la completarea automată. Încercați din nou.' }));
    } finally {
      setIsAiSearching(false);
    }
  };

  // Clear AI results and reset relevant form fields
  const handleClearAiData = () => {
    setFormData(prev => ({
      title: prev.title, // Keep the title
      originalTitle: '',
      language: '',
      yearWritten: '',
      publicationYear: '',
      description: '',
      genre: '',
      imageUrl: '',
      fileUrl: '',
      isActive: true
    }));

    setAiSearchResults(null);
    setAiSearchQuery('');
    setWorkAuthors([]);
    setWorkImages([]);
    setPreviewImage('/images/work-placeholder.jpg');
    setErrors(prev => ({ ...prev, aiSearch: '' }));
  };

  // AI search functionality
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți titlul lucrării pentru căutare' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));

    try {
      const workData = await aiService.searchWorkData(aiSearchQuery);
      setAiSearchResults({ workData });
    } catch (error) {
      console.error('AI search error:', error);
      setErrors(prev => ({ ...prev, aiSearch: 'Eroare la căutarea cu AI. Încercați din nou.' }));
    } finally {
      setIsAiSearching(false);
    }
  };
  
  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    
    // Validate form
    const validationErrors = {};
    if (!formData.title) validationErrors.title = 'Titlul lucrării este obligatoriu';
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }
    
    try {
      // Prepare submission data
      const submissionData = {
        ...formData,
        authors: workAuthors,
        images: workImages,
        externalLinks: externalLinks,
        performances: workPerformances
      };
      
      await onSubmit(submissionData);
    } catch (error) {
      console.error('Form submission error:', error);
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        setErrors({ form: error.response?.data?.message || 'A apărut o eroare la salvarea datelor.' });
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="h-full flex flex-col bg-white rounded-lg shadow">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 flex-shrink-0">
          {errors.form}
        </div>
      )}
      
      {/* Person modal for adding new authors */}
      {showPersonModal && (
        <Modal
          title="Adaugă autor nou"
          onClose={() => setShowPersonModal(false)}
          size="lg"
        >
          <PersonForm 
            onSubmit={handlePersonSubmit} 
            buttonText="Adaugă autor"
          />
        </Modal>
      )}
      
      {/* Preview modal for file preview */}
      {showPreviewModal && (
        <Modal
          title="Previzualizare fișier"
          onClose={() => setShowPreviewModal(false)}
          size="lg"
        >
          <div className="p-4">
            <iframe 
              src={formData.fileUrl} 
              className="w-full h-[70vh]" 
              title="Preview"
            />
          </div>
        </Modal>
      )}
      
      <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
        {/* AI Search Area - Consistent with other forms */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100 mb-6 flex-shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <i className="fas fa-robot text-blue-600"></i>
            <span className="text-sm font-medium text-blue-700">Căutare inteligentă</span>
          </div>          <div className="flex gap-2">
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
              placeholder="Introduceți titlul lucrării (ex: Hamlet)" 
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              disabled={isAiSearching}
              autoComplete="off"
            />
            <div className="flex gap-1">
              <button 
                type="button"
                onClick={handleAiSearch}
                disabled={isAiSearching || !aiSearchQuery.trim()}
                className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2"
                title="Căutare cu inteligență artificială"
              >
                {isAiSearching ? (
                  <>
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Caută...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-search"></i>
                    <span>Caută</span>
                  </>
                )}
              </button>
              
              {/* One-click AI completion button */}
              <button 
                type="button"
                onClick={handleOneClickAiCompletion}
                disabled={isAiSearching || (!formData.title && !aiSearchQuery.trim())}
                className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2 btn-ai-complete"
                title="Completare automată cu AI"
              >
                {isAiSearching ? (
                  <>
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Completează...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-bolt"></i>
                    <span>Completare automată</span>
                  </>
                )}
              </button>
              
              {/* Clear AI data button */}
              {(aiSearchResults || Object.values(formData).some(val => 
                typeof val === 'string' ? val.trim() !== '' : false
              ) || workAuthors.length > 0) && (
                <button 
                  type="button"
                  onClick={handleClearAiData}
                  className="px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm flex items-center gap-2 btn-ai-clear"
                  title="Șterge datele completate de AI"
                >
                  <i className="fas fa-eraser"></i>
                  <span>Șterge AI</span>
                </button>
              )}
            </div>
          </div>
          <p className="text-xs text-gray-600 mt-2">
            Introdu titlul lucrării pentru a căuta automat informații despre aceasta folosind AI.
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
                <span>Informații găsite și completate</span>
              </div>
              <div className="text-sm text-gray-600 space-y-1">
                <p>S-au găsit informații despre "{aiSearchResults.title}"</p>
                {aiSearchResults.authors?.length > 0 && (
                  <p>Autori: {aiSearchResults.authors.map(a => `${a.firstName} ${a.lastName}`).join(', ')}</p>
                )}
                {aiSearchResults.yearWritten && <p>Anul scrierii: {aiSearchResults.yearWritten}</p>}
                {aiSearchResults.genre && <p>Gen: {aiSearchResults.genre}</p>}
              </div>
            </div>
          )}
        </div>
        
        {/* Tabs Navigation - Standardized with other forms */}
        <div className="flex border-b border-gray-200 mb-6 overflow-x-auto hide-scrollbar flex-shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors
                ${activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-500'
                  : 'text-gray-500 hover:text-blue-600'
                }
              `}
              onClick={() => setActiveTab(tab.id)}
            >
              <i className={`${tab.icon} ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}`}></i>
              {tab.label}
            </button>
          ))}
        </div>
        
        {/* Tab Content */}
        <div className="flex-1 overflow-auto mb-4">
          {/* Basic Information Tab */}
          {activeTab === 'basic' && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput
                  label="Titlu lucrare"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required={true}
                  error={errors.title}
                />
                
                <FormInput
                  label="Titlu original"
                  name="originalTitle"
                  value={formData.originalTitle}
                  onChange={handleChange}
                  error={errors.originalTitle}
                  placeholder="Titlul în limba originală, dacă diferă"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Limba originală
                  </label>
                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleChange}
                    className="w-full py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Selectează limba...</option>
                    {languageOptions.map((language, index) => (
                      <option key={index} value={language.value}>{language.label}</option>
                    ))}
                  </select>
                </div>
                
                <FormInput
                  label="Anul scrierii"
                  name="yearWritten"
                  type="number"
                  min="1000"
                  max={new Date().getFullYear()}
                  value={formData.yearWritten}
                  onChange={handleChange}
                  error={errors.yearWritten}
                />
                
                <FormInput
                  label="Anul publicării"
                  name="publicationYear"
                  type="number"
                  min="1000"
                  max={new Date().getFullYear()}
                  value={formData.publicationYear}
                  onChange={handleChange}
                  error={errors.publicationYear}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gen literar
                  </label>
                  <select
                    name="genre"
                    value={formData.genre}
                    onChange={handleChange}
                    className="w-full py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >                    <option value="">Selectează genul...</option>
                    {Array.isArray(genres) ? genres.map((genre, index) => (
                      <option key={index} value={genre}>{genre}</option>
                    )) : null}
                  </select>
                </div>
                
                {/* Active status */}
                <div className="flex items-center pt-6">
                  <input
                    id="isActive"
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
                    Lucrare activă în baza de date
                  </label>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Imagine copertă
                  </label>
                  <div className="flex gap-4 items-start">
                    <div className="relative w-24 h-32 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
                      <img
                        src={previewImage}
                        alt="Copertă lucrare"
                        className={`w-full h-full object-cover transition-opacity duration-200 ${
                          previewImage === '/images/work-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
                        }`}
                      />
                    </div>
                    <FormInput
                      type="url"
                      name="imageUrl"
                      value={formData.imageUrl}
                      onChange={handleChange}
                      placeholder="URL imagine copertă"
                      className="flex-1"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Fișier lucrare (PDF/DOCX)
                  </label>
                  <div className="flex gap-2">
                    <FormInput
                      type="url"
                      name="fileUrl"
                      value={formData.fileUrl}
                      onChange={handleChange}
                      placeholder="URL către fișierul lucrării"
                      className="flex-1"
                    />
                    {formData.fileUrl && (
                      <button
                        type="button"
                        onClick={() => setShowPreviewModal(true)}
                        className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 flex items-center gap-1 text-sm"
                      >
                        <i className="fas fa-eye"></i>
                        <span>Previzualizare</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Content & Description Tab */}
          {activeTab === 'content' && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <i className="fas fa-file-alt text-gray-500"></i>
                Descriere lucrare
              </h3>
              
              <FormInput
                label="Descriere"
                name="description"
                type="textarea"
                value={formData.description}
                onChange={handleChange}
                error={errors.description}
                placeholder="Descriere detaliată a lucrării..."
                className="h-64"
              />
            </div>
          )}
          
          {/* Authors Tab */}
          {activeTab === 'authors' && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <i className="fas fa-users text-gray-500"></i>
                Autori lucrare
              </h3>
              
              {/* Current authors list */}
              {workAuthors.length > 0 ? (
                <div className="mb-4 border rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nume</th>
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rol</th>
                        <th scope="col" className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">Acțiuni</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {workAuthors.map((author) => (
                        <tr key={author.id}>
                          <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                            {author.firstName} {author.lastName}
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                            <select
                              value={author.role || 'author'}
                              onChange={(e) => handleAuthorRoleChange(author.id, e.target.value)}
                              className="py-1 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                            >
                              {authorRoleOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              type="button"
                              onClick={() => handleRemoveAuthor(author.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <i className="fas fa-exclamation-triangle text-yellow-400"></i>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-yellow-700">
                        Nu există autori adăugați pentru această lucrare.
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="mb-3">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Adaugă autor existent</h4>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Caută autor
                      </label>
                      <input
                        type="text"
                        value={selectedPersonSearch}
                        onChange={(e) => setSelectedPersonSearch(e.target.value)}
                        placeholder="Nume autor..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAuthorSearch}
                      className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      <i className="fas fa-search"></i> Caută
                    </button>
                  </div>
                  
                  {errors.authorSearch && (
                    <div className="mt-2 text-red-600 text-sm">
                      {errors.authorSearch}
                    </div>
                  )}
                </div>
                
                {searchResultAuthors.length > 0 && (
                  <div className="mb-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Selectează un autor din rezultate
                    </label>
                    <div className="flex gap-2 items-end">
                      <select 
                        className="flex-1 py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        value={selectedAuthor ? selectedAuthor.id : ""}
                        onChange={(e) => {
                          const author = searchResultAuthors.find(a => a.id === parseInt(e.target.value));
                          setSelectedAuthor(author || null);
                        }}
                      >
                        <option value="">Selectează un autor...</option>
                        {searchResultAuthors.map(author => (
                          <option key={author.id} value={author.id}>
                            {author.firstName} {author.lastName} {author.profession ? `(${author.profession})` : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddAuthor}
                        disabled={!selectedAuthor}
                        className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <i className="fas fa-plus"></i> Adaugă
                      </button>
                    </div>
                    
                    {errors.authorAdd && (
                      <div className="mt-2 text-red-600 text-sm">
                        {errors.authorAdd}
                      </div>
                    )}
                  </div>
                )}
                
                <div className="pt-2 flex justify-between items-center border-t border-gray-200">
                  <p className="text-sm text-gray-500">Nu găsești autorul căutat?</p>
                  <button
                    type="button"
                    onClick={handleAddNewAuthor}
                    className="px-4 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
                  >
                    <i className="fas fa-user-plus mr-1"></i> Adaugă autor nou
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {/* Images Tab */}
          {activeTab === 'images' && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <i className="fas fa-images text-gray-500"></i>
                Imagini lucrare
              </h3>
              
              {/* Current images list */}
              {workImages.length > 0 ? (
                <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {workImages.map((image, index) => (
                    <div key={image.id || index} className="relative border border-gray-200 rounded-lg overflow-hidden bg-white">
                      <div className="aspect-w-16 aspect-h-9">
                        <img 
                          src={image.imageUrl} 
                          alt={image.caption || `Imagine ${index + 1}`} 
                          className="object-cover w-full h-full"
                          onError={(e) => e.target.src = '/images/work-placeholder.jpg'}
                        />
                      </div>
                      <div className="p-2 flex justify-between items-center">
                        <span className="text-sm text-gray-700 truncate">
                          {image.caption || `Imagine ${index + 1}`}
                          {image.source && <span className="text-xs text-gray-500 ml-1">({image.source})</span>}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(image.id || index)}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic mb-4">Nu există imagini adăugate</p>
              )}
              
              {/* Add new image form */}
              <div className="bg-white p-3 border border-gray-200 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <FormInput
                      label="URL imagine"
                      name="imageUrl"
                      value={newImage.imageUrl}
                      onChange={handleImageChange}
                      placeholder="https://example.com/image.jpg"
                      error={errors.imageUrl}
                    />
                  </div>
                  
                  <div>
                    <FormInput
                      label="Descriere imagine"
                      name="caption"
                      value={newImage.caption}
                      onChange={handleImageChange}
                      placeholder="Descriere opțională"
                    />
                  </div>
                </div>
                
                <div className="mt-2">
                  <FormInput
                    label="Sursă imagine"
                    name="source"
                    value={newImage.source}
                    onChange={handleImageChange}
                    placeholder="Sursa imaginii (ex: Wikipedia, colecție personală)"
                  />
                </div>
                
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddImage}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm flex items-center gap-2"
                  >
                    <i className="fas fa-plus"></i>
                    <span>Adaugă imagine</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {/* External Links Tab */}
          {activeTab === 'links' && (
            <div className="space-y-4 bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <i className="fas fa-link text-gray-500"></i>
                Linkuri externe
              </h3>
              
              {/* Current links list */}
              {externalLinks.length > 0 ? (
                <div className="mb-4 border rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Titlu</th>
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">URL</th>
                        <th scope="col" className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">Acțiune</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {externalLinks.map((link, index) => (
                        <tr key={link.id || index}>
                          <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{link.title || '-'}</td>
                          <td className="px-4 py-2 text-sm text-gray-900 truncate max-w-xs">
                            <a 
                              href={formatUrl(link.url)} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 hover:underline"
                            >
                              {link.url}
                            </a>
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              type="button"
                              onClick={() => handleRemoveLink(link.id || index)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic mb-4">Nu există linkuri externe adăugate</p>
              )}
              
              {/* Add new link form */}
              <div className="bg-white p-3 border border-gray-200 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <FormInput
                      label="Titlu link"
                      name="title"
                      value={newLink.title}
                      onChange={handleLinkChange}
                      placeholder="Ex: Wikipedia, Goodreads, etc."
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <FormInput
                      label="URL link extern"
                      name="url"
                      value={newLink.url}
                      onChange={handleLinkChange}
                      placeholder="https://example.com/"
                      error={errors.linkUrl}
                    />
                  </div>
                </div>
                
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddLink}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm flex items-center gap-2"
                  >
                    <i className="fas fa-plus"></i>
                    <span>Adaugă link</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Submit Button - Always visible */}
        <div className="flex justify-end border-t border-gray-200 pt-4 mt-auto flex-shrink-0">
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Se procesează...</span>
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                <span>{buttonText}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default WorkForm;
