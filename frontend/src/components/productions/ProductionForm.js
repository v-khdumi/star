import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import FormInput from '../form/FormInput';
import { useAuth } from '../../context/AuthContext';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import Modal from '../Modal';
import PersonForm from '../persons/PersonForm.new';
import BasicDropdown from '../common/BasicDropdown';
import personDetectionService from '../../services/personDetectionService';
import ConfirmationNotification from '../common/ConfirmationNotification';
import AIDetectionButton from '../common/AIDetectionButton';
import aiService from '../../services/aiService';
import productionService from '../../services/productionService';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Language options
const languageOptions = [
  { value: 'română', label: 'Română' },
  { value: 'maghiară', label: 'Maghiară' },
  { value: 'germană', label: 'Germană' },
  { value: 'engleză', label: 'Engleză' },
  { value: 'franceză', label: 'Franceză' },
  { value: 'italiană', label: 'Italiană' },
  { value: 'rusă', label: 'Rusă' },
  { value: 'altele', label: 'Altele' },
];

// Custom toolbar for ReactQuill
const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    [{ 'script': 'sub'}, { 'script': 'super' }],
    [{ 'indent': '-1'}, { 'indent': '+1' }],
    [{ 'align': [] }],
    ['blockquote', 'code-block'],
    ['link', 'image'],
    ['undo', 'redo'],
    ['clean']
  ]
};

// Simple modal for preview
const PreviewModal = ({ open, onClose, title, html }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full p-6 relative animate-fade-in max-h-[80vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-red-500 text-xl font-bold">&times;</button>
        <h2 className="text-lg font-bold mb-4">{title}</h2>
        <div className="max-w-none" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
};

const ProductionForm = ({ production = null, onSubmit, buttonText = 'Salvează' }) => {
  const { user } = useAuth();
  
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');
  
  // Tabs configuration
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-info-circle' },
    { id: 'dates', label: 'Date & Durată', icon: 'fas fa-calendar-alt' },
    { id: 'location', label: 'Locație', icon: 'fas fa-map-marker-alt' },
    { id: 'content', label: 'Conținut', icon: 'fas fa-file-text' },
    { id: 'team', label: 'Echipă', icon: 'fas fa-users' },
    { id: 'media', label: 'Media', icon: 'fas fa-photo-video' },
    { id: 'links', label: 'Linkuri', icon: 'fas fa-link' }
  ];
  
  // State for form data
  const [formData, setFormData] = useState({
    title: '',
    originalTitle: '',
    title_ro: '',
    title_en: '',
    language: '',
    premiereDate: '',
    endDate: '',
    salaPremierei: '',
    venue: '',
    city: '',
    country: 'România',
    posterUrl: '',
    institution: '',
    type: '',
    genres: [],
    season: '',
    durationHours: '',
    durationMinutes: '',
    acts: '',
    synopsis: '',
    synopsisEn: '',
    programNotes: '',
    internalNotes: '',
    notes_en: '',
    description_en: '',
    parent_id: null,
    isActive: true
  });
  
  // State for form errors and loading states
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [institutions, setInstitutions] = useState([]);
  const [genreOptions, setGenreOptions] = useState([]);
  const [parentProductions, setParentProductions] = useState([]);
  
  // State for preview
  const [preview, setPreview] = useState({ open: false, field: '', html: '' });
  
  // State for team management
  const [team, setTeam] = useState([]);
  const [personModal, setPersonModal] = useState({ open: false, idx: null });
  
  // State for AI and person detection
  const [detectedPersons, setDetectedPersons] = useState([]);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [notification, setNotification] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    data: null
  });
    // State for media
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [externalLinks, setExternalLinks] = useState([]);
  const [documents, setDocuments] = useState([]);
  
  // AI search state
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  
  const typeOptions = [
    { value: 'dramatic', label: 'Dramatic' },
    { value: 'musical', label: 'Muzical' },
    { value: 'choreographic', label: 'Coregrafic' },
    { value: 'lyrical', label: 'Liric' },
    { value: 'lyrical-choreographic', label: 'Liric și coregrafic' },
    { value: 'concert-show', label: 'Concert-spectacol' },
    { value: 'variety-show', label: 'Estradă' }
  ];

  // Timer reference pentru debounce pe detecția de persoane
  const personDetectionTimer = useRef(null);

  // Load data on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [institutionsRes, genresRes, productionsRes] = await Promise.all([
          axios.get('/api/institutions'),
          axios.get('/api/genres'),
          axios.get('/api/productions')
        ]);
        
        setInstitutions(institutionsRes.data.institutions || []);
        setGenreOptions(genresRes.data.genres || []);
        setParentProductions(productionsRes.data.productions || []);
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    
    fetchData();
  }, []);

  // Populate form when editing
  useEffect(() => {
    if (production) {
      setFormData({
        title: production.title || '',
        originalTitle: production.originalTitle || '',
        title_ro: production.title_ro || '',
        title_en: production.title_en || '',
        language: production.language || '',
        premiereDate: production.premiereDate ? production.premiereDate.split('T')[0] : '',
        endDate: production.endDate ? production.endDate.split('T')[0] : '',
        salaPremierei: production.salaPremierei || '',
        venue: production.venue || '',
        city: production.city || '',
        country: production.country || 'România',
        posterUrl: production.posterUrl || '',
        institution: production.institution_id || production.institution?._id || '',
        type: production.type || '',
        genres: production.genres || [],
        season: production.season || '',
        durationHours: production.durationHours || '',
        durationMinutes: production.durationMinutes || '',
        acts: production.acts || '',
        synopsis: production.synopsis || '',
        synopsisEn: production.synopsisEn || '',
        programNotes: production.programNotes || '',
        internalNotes: production.internalNotes || '',
        notes_en: production.notes_en || '',
        description_en: production.description_en || '',
        parent_id: production.parent_id || null,
        isActive: production.isActive !== undefined ? production.isActive : true
      });

      if (production.images) setImages(production.images);
      if (production.videos) setVideos(production.videos);
      if (production.externalLinks) setExternalLinks(production.externalLinks);
      if (production.documents) setDocuments(production.documents);
      if (production.team) setTeam(production.team);
    }
  }, [production]);

  // Event handlers
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleQuillChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
    schedulePersonDetection();
  };

  // Programează detecția persoanelor cu debounce
  const schedulePersonDetection = () => {
    if (personDetectionTimer.current) {
      clearTimeout(personDetectionTimer.current);
    }
    
    personDetectionTimer.current = setTimeout(() => {
      detectPersonsFromText(false);
    }, 500);
  };

  // Detectează persoane din text
  const detectPersonsFromText = async (manualTrigger = false) => {
    try {
      const textFields = {
        synopsis: formData.synopsis,
        synopsisEn: formData.synopsisEn,
        programNotes: formData.programNotes,
        internalNotes: formData.internalNotes
      };
      
      const hasContent = Object.values(textFields).some(
        text => text && text.trim() !== '' && text.length > 20
      );
      
      if (!hasContent) {
        if (manualTrigger) {
          setNotification({
            visible: true,
            title: 'Nu există text suficient',
            message: 'Adăugați conținut în câmpurile de sinopsis sau note pentru a detecta persoanele menționate.',
            type: 'warning',
            data: null
          });
        }
        return;
      }

      setAiProcessing(true);
      
      const detectedPersons = await personDetectionService.detectPersonsInText(textFields);
      
      if (detectedPersons && detectedPersons.length > 0) {
        setNotification({
          visible: true,
          title: `Am detectat ${detectedPersons.length} persoane`,
          message: `S-au găsit următoarele persoane în text: ${detectedPersons.map(p => p.name).join(', ')}. Doriți să le adăugați automat în echipă?`,
          type: 'info',
          data: detectedPersons
        });
      }
    } catch (error) {
      console.error('Error detecting persons:', error);
    } finally {
      setAiProcessing(false);
    }
  };

  // Handle AI search
  const handleSearchProduction = async () => {
    if (!formData.title) return;
    
    setIsLoading(true);
    try {
      setNotification({
        visible: true,
        title: 'Căutare în curs...',
        message: `Se caută informații pentru producția "${formData.title}"`,
        type: 'info'
      });

      const result = await aiService.searchProductionData(formData.title);
      
      if (!result || !result.productionData) {
        throw new Error('Nu s-au găsit date pentru această producție');
      }

      const formattedData = aiService.formatProductionData(result);
      
      setFormData(prevData => ({
        ...prevData,
        title: formattedData.title || prevData.title,
        type: formattedData.type || prevData.type,
        synopsis: formattedData.description || prevData.synopsis,
        premiereDate: formattedData.premiereDate || prevData.premiereDate,
        endDate: formattedData.endDate || prevData.endDate,
        venue: formattedData.location || prevData.venue,
        salaPremierei: formattedData.salaPremierei || prevData.salaPremierei
      }));

      if (formattedData.institutionName) {
        const matchedInstitution = institutions.find(
          inst => inst.name.toLowerCase() === formattedData.institutionName.toLowerCase()
        );
        
        if (matchedInstitution) {
          setFormData(prev => ({ ...prev, institution: matchedInstitution._id }));
        }
      }

      if (formattedData.images && formattedData.images.length > 0) {
        setImages(formattedData.images);
      }

      if (formattedData.team && formattedData.team.length > 0) {
        const teamMembers = formattedData.team.map(member => ({
          personId: null,
          personName: member.personName,
          role: member.role,
          characterName: member.characterName || null
        }));
        
        setTeam(prevTeam => [...prevTeam, ...teamMembers]);
      }

      setNotification({
        visible: true,
        title: 'Informații găsite',
        message: 'S-au găsit și completat informații despre această producție. Verificați și ajustați datele înainte de salvare.',
        type: 'success'
      });
    } catch (error) {
      console.error('Eroare la căutarea producției:', error);
      setNotification({
        visible: true,
        title: 'Eroare',
        message: error.message || 'A apărut o eroare la căutarea informațiilor despre producție.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        setNotification(prev => ({ ...prev, visible: false }));
      }, 5000);
    }
  };

  // Enhanced AI auto-completion with one-click data population
  const handleOneClickAiCompletion = async () => {
    if (!formData.title && !aiSearchQuery) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți titlul producției în căutare sau completați titlul în formular' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    setAiSearchResults(null);

    try {
      // Use either the search query or the form title
      const searchTitle = aiSearchQuery.trim() || formData.title.trim();
      
      // Use the enhanced aiService method for production completion
      const enhancedFormData = await aiService.autoCompleteProductionForm(searchTitle, formData);
      
      // Apply the enhanced data with proper structure mapping
      setFormData(prev => ({
        ...prev,
        title: enhancedFormData.title || prev.title,
        originalTitle: enhancedFormData.originalTitle || prev.originalTitle,
        language: enhancedFormData.language || prev.language,
        premiereDate: enhancedFormData.premiereDate || enhancedFormData.firstPerformance || prev.premiereDate,
        endDate: enhancedFormData.endDate || enhancedFormData.lastPerformance || prev.endDate,
        venue: enhancedFormData.venue || enhancedFormData.location || prev.venue,
        salaPremierei: enhancedFormData.salaPremierei || enhancedFormData.hall || prev.salaPremierei,
        city: enhancedFormData.city || prev.city,
        country: enhancedFormData.country || prev.country,
        type: enhancedFormData.type || prev.type,
        synopsis: enhancedFormData.synopsis || enhancedFormData.description || prev.synopsis,
        durationHours: enhancedFormData.durationHours || prev.durationHours,
        durationMinutes: enhancedFormData.durationMinutes || prev.durationMinutes,
        acts: enhancedFormData.acts || prev.acts,
        posterUrl: enhancedFormData.posterUrl || enhancedFormData.imageUrl || prev.posterUrl
      }));
      
      // Set institution if found
      if (enhancedFormData.institutionName && institutions.length > 0) {
        const matchedInstitution = institutions.find(
          inst => inst.name.toLowerCase().includes(enhancedFormData.institutionName.toLowerCase())
        );
        if (matchedInstitution) {
          setFormData(prev => ({ ...prev, institution: matchedInstitution._id }));
        }
      }

      // Add team members if found
      if (enhancedFormData.team && Array.isArray(enhancedFormData.team)) {
        const newTeamMembers = enhancedFormData.team.map(member => ({
          id: Date.now() + Math.random(),
          personId: null,
          personName: member.personName || member.name,
          role: member.role || 'necunoscut',
          characterName: member.characterName || null
        }));
        setTeam(prev => [...prev, ...newTeamMembers]);
      }

      // Add images if found
      if (enhancedFormData.images && Array.isArray(enhancedFormData.images)) {
        const newImages = enhancedFormData.images.map(img => ({
          id: Date.now() + Math.random(),
          url: img.url || img,
          caption: img.caption || '',
          source: img.source || ''
        }));
        setImages(prev => [...prev, ...newImages]);
      }
      
      setAiSearchResults({ productionData: enhancedFormData });
      setAiSearchQuery(searchTitle);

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
      title_ro: '',
      title_en: '',
      language: '',
      premiereDate: '',
      endDate: '',
      salaPremierei: '',
      venue: '',
      city: '',
      country: 'România',
      posterUrl: '',
      institution: '',
      type: '',
      genres: [],
      season: '',
      durationHours: '',
      durationMinutes: '',
      acts: '',
      synopsis: '',
      synopsisEn: '',
      programNotes: '',
      internalNotes: '',
      notes_en: '',
      description_en: '',
      parent_id: null,
      isActive: true
    }));

    setAiSearchResults(null);
    setAiSearchQuery('');
    setTeam([]);
    setImages([]);
    setVideos([]);
    setExternalLinks([]);
    setDocuments([]);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
  };

  // AI search functionality
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți titlul producției pentru căutare' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));

    try {
      const productionData = await aiService.searchProductionData(aiSearchQuery);
      setAiSearchResults({ productionData });
    } catch (error) {
      console.error('AI search error:', error);
      setErrors(prev => ({ ...prev, aiSearch: 'Eroare la căutarea cu AI. Încercați din nou.' }));
    } finally {
      setIsAiSearching(false);
    }
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    
    const validationErrors = {};
    if (!formData.title) validationErrors.title = 'Titlul este obligatoriu';
    if (!formData.premiereDate) validationErrors.premiereDate = 'Data premierei este obligatorie';
    if (!formData.institution) validationErrors.institution = 'Instituția este obligatorie';
    if (!formData.type) validationErrors.type = 'Tipul spectacolului este obligatoriu';
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }

    try {
      const dataToSubmit = {
        ...formData,
        images,
        videos,
        externalLinks,
        documents,
        team
      };
      
      await onSubmit(dataToSubmit);
    } catch (error) {
      setErrors({ form: 'Eroare la salvarea datelor' });
    } finally {
      setIsLoading(false);
    }
  };

  // Media handlers
  const handleAddImage = () => {
    setImages([...images, { url: '', caption: '', source: '' }]);
  };

  const handleImageChange = (idx, field, value) => {
    setImages(images.map((img, i) => i === idx ? { ...img, [field]: value } : img));
  };

  const handleRemoveImage = (idx) => {
    setImages(images.filter((_, i) => i !== idx));
  };

  const handleAddVideo = () => {
    setVideos([...videos, { videoUrl: '', title: '', description: '', videoType: 'direct' }]);
  };

  const handleVideoChange = (idx, field, value) => {
    setVideos(videos.map((video, i) => i === idx ? { ...video, [field]: value } : video));
  };

  const handleRemoveVideo = (idx) => {
    setVideos(videos.filter((_, i) => i !== idx));
  };

  const handleAddExternalLink = () => {
    setExternalLinks([...externalLinks, { title: '', url: '', description: '' }]);
  };

  const handleExternalLinkChange = (idx, field, value) => {
    setExternalLinks(externalLinks.map((link, i) => i === idx ? { ...link, [field]: value } : link));
  };

  const handleRemoveExternalLink = (idx) => {
    setExternalLinks(externalLinks.filter((_, i) => i !== idx));
  };

  const handleAddDocument = () => {
    setDocuments([...documents, { title: '', url: '', description: '' }]);
  };

  const handleDocumentChange = (idx, field, value) => {
    setDocuments(documents.map((doc, i) => i === idx ? { ...doc, [field]: value } : doc));
  };

  const handleRemoveDocument = (idx) => {
    setDocuments(documents.filter((_, i) => i !== idx));
  };

  // Team management
  const handleAddTeamMember = () => {
    setTeam([...team, { personId: '', personName: '', role: '', characterName: '' }]);
  };

  const handleTeamMemberChange = (idx, field, value) => {
    setTeam(team.map((member, i) => i === idx ? { ...member, [field]: value } : member));
  };

  const handleRemoveTeamMember = (idx) => {
    setTeam(team.filter((_, i) => i !== idx));
  };

  const handlePersonFormSubmit = async (data) => {
    try {
      const res = await axios.post('/api/persons', data);
      const newPerson = res.data.person;
      
      if (personModal.idx !== null && personModal.idx < team.length) {
        const existingRole = team[personModal.idx]?.role || '';
        const updatedTeam = [...team];
        updatedTeam[personModal.idx] = { 
          personId: newPerson._id,
          personName: newPerson.name,
          role: existingRole,
          characterName: updatedTeam[personModal.idx]?.characterName || ''
        };
        setTeam(updatedTeam);
      } else {
        setTeam([...team, {
          personId: newPerson._id,
          personName: newPerson.name,
          role: '',
          characterName: ''
        }]);
      }
      
      setPersonModal({ open: false, idx: null });
    } catch (err) {
      console.error("Error creating new person:", err);
      alert('Eroare la salvarea persoanei!');
    }
  };

  const handleAddDetectedPersons = (detectedPersons) => {
    if (detectedPersons && detectedPersons.length > 0) {
      const newTeamMembers = detectedPersons.map(person => ({
        personId: null,
        personName: person.name,
        role: person.role || '',
        characterName: person.character || ''
      }));
      
      setTeam(prevTeam => [...prevTeam, ...newTeamMembers]);
    }
    
    setNotification(prev => ({ ...prev, visible: false }));
  };

  const handleIgnoreDetectedPersons = () => {
    setNotification(prev => ({ ...prev, visible: false }));
  };

  return (
    <div className="h-full flex flex-col">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 flex-shrink-0">
          {errors.form}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">        {/* Enhanced AI Search Bar - Always visible */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-lg border border-blue-100 mb-4 flex-shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <i className="fas fa-robot text-blue-600"></i>
            <span className="text-sm font-medium text-blue-700">Căutare inteligentă</span>
            {aiSearchResults && !isAiSearching && (
              <span className="text-xs text-green-600 font-medium">
                <i className="fas fa-check-circle mr-1"></i>Informații găsite
              </span>
            )}
          </div>
          <div className="flex gap-1 mb-2">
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
              placeholder="Introdu titlul producției (ex: Hamlet, Romeo și Julieta)..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              disabled={isAiSearching}
              autoComplete="off"
            />
            <div className="flex gap-1">
              <button
                type="button"
                onClick={handleAiSearch}
                disabled={isAiSearching || !aiSearchQuery.trim()}
                className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-1"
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
                className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-1 btn-ai-complete"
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
                typeof val === 'string' ? val.trim() !== '' : 
                Array.isArray(val) ? val.length > 0 : false
              ) || team.length > 0) && (
                <button
                  type="button"
                  onClick={handleClearAiData}
                  className="px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm flex items-center gap-1 btn-ai-clear"
                  title="Șterge datele completate de AI"
                >
                  <i className="fas fa-eraser"></i>
                  <span>Șterge AI</span>
                </button>
              )}
            </div>
          </div>
          
          {/* AI Search Status and Results */}
          {errors.aiSearch && (
            <div className="mt-2 text-red-600 text-sm flex items-center gap-2">
              <i className="fas fa-exclamation-circle"></i>
              <span>{errors.aiSearch}</span>
            </div>
          )}
          
          {aiSearchResults && !isAiSearching && (
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-700 font-medium mb-1">
                <i className="fas fa-check-circle"></i>
                <span>Informații găsite și completate</span>
              </div>
              <div className="text-sm text-gray-600">
                <p>S-au găsit informații despre "{aiSearchResults.productionData?.title || aiSearchQuery}" și s-au completat automat în formular.</p>
              </div>
            </div>
          )}
        </div>

        {/* Tabs Navigation */}
        <div className="border-b border-gray-200 mb-4 flex-shrink-0">
          <nav className="flex space-x-1 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-100 text-blue-700 border border-blue-200'
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                }`}
              >
                <i className={`${tab.icon} text-xs`}></i>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Scrollable Tab Content */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-2">
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label="Titlu original" 
                  name="title" 
                  value={formData.title} 
                  onChange={handleChange} 
                  required={true} 
                  error={errors.title} 
                />
                <FormInput 
                  label="Titlu secundar" 
                  name="originalTitle" 
                  value={formData.originalTitle} 
                  onChange={handleChange} 
                  error={errors.originalTitle} 
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label="Titlu în română" 
                  name="title_ro" 
                  value={formData.title_ro} 
                  onChange={handleChange} 
                  error={errors.title_ro} 
                />
                <FormInput 
                  label="Titlu în engleză" 
                  name="title_en" 
                  value={formData.title_en} 
                  onChange={handleChange} 
                  error={errors.title_en} 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label="Instituție" 
                  name="institution" 
                  type="select" 
                  value={formData.institution} 
                  onChange={handleChange} 
                  required={true} 
                  options={institutions.map(inst => ({ value: inst._id, label: inst.name }))} 
                  error={errors.institution} 
                />
                <FormInput 
                  label="Tip spectacol" 
                  name="type" 
                  type="select" 
                  value={formData.type} 
                  onChange={handleChange} 
                  required={true} 
                  options={typeOptions} 
                  error={errors.type} 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label="Limba spectacolului" 
                  name="language" 
                  type="select" 
                  value={formData.language} 
                  onChange={handleChange} 
                  options={languageOptions} 
                  error={errors.language} 
                />
                <FormInput 
                  label="Stagiunea" 
                  name="season" 
                  value={formData.season} 
                  onChange={handleChange} 
                  placeholder="ex: 2023-2024" 
                  error={errors.season} 
                />
              </div>
            </div>
          )}

          {activeTab === 'dates' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label="Data premierei" 
                  name="premiereDate" 
                  type="date" 
                  value={formData.premiereDate} 
                  onChange={handleChange} 
                  required={true} 
                  error={errors.premiereDate} 
                />
                <FormInput 
                  label="Data închiderii" 
                  name="endDate" 
                  type="date" 
                  value={formData.endDate} 
                  onChange={handleChange} 
                  error={errors.endDate} 
                />
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Durată spectacol</h4>
                <div className="grid grid-cols-3 gap-4">
                  <FormInput 
                    label="Ore" 
                    name="durationHours" 
                    type="number" 
                    value={formData.durationHours} 
                    onChange={handleChange} 
                    min="0" 
                    max="12" 
                    error={errors.durationHours} 
                  />
                  <FormInput 
                    label="Minute" 
                    name="durationMinutes" 
                    type="number" 
                    value={formData.durationMinutes} 
                    onChange={handleChange} 
                    min="0" 
                    max="59" 
                    error={errors.durationMinutes} 
                  />
                  <FormInput 
                    label="Acte" 
                    name="acts" 
                    type="number" 
                    value={formData.acts} 
                    onChange={handleChange} 
                    min="1" 
                    max="10" 
                    error={errors.acts} 
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'location' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label="Venue/Teatru" 
                  name="venue" 
                  value={formData.venue} 
                  onChange={handleChange} 
                  error={errors.venue} 
                />
                <FormInput 
                  label="Sala premierei" 
                  name="salaPremierei" 
                  value={formData.salaPremierei} 
                  onChange={handleChange} 
                  error={errors.salaPremierei} 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label="Oraș" 
                  name="city" 
                  value={formData.city} 
                  onChange={handleChange} 
                  error={errors.city} 
                />
                <FormInput 
                  label="Țară" 
                  name="country" 
                  value={formData.country} 
                  onChange={handleChange} 
                  error={errors.country} 
                />
              </div>

              <FormInput 
                label="URL poster oficial" 
                name="posterUrl" 
                value={formData.posterUrl} 
                onChange={handleChange} 
                placeholder="https://..." 
                error={errors.posterUrl} 
              />
            </div>
          )}

          {activeTab === 'content' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sinopsis</label>
                <div className="flex gap-2 items-start">
                  <div className="flex-1">
                    <ReactQuill
                      theme="snow"
                      value={formData.synopsis}
                      onChange={val => handleQuillChange('synopsis', val)}
                      className="bg-white rounded border border-gray-200"
                      placeholder="Adaugă sinopsis..."
                      modules={quillModules}
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setPreview({ open: true, field: 'synopsis', html: formData.synopsis })} 
                    className="px-3 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-xs font-semibold"
                  >
                    <i className="fas fa-eye"></i>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sinopsis în engleză</label>
                <div className="flex gap-2 items-start">
                  <div className="flex-1">
                    <ReactQuill
                      theme="snow"
                      value={formData.synopsisEn}
                      onChange={val => handleQuillChange('synopsisEn', val)}
                      className="bg-white rounded border border-gray-200"
                      placeholder="Add synopsis in English..."
                      modules={quillModules}
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setPreview({ open: true, field: 'synopsisEn', html: formData.synopsisEn })} 
                    className="px-3 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-xs font-semibold"
                  >
                    <i className="fas fa-eye"></i>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Caietul de spectacol</label>
                <div className="flex gap-2 items-start">
                  <div className="flex-1">
                    <ReactQuill
                      theme="snow"
                      value={formData.programNotes}
                      onChange={val => handleQuillChange('programNotes', val)}
                      className="bg-white rounded border border-gray-200"
                      placeholder="Adaugă caietul de spectacol..."
                      modules={quillModules}
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setPreview({ open: true, field: 'programNotes', html: formData.programNotes })} 
                    className="px-3 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-xs font-semibold"
                  >
                    <i className="fas fa-eye"></i>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Note interne</label>
                <div className="flex gap-2 items-start">
                  <div className="flex-1">
                    <ReactQuill
                      theme="snow"
                      value={formData.internalNotes}
                      onChange={val => handleQuillChange('internalNotes', val)}
                      className="bg-white rounded border border-gray-200"
                      placeholder="Adaugă note interne..."
                      modules={quillModules}
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setPreview({ open: true, field: 'internalNotes', html: formData.internalNotes })} 
                    className="px-3 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-xs font-semibold"
                  >
                    <i className="fas fa-eye"></i>
                  </button>
                </div>
                <div className="flex justify-end mt-2">
                  <AIDetectionButton 
                    onClick={() => detectPersonsFromText(true)}
                    isProcessing={aiProcessing}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-semibold text-gray-700">Membri echipei</h4>
                <button
                  type="button"
                  onClick={handleAddTeamMember}
                  className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                >
                  <i className="fas fa-plus mr-1"></i>Adaugă membru
                </button>
              </div>
              
              {team.length === 0 && (
                <div className="text-gray-400 italic text-center py-4">
                  Nu există membri în echipă
                </div>
              )}
              
              {team.map((member, idx) => (
                <div key={idx} className="border rounded-lg p-3 bg-gray-50">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FormInput
                      label="Nume persoană"
                      name={`member-name-${idx}`}
                      value={member.personName}
                      onChange={e => handleTeamMemberChange(idx, 'personName', e.target.value)}
                      placeholder="Numele persoanei"
                    />
                    <FormInput
                      label="Rol/Funcție"
                      name={`member-role-${idx}`}
                      value={member.role}
                      onChange={e => handleTeamMemberChange(idx, 'role', e.target.value)}
                      placeholder="ex: Regizor, Actor, etc."
                    />
                    <FormInput
                      label="Personaj"
                      name={`member-character-${idx}`}
                      value={member.characterName}
                      onChange={e => handleTeamMemberChange(idx, 'characterName', e.target.value)}
                      placeholder="Numele personajului (opțional)"
                    />
                  </div>
                  <div className="flex justify-end mt-2">
                    <button
                      type="button"
                      onClick={() => handleRemoveTeamMember(idx)}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      <i className="fas fa-trash-alt mr-1"></i>Elimină
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-6">
              {/* Images Section */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-sm font-semibold text-gray-700">Imagini</h4>
                  <button
                    type="button"
                    onClick={handleAddImage}
                    className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                  >
                    <i className="fas fa-plus mr-1"></i>Adaugă imagine
                  </button>
                </div>
                
                {images.map((image, idx) => (
                  <div key={idx} className="border rounded-lg p-3 bg-gray-50 mb-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <FormInput
                        label="URL imagine"
                        name={`image-url-${idx}`}
                        value={image.url}
                        onChange={e => handleImageChange(idx, 'url', e.target.value)}
                        placeholder="https://example.com/image.jpg"
                      />
                      <FormInput
                        label="Legendă"
                        name={`image-caption-${idx}`}
                        value={image.caption}
                        onChange={e => handleImageChange(idx, 'caption', e.target.value)}
                        placeholder="Descrierea imaginii"
                      />
                    </div>
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        <i className="fas fa-trash-alt mr-1"></i>Elimină
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Videos Section */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-sm font-semibold text-gray-700">Videoclipuri</h4>
                  <button
                    type="button"
                    onClick={handleAddVideo}
                    className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                  >
                    <i className="fas fa-plus mr-1"></i>Adaugă video
                  </button>
                </div>
                
                {videos.map((video, idx) => (
                  <div key={idx} className="border rounded-lg p-3 bg-gray-50 mb-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <FormInput
                        label="URL video"
                        name={`video-url-${idx}`}
                        value={video.videoUrl}
                        onChange={e => handleVideoChange(idx, 'videoUrl', e.target.value)}
                        placeholder="https://youtube.com/watch?v=..."
                      />
                      <FormInput
                        label="Titlu"
                        name={`video-title-${idx}`}
                        value={video.title}
                        onChange={e => handleVideoChange(idx, 'title', e.target.value)}
                        placeholder="Titlul videoclipului"
                      />
                    </div>
                    <FormInput
                      label="Descriere"
                      name={`video-desc-${idx}`}
                      value={video.description}
                      onChange={e => handleVideoChange(idx, 'description', e.target.value)}
                      placeholder="Descrierea videoclipului"
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => handleRemoveVideo(idx)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        <i className="fas fa-trash-alt mr-1"></i>Elimină
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'links' && (
            <div className="space-y-6">
              {/* External Links */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-sm font-semibold text-gray-700">Linkuri externe</h4>
                  <button
                    type="button"
                    onClick={handleAddExternalLink}
                    className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                  >
                    <i className="fas fa-plus mr-1"></i>Adaugă link
                  </button>
                </div>
                
                {externalLinks.map((link, idx) => (
                  <div key={idx} className="border rounded-lg p-3 bg-gray-50 mb-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <FormInput
                        label="Titlu"
                        name={`link-title-${idx}`}
                        value={link.title}
                        onChange={e => handleExternalLinkChange(idx, 'title', e.target.value)}
                      />
                      <FormInput
                        label="URL"
                        name={`link-url-${idx}`}
                        value={link.url}
                        onChange={e => handleExternalLinkChange(idx, 'url', e.target.value)}
                        placeholder="https://example.com"
                      />
                    </div>
                    <FormInput
                      label="Descriere"
                      name={`link-desc-${idx}`}
                      value={link.description}
                      onChange={e => handleExternalLinkChange(idx, 'description', e.target.value)}
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => handleRemoveExternalLink(idx)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        <i className="fas fa-trash-alt mr-1"></i>Elimină
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Documents */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-sm font-semibold text-gray-700">Documente</h4>
                  <button
                    type="button"
                    onClick={handleAddDocument}
                    className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                  >
                    <i className="fas fa-plus mr-1"></i>Adaugă document
                  </button>
                </div>
                
                {documents.map((doc, idx) => (
                  <div key={idx} className="border rounded-lg p-3 bg-gray-50 mb-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <FormInput
                        label="Titlu document"
                        name={`doc-title-${idx}`}
                        value={doc.title}
                        onChange={e => handleDocumentChange(idx, 'title', e.target.value)}
                      />
                      <FormInput
                        label="URL sau fișier"
                        name={`doc-url-${idx}`}
                        value={doc.url}
                        onChange={e => handleDocumentChange(idx, 'url', e.target.value)}
                        placeholder="Link sau calea fișierului"
                      />
                    </div>
                    <FormInput
                      label="Descriere"
                      name={`doc-desc-${idx}`}
                      value={doc.description}
                      onChange={e => handleDocumentChange(idx, 'description', e.target.value)}
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => handleRemoveDocument(idx)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        <i className="fas fa-trash-alt mr-1"></i>Elimină
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Submit Section - Fixed at bottom */}
        <div className="border-t pt-4 flex-shrink-0">
          <div className="flex justify-end gap-3">
            <button 
              type="button" 
              onClick={() => window.history.back()} 
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Anulează
            </button>
            <button 
              type="submit" 
              disabled={isLoading} 
              className={`px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isLoading ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Se procesează...
                </>
              ) : (
                buttonText
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Preview Modal */}
      <PreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, field: '', html: '' })}
        title={
          preview.field === 'synopsis' ? 'Preview Sinopsis' :
          preview.field === 'synopsisEn' ? 'Preview Sinopsis în engleză' :
          preview.field === 'programNotes' ? 'Preview Caietul de spectacol' :
          preview.field === 'internalNotes' ? 'Preview Note interne' :
          'Preview'
        }
        html={preview.html}
      />

      {/* Modal pentru creare persoană nouă */}
      <Modal open={personModal.open} onClose={() => setPersonModal({ open: false, idx: null })} title="Adaugă persoană nouă">
        <PersonForm onSubmit={handlePersonFormSubmit} buttonText="Adaugă" />
      </Modal>
      
      {/* Notificări pentru persoane detectate automat */}
      <ConfirmationNotification
        isVisible={notification.visible}
        title={notification.title}
        message={notification.message}
        type={notification.type}
        onConfirm={notification.type === 'info' ? () => handleAddDetectedPersons(notification.data) : null}
        onCancel={notification.type === 'info' ? handleIgnoreDetectedPersons : () => setNotification(prev => ({ ...prev, visible: false }))}
        confirmText="Adaugă automat"
        cancelText={notification.type === 'info' ? "Ignoră" : "Închide"}
        data={notification.data}
      />
    </div>
  );
};

export default ProductionForm;
