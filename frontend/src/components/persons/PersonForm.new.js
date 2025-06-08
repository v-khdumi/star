import React, { useState, useEffect } from 'react';
import axios from 'axios';
import FormInput from '../form/FormInput';
import { useAuth } from '../../context/AuthContext';
import aiService from '../../services/aiService';

const PersonForm = ({ person = null, onSubmit, buttonText = 'Salvează' }) => {
  const { user } = useAuth();
  
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');
  
  // Tabs configuration - Compact and standardized
  const tabs = [
    { id: 'basic', label: 'Basic', icon: 'fas fa-info-circle' },
    { id: 'bio', label: 'Bio', icon: 'fas fa-book-open' },
    { id: 'links', label: 'Links', icon: 'fas fa-link' },
    { id: 'variants', label: 'Variante', icon: 'fas fa-font' }
  ];
  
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
    portraitUrl: '',
    imageUrl: '',
    isActive: true,
    showAiSearch: false
  });
  
  // Added state for person variants (from person_variants table)
  const [personVariants, setPersonVariants] = useState([]);
  const [newVariant, setNewVariant] = useState({ firstName: '', lastName: '', variantType: 'alias' });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [countryOptions, setCountryOptions] = useState([]);
  const [newCountry, setNewCountry] = useState('');
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  const [previewImage, setPreviewImage] = useState('/images/profile-placeholder.jpg');
  
  // Profession options from database or static list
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
      try {
        const countriesResponse = await axios.get('/api/countries').catch(() => ({
          data: ['România', 'Franța', 'Germania', 'Italia', 'Spania', 
                'Marea Britanie', 'SUA', 'Canada', 'Rusia', 'Ucraina', 
                'Republica Moldova', 'Ungaria', 'Bulgaria', 'Serbia']
        }));
        setCountryOptions(countriesResponse.data);
        
        // Attempt to load professions from API if available
        try {
          const professionsResponse = await axios.get('/api/professions');
          if (professionsResponse?.data && Array.isArray(professionsResponse.data) && professionsResponse.data.length > 0) {
            setProfessionOptions(professionsResponse.data);
          }
        } catch (err) {
          // Quietly fail and use default list
          console.log('Using default professions list');
        }
        
        if (person) {
          const data = {
            firstName: person.firstName || '',
            lastName: person.lastName || '',
            otherNames: person.otherNames || '',
            qualification: person.qualification || '',
            profession: person.profession || '',
            birthDate: person.birthDate ? new Date(person.birthDate).toISOString().split('T')[0] : '',
            deathDate: person.deathDate ? new Date(person.deathDate).toISOString().split('T')[0] : '',
            birthPlace: person.birthPlace || person.birth?.place || '',
            deathPlace: person.deathPlace || person.death?.place || '',
            birthYear: person.birthYear || (person.birthDate ? new Date(person.birthDate).getFullYear() : ''),
            deathYear: person.deathYear || (person.deathDate ? new Date(person.deathDate).getFullYear() : ''),
            nationality: person.nationality || '',
            countriesOfActivity: person.countriesOfActivity || person.countries || [],
            description: person.description || '',
            biography: person.biography || '',
            wikipediaUrl: person.wikipediaUrl || '',
            imdbUrl: person.imdbUrl || '',
            cinemagiaProfil: person.cinemagiaProfil || '',
            portraitUrl: person.portraitUrl || '',
            imageUrl: person.imageUrl || person.image || '',
            isActive: person.isActive !== undefined ? person.isActive : true,
            showAiSearch: false
          };
          setFormData(data);
          if (data.imageUrl) {
            const img = new Image();
            img.onload = () => setPreviewImage(data.imageUrl);
            img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
            img.src = data.imageUrl;
          }
          
          // Load variants if any
          if (person.variants && Array.isArray(person.variants)) {
            setPersonVariants(person.variants);
          }
        }
      } catch (error) {
        console.error('Error loading form data:', error);
      }
      setIsLoading(false);
    };
    fetchData();
  }, [person]);

  // Existing code for image handling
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
    // Ensure at least one name is provided
    if (!newVariant.firstName.trim() && !newVariant.lastName.trim()) {
      setErrors(prev => ({ ...prev, variant: 'Introduceți cel puțin un nume sau prenume' }));
      return;
    }
    
    // Add new variant to the list
    setPersonVariants(prev => [...prev, { ...newVariant, id: Date.now() }]);
    
    // Reset the form
    setNewVariant({ firstName: '', lastName: '', variantType: 'alias' });
    setErrors(prev => ({ ...prev, variant: '' }));
  };
  
  const handleRemoveVariant = (id) => {
    setPersonVariants(prev => prev.filter(variant => variant.id !== id));
  };
  
  // AI search functionality
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți un nume pentru căutare' }));
      return;
    }
    
    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    
    try {
      const response = await aiService.searchPersonData(aiSearchQuery);
      const formattedData = aiService.formatPersonData(response);
      
      setAiSearchResults(response.personData);
      setFormData(prev => {
        const updatedData = { ...prev };
        if (!prev.firstName && formattedData.firstName) updatedData.firstName = formattedData.firstName;
        if (!prev.lastName && formattedData.lastName) updatedData.lastName = formattedData.lastName;
        if (!prev.qualification && formattedData.qualification) updatedData.qualification = formattedData.qualification;
        if (!prev.profession && formattedData.profession) updatedData.profession = formattedData.profession;
        if (!prev.birthDate && formattedData.birthDate) updatedData.birthDate = formattedData.birthDate;
        if (!prev.deathDate && formattedData.deathDate) updatedData.deathDate = formattedData.deathDate;
        if (!prev.birthPlace && formattedData.birthPlace) updatedData.birthPlace = formattedData.birthPlace;
        if (!prev.deathPlace && formattedData.deathPlace) updatedData.deathPlace = formattedData.deathPlace;
        if (!prev.birthYear && formattedData.birthYear) updatedData.birthYear = formattedData.birthYear;
        if (!prev.deathYear && formattedData.deathYear) updatedData.deathYear = formattedData.deathYear;
        if (!prev.nationality && formattedData.nationality) updatedData.nationality = formattedData.nationality;
        
        const updatedCountries = [...prev.countriesOfActivity];
        formattedData.countriesOfActivity.forEach(country => {
          if (!updatedCountries.includes(country)) {
            updatedCountries.push(country);
          }
        });
        updatedData.countriesOfActivity = updatedCountries;
        
        if (formattedData.description) updatedData.description = formattedData.description;
        if (formattedData.biography) updatedData.biography = formattedData.biography;
        if (formattedData.wikipediaUrl) updatedData.wikipediaUrl = formatWikipediaUrl(formattedData.wikipediaUrl);
        if (formattedData.imdbUrl) updatedData.imdbUrl = formatImdbUrl(formattedData.imdbUrl);
        if (formattedData.cinemagiaProfil) updatedData.cinemagiaProfil = formatCinemagiaUrl(formattedData.cinemagiaProfil);
        if (formattedData.portraitUrl) updatedData.portraitUrl = formattedData.portraitUrl;
        if (formattedData.imageUrl) updatedData.imageUrl = formattedData.imageUrl;
        
        return updatedData;
      });
    } catch (error) {
      console.error('AI search error:', error);
      setErrors(prev => ({ ...prev, aiSearch: 'Eroare la căutarea datelor. Încercați din nou.' }));
    } finally {
      setIsAiSearching(false);
    }
  };
  
  // Enhanced AI auto-completion with one-click data population
  const handleOneClickAiCompletion = async () => {
    if (!formData.firstName && !formData.lastName && !aiSearchQuery) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți numele persoanei în căutare sau completați cel puțin prenumele/numele în formular' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));

    try {
      // Use either the search query or construct from form data
      const searchName = aiSearchQuery.trim() || `${formData.firstName} ${formData.lastName}`.trim();
      
      // Use enhanced auto-completion method
      const enhancedFormData = await aiService.autoCompletePersonForm(searchName, formData);
      
      // Apply the enhanced data
      setFormData(enhancedFormData);
      setAiSearchResults({ personData: enhancedFormData });
      
      // Update preview image if available
      if (enhancedFormData.imageUrl) {
        const img = new Image();
        img.onload = () => setPreviewImage(enhancedFormData.imageUrl);
        img.onerror = () => setPreviewImage('/images/profile-placeholder.jpg');
        img.src = enhancedFormData.imageUrl;
      }

      setAiSearchQuery(searchName); // Update search query to show what was searched

    } catch (error) {
      console.error('One-click AI completion error:', error);
      setErrors(prev => ({ ...prev, aiSearch: 'Eroare la completarea automată. Încercați din nou.' }));
    } finally {
      setIsAiSearching(false);
    }
  };

  // Clear AI results and reset relevant form fields
  const handleClearAiData = () => {
    const fieldsToKeep = ['firstName', 'lastName']; // Keep basic identification
    const clearedFormData = { ...formData };
    
    Object.keys(clearedFormData).forEach(key => {
      if (!fieldsToKeep.includes(key)) {
        if (Array.isArray(clearedFormData[key])) {
          clearedFormData[key] = [];
        } else if (typeof clearedFormData[key] === 'boolean') {
          clearedFormData[key] = key === 'isActive'; // Keep isActive as true
        } else {
          clearedFormData[key] = '';
        }
      }
    });

    setFormData(clearedFormData);
    setAiSearchResults(null);
    setAiSearchQuery('');
    setPreviewImage('/images/profile-placeholder.jpg');
  };

  // URL formatting helpers
  const formatWikipediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `https://ro.wikipedia.org/wiki/${url.replace(/\s+/g, '_')}`;
  };
  
  const formatImdbUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `https://www.imdb.com/name/${url}`;
  };
  
  const formatCinemagiaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `https://www.cinemagia.ro/actor/${url}`;
  };
  
  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    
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
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }
    
    try {
      await onSubmit({
        ...formData,
        variants: personVariants, // Include name variants in submission
        wikipediaUrl: formatWikipediaUrl(formData.wikipediaUrl),
        imdbUrl: formatImdbUrl(formData.imdbUrl),
        cinemagiaProfil: formatCinemagiaUrl(formData.cinemagiaProfil)
      });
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
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-3 flex-shrink-0 text-sm">
          {errors.form}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">        {/* Enhanced AI Search Area */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-lg border border-blue-100 mb-3 flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1">
              <i className="fas fa-robot text-blue-600 text-sm"></i>
              <span className="text-xs font-medium text-blue-700">Completare inteligentă AI</span>
            </div>
            {aiSearchResults && !isAiSearching && (
              <span className="text-xs text-green-600 font-medium">
                <i className="fas fa-check-circle mr-1"></i>Date găsite
              </span>
            )}
          </div>
          
          <div className="flex gap-1 mb-2">
            <input
              type="text" 
              value={aiSearchQuery}
              onChange={(e) => setAiSearchQuery(e.target.value)}
              placeholder="Nume complet (ex: Marin Moraru)" 
              className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
              disabled={isAiSearching}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAiSearch();
                }
              }}
            />
            <button 
              type="button"
              onClick={handleAiSearch}
              disabled={isAiSearching || !aiSearchQuery.trim()}
              className="px-2 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1"
              title="Căutare de bază AI"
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
          
          {/* Enhanced AI Action Buttons */}
          <div className="flex gap-1">
            <button 
              type="button"
              onClick={handleOneClickAiCompletion}
              disabled={isAiSearching}
              className="px-2 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
              title="Completare automată cu un click"
            >
              <i className="fas fa-magic text-xs"></i>
              <span>Completare automată</span>
            </button>
            
            {aiSearchResults && (
              <button 
                type="button"
                onClick={handleClearAiData}
                className="px-2 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600 flex items-center gap-1"
                title="Șterge datele AI și resetează formularul"
              >
                <i className="fas fa-eraser text-xs"></i>
                <span>Șterge AI</span>
              </button>
            )}
          </div>
          
          {errors.aiSearch && (
            <div className="mt-2 text-red-600 text-xs flex items-center gap-1">
              <i className="fas fa-exclamation-circle text-xs"></i>
              <span>{errors.aiSearch}</span>
            </div>
          )}
        </div>
        
        {/* Tabs Navigation - More compact */}
        <div className="flex border-b border-gray-200 mb-3 overflow-x-auto hide-scrollbar flex-shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`flex items-center gap-1 px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors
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

        {/* Tab Content - More dense and compact */}
        <div className="flex-1 overflow-auto mb-3">
          {/* Basic Information Tab */}
          {activeTab === 'basic' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-3">
              {/* Name section - 3 columns layout */}
              <div className="grid grid-cols-3 gap-2">
                <FormInput
                  label="Prenume"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required={true}
                  autoCapitalize={true}
                  error={errors.firstName}
                  compact={true}
                />
                
                <FormInput
                  label="Nume"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required={true}
                  autoCapitalize={true}
                  error={errors.lastName}
                  compact={true}
                />

                <FormInput
                  label="Alte nume"
                  name="otherNames"
                  value={formData.otherNames}
                  onChange={handleChange}
                  error={errors.otherNames}
                  placeholder="Ex: pseudonime..."
                  compact={true}
                />
              </div>
              
              {/* Professional info - 3 columns grid */}
              <div className="grid grid-cols-3 gap-2">
                <FormInput
                  label="Calificare/Rol"
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                  error={errors.qualification}
                  placeholder="Ex: Actor, Regizor..."
                  compact={true}
                />
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Profesie
                  </label>
                  <select
                    name="profession"
                    value={formData.profession}
                    onChange={handleChange}
                    className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
                  >                    <option value="">Selectează...</option>
                    {Array.isArray(professionOptions) && professionOptions.map((profession, index) => (
                      <option key={index} value={profession}>{profession}</option>
                    ))}
                  </select>
                </div>
                
                <FormInput
                  label="Naționalitate"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleChange}
                  error={errors.nationality}
                  placeholder="Ex: Română..."
                  compact={true}
                />
              </div>
              
              {/* Birth/death information - 3 columns grid */}
              <div className="grid grid-cols-6 gap-2">
                <div className="col-span-2">
                  <FormInput
                    label="Data nașterii"
                    name="birthDate"
                    type="date"
                    value={formData.birthDate}
                    onChange={handleChange}
                    error={errors.birthDate}
                    compact={true}
                  />
                </div>
                
                <div className="col-span-1">
                  <FormInput
                    label="Anul"
                    name="birthYear"
                    type="number"
                    min="1000"
                    max={new Date().getFullYear()}
                    value={formData.birthYear}
                    onChange={handleChange}
                    error={errors.birthYear}
                    compact={true}
                  />
                </div>
                
                <div className="col-span-2">
                  <FormInput
                    label="Data decesului"
                    name="deathDate"
                    type="date"
                    value={formData.deathDate}
                    onChange={handleChange}
                    error={errors.deathDate}
                    compact={true}
                  />
                </div>
                
                <div className="col-span-1">
                  <FormInput
                    label="Anul"
                    name="deathYear"
                    type="number"
                    min="1000"
                    max={new Date().getFullYear()}
                    value={formData.deathYear}
                    onChange={handleChange}
                    error={errors.deathYear}
                    compact={true}
                  />
                </div>
              </div>
              
              {/* Birth/death places - 2 columns grid */}
              <div className="grid grid-cols-2 gap-2">
                <FormInput
                  label="Locul nașterii"
                  name="birthPlace"
                  value={formData.birthPlace}
                  onChange={handleChange}
                  error={errors.birthPlace}
                  compact={true}
                />
                
                <FormInput
                  label="Locul decesului"
                  name="deathPlace"
                  value={formData.deathPlace}
                  onChange={handleChange}
                  error={errors.deathPlace}
                  compact={true}
                />
              </div>
              
              {/* Countries of activity */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Țări de activitate
                </label>
                
                <div className="min-h-[30px] flex flex-wrap items-center gap-1 mb-1">
                  {formData.countriesOfActivity.length > 0 ? (
                    formData.countriesOfActivity.map((country, index) => (
                      <span 
                        key={index} 
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs"
                      >
                        {country}
                        <button
                          type="button"
                          onClick={() => handleRemoveCountry(country)}
                          className="p-0.5 hover:text-blue-800 focus:outline-none"
                        >
                          <i className="fas fa-times-circle text-xs"></i>
                        </button>
                      </span>
                    ))
                  ) : (
                    <p className="text-gray-500 text-xs italic">Nicio țară selectată</p>
                  )}
                </div>
                
                <div className="flex">
                  <select
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value)}
                    className="flex-1 py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-l-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
                  >
                    <option value="">Selectează o țară...</option>
                    {countryOptions
                      .filter(country => !formData.countriesOfActivity.includes(country))
                      .sort((a, b) => String(a || '').localeCompare(String(b || '')))
                      .map((country, index) => (
                        <option key={index} value={country}>{country}</option>
                      ))
                    }
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCountry}
                    disabled={!newCountry}
                    className="px-2 py-1 bg-blue-600 text-white rounded-r-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
                  >
                    <i className="fas fa-plus"></i>
                  </button>
                </div>
              </div>
              
              {/* Images section - Horizontal layout */}
              <div className="grid grid-cols-3 gap-2 items-start">
                {/* Profile image */}
                <div className="flex gap-2 items-center col-span-2">
                  <div className="relative w-16 h-16 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
                    <img
                      src={previewImage}
                      alt="Imagine de profil"
                      className={`w-full h-full object-cover transition-opacity duration-200 ${
                        previewImage === '/images/profile-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
                      }`}
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      URL imagine
                    </label>
                    <input
                      type="url"
                      name="imageUrl"
                      value={formData.imageUrl}
                      onChange={handleChange}
                      placeholder="URL imagine de profil"
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                    />
                  </div>
                </div>
                
                {/* Portrait URL */}
                <div className="col-span-1">
                  <FormInput
                    label="URL portret oficial"
                    name="portraitUrl"
                    type="url"
                    value={formData.portraitUrl}
                    onChange={handleChange}
                    placeholder="URL portret oficial"
                    compact={true}
                  />
                </div>
              </div>
              
              {/* Active status - Minimal */}
              <div className="flex items-center">
                <input
                  id="isActive"
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                  className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="isActive" className="ml-1.5 block text-xs text-gray-700">
                  Persoană activă în baza de date
                </label>
              </div>
            </div>
          )}          {/* Biography Tab */}
          {activeTab === 'bio' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-3">
              <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
                <i className="fas fa-book-open text-gray-500"></i>
                Informații biografice
              </h3>
              
              {/* Short description */}
              <FormInput
                label="Descriere scurtă"
                name="description"
                type="textarea"
                value={formData.description}
                onChange={handleChange}
                error={errors.description}
                placeholder="O scurtă descriere a persoanei (1-2 propoziții)"
                className="h-16"
                textareaRows={2}
                compact={true}
              />
              
              {/* Full biography */}
              <FormInput
                label="Biografie detaliată"
                name="biography"
                type="textarea"
                value={formData.biography}
                onChange={handleChange}
                error={errors.biography}
                className="h-60"
                textareaRows={10}
                compact={true}
              />
            </div>
          )}          {/* External Links Tab */}
          {activeTab === 'links' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-3">
              <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
                <i className="fas fa-link text-gray-500"></i>
                Linkuri externe
              </h3>
              
              {/* External links in grid layout */}
              <div className="grid grid-cols-1 gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex-shrink-0 w-8 text-center">
                    <i className="fab fa-wikipedia-w text-lg"></i>
                  </div>
                  <div className="flex-1">
                    <FormInput
                      label="Wikipedia"
                      name="wikipediaUrl"
                      value={formData.wikipediaUrl}
                      onChange={handleChange}
                      type="url"
                      placeholder="https://ro.wikipedia.org/wiki/Nume_Prenume"                      append={formData.wikipediaUrl && (
                        <a 
                          href={formatWikipediaUrl(formData.wikipediaUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                        >
                          <i className="fas fa-external-link-alt text-xs"></i>
                        </a>
                      )}
                      compact={true}
                      hideLabel={true}
                    />
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="flex-shrink-0 w-8 text-center">
                    <i className="fab fa-imdb text-lg text-yellow-500"></i>
                  </div>
                  <div className="flex-1">
                    <FormInput
                      label="IMDb"
                      name="imdbUrl"
                      value={formData.imdbUrl}
                      onChange={handleChange}
                      type="url"
                      placeholder="https://www.imdb.com/name/nm0000000/"                      append={formData.imdbUrl && (
                        <a 
                          href={formatImdbUrl(formData.imdbUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                        >
                          <i className="fas fa-external-link-alt text-xs"></i>
                        </a>
                      )}
                      compact={true}
                      hideLabel={true}
                    />
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="flex-shrink-0 w-8 text-center">
                    <i className="fas fa-film text-lg text-red-500"></i>
                  </div>
                  <div className="flex-1">
                    <FormInput
                      label="Cinemagia"
                      name="cinemagiaProfil"
                      value={formData.cinemagiaProfil}
                      onChange={handleChange}
                      type="url"
                      placeholder="https://www.cinemagia.ro/actor/nume-prenume-000000/"                      append={formData.cinemagiaProfil && (
                        <a 
                          href={formatCinemagiaUrl(formData.cinemagiaProfil)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                        >
                          <i className="fas fa-external-link-alt text-xs"></i>
                        </a>
                      )}
                      compact={true}
                      hideLabel={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}          {/* Name Variants Tab */}
          {activeTab === 'variants' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-3">
              <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
                <i className="fas fa-font text-gray-500"></i>
                Variante de nume
              </h3>
              
              <div className="bg-white p-2 rounded-lg border border-gray-200">
                <p className="text-xs text-gray-600 mb-2">
                  Adăugați variante alternative ale numelui persoanei (pseudonime, nume de scenă, transliterații).
                </p>
                
                {/* Current variants list */}
                {personVariants.length > 0 ? (
                  <div className="mb-2 border rounded-lg overflow-hidden text-xs">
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
                  <p className="text-gray-500 text-xs italic mb-2">Nu există variante de nume</p>
                )}
                
                {/* Add new variant form - Compact inline form */}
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
            </div>
          )}
        </div>

        {/* Submit Button - More compact */}
        <div className="flex justify-end border-t border-gray-200 pt-2 mt-auto flex-shrink-0">
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Se procesează...</span>
              </>
            ) : (
              <>
                <i className="fas fa-save text-xs"></i>
                <span>{buttonText}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PersonForm;
