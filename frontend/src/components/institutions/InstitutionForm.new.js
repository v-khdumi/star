import React, { useState, useEffect } from 'react';
import FormInput from '../form/FormInput';
import { useAuth } from '../../context/AuthContext';
import institutionDetectionService from '../../services/institutionDetectionService';
import fallbackInstitutionService from '../../services/fallbackInstitutionService';
import aiService from '../../services/aiService';
import ConfirmationNotification from '../common/ConfirmationNotification';

const InstitutionForm = ({ institution = null, onSubmit, buttonText = 'Salvează' }) => {
  const { user: currentUser } = useAuth();
  
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');
  
  // Tabs configuration - Standardized with other forms
  const tabs = [
    { id: 'basic', label: 'Informații de bază', icon: 'fas fa-info-circle' },
    { id: 'address', label: 'Adresă & Contact', icon: 'fas fa-map-marker-alt' },
    { id: 'details', label: 'Descriere & Imagini', icon: 'fas fa-file-alt' },
    { id: 'links', label: 'Linkuri externe', icon: 'fas fa-link' } // Added new tab for external links
  ];
    
  // State for form data
  const [formData, setFormData] = useState({
    name: '',
    shortName: '', 
    type: '',
    foundedYear: '',
    closedYear: '',
    address: {
      street: '',
      city: '',
      county: '',
      country: 'România',
      postalCode: ''
    },
    contact: {
      email: '',
      phone: '',
      website: ''
    },
    description: '',
    imageUrl: '',
    logoUrl: '', 
    isActive: true
  });
  
  // State for managing institution images
  const [institutionImages, setInstitutionImages] = useState([]);
  const [newImage, setNewImage] = useState({ imageUrl: '', caption: '' });
  
  // State for managing external links
  const [externalLinks, setExternalLinks] = useState([]);
  const [newLink, setNewLink] = useState({ title: '', url: '' });
  
  // State for form errors and loading states
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  
  // State pentru AI și detecția automată a instituțiilor
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [logoPreview, setLogoPreview] = useState('/images/institution-placeholder.jpg');
  
  // Institution types options
  const institutionTypes = [
    'Teatru național',
    'Teatru municipal',
    'Teatru de stat',
    'Teatru independent',
    'Companie de teatru',
    'Festival',
    'Școală de teatru',
    'Operă națională',
    'Centru cultural',
    'Asociație',
    'Fundație',
    'Filarmonica',
    'Muzeu',
    'Universitate',
    'Altele'
  ];
  
  useEffect(() => {
    const loadFormData = async () => {
      setIsLoading(true);
      try {
        // Load institution data if editing
        if (institution) {
          const data = {
            name: institution.name || '',
            shortName: institution.shortName || '',
            type: institution.type || '',
            foundedYear: institution.foundedYear || '',
            closedYear: institution.closedYear || '',
            address: {
              street: institution.address?.street || '',
              city: institution.city || institution.address?.city || '',
              county: institution.address?.county || '',
              country: institution.country || institution.address?.country || 'România',
              postalCode: institution.address?.postalCode || ''
            },
            contact: {
              email: institution.contact?.email || institution.contactEmail || '',
              phone: institution.contact?.phone || institution.contactPhone || '',
              website: institution.contact?.website || institution.website || ''
            },
            description: institution.description || '',
            imageUrl: institution.imageUrl || '',
            logoUrl: institution.logoUrl || '',
            isActive: institution.isActive !== undefined ? institution.isActive : true
          };
          
          setFormData(data);
          
          // Load logo preview if available
          if (data.logoUrl) {
            const img = new Image();
            img.onload = () => setLogoPreview(data.logoUrl);
            img.onerror = () => setLogoPreview('/images/institution-placeholder.jpg');
            img.src = data.logoUrl;
          }
          
          // Load institution images if available
          if (institution.images && Array.isArray(institution.images)) {
            setInstitutionImages(institution.images);
          }
          
          // Load external links if available
          if (institution.externalLinks && Array.isArray(institution.externalLinks)) {
            setExternalLinks(institution.externalLinks);
          }
        }
      } catch (error) {
        console.error('Error loading institution data:', error);
        setErrors({ form: 'Eroare la încărcarea datelor instituției' });
      }
      setIsLoading(false);
    };
    
    loadFormData();
  }, [institution]);
  
  useEffect(() => {
    if (formData.logoUrl && formData.logoUrl.trim() !== '') {
      const img = new Image();
      img.onload = () => setLogoPreview(formData.logoUrl);
      img.onerror = () => setLogoPreview('/images/institution-placeholder.jpg');
      img.src = formData.logoUrl;
    } else {
      setLogoPreview('/images/institution-placeholder.jpg');
    }
  }, [formData.logoUrl]);
  
  // Handle form data changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Handle nested properties
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
    
    // Clear error if exists
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };
  // Handle AI search
  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți numele instituției pentru căutare' }));
      return;
    }
    
    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    setAiSearchResults(null); // Clear previous results
    setShowConfirmation(false); // Reset confirmation state
    
    try {
      let result;
      const searchTerm = aiSearchQuery.trim();
      console.log(`Searching for institution data: "${searchTerm}"`);
      
      // Try to search using the primary institution detection service
      try {
        result = await institutionDetectionService.searchInstitutionData(searchTerm);
        console.log('=== PRIMARY DETECTION SERVICE RESPONSE ===');
        console.log('Full result object:', JSON.stringify(result, null, 2));
        console.log('Result type:', typeof result);
        console.log('Result has institutionData:', !!(result && result.institutionData));
        if (result && result.institutionData) {
          console.log('institutionData type:', typeof result.institutionData);
          console.log('institutionData keys:', Object.keys(result.institutionData));
        }
      } catch (error) {        
        console.warn('Primary detection service failed, trying fallback:', error);
        result = await fallbackInstitutionService.searchInstitutionData(searchTerm);
        console.log('=== FALLBACK DETECTION SERVICE RESPONSE ===');
        console.log('Fallback result:', JSON.stringify(result, null, 2));
      }
      
      if (!result || (!result.institutionData && Object.keys(result).length === 0)) {
        console.warn('=== EMPTY RESULT DETECTED ===');
        console.warn('Result is null/undefined:', !result);
        console.warn('Result has no institutionData:', result && !result.institutionData);
        console.warn('Result is empty object:', result && Object.keys(result).length === 0);
        console.warn('Empty result returned from both detection services');
        setErrors(prev => ({ ...prev, aiSearch: 'Nu s-au găsit informații pentru această instituție.' }));
        return;
      }
        console.log('=== SETTING AI SEARCH RESULTS ===');
      console.log('About to set aiSearchResults to:', JSON.stringify(result, null, 2));
      setAiSearchResults(result);
      
      // Apply data immediately instead of showing confirmation
      console.log('=== APPLYING DATA DIRECTLY ===');
      handleApplyAiData(result);
    } catch (error) {
      console.error('AI search error:', error);
      setErrors(prev => ({ ...prev, aiSearch: 'Eroare la căutarea datelor. Încercați din nou.' }));
    } finally {
      setIsAiSearching(false);
    }  };
    // Apply AI search results
  const handleApplyAiData = (resultData) => {
    const dataToUse = resultData || aiSearchResults;
    
    if (!dataToUse) {
      console.error("No AI search results available to apply");
      return;
    }
    
    console.log("=== APPLYING AI DATA ===");
    console.log("Full aiSearchResults object:", JSON.stringify(dataToUse, null, 2));
    
    // Extrage toate posibilele date relevante din răspunsul AI
    // Verificăm mai multe niveluri de structură posibile
    const data = dataToUse.institutionData || dataToUse;
    let images = [];
    let links = [];
    
    console.log("=== EXTRACTING DATA STRUCTURE ===");
    
    // Extrage imagini din toate posibilele locații
    if (data.images && Array.isArray(data.images) && data.images.length > 0) {
      console.log("Found images array in root data:", data.images.length);
      images = [...images, ...data.images];
    }
    
    // Extrage și linkurile externe din toate posibilele locații
    if (data.externalLinks && Array.isArray(data.externalLinks) && data.externalLinks.length > 0) {
      console.log("Found externalLinks array in root data:", data.externalLinks.length);
      links = [...links, ...data.externalLinks];
    }
    
    // Verificăm dacă există links sau socialMedia în date
    if (data.links && Array.isArray(data.links) && data.links.length > 0) {
      console.log("Found links array in root data:", data.links.length);
      links = [...links, ...data.links.map(link => ({
        title: link.title || link.name || "Link extern",
        url: link.url || link.href || link.link
      }))];
    }
    
    if (data.socialMedia && Array.isArray(data.socialMedia) && data.socialMedia.length > 0) {
      console.log("Found socialMedia array:", data.socialMedia.length);
      links = [...links, ...data.socialMedia.map(social => ({
        title: social.platform || social.name || social.title || "Social media",
        url: social.url || social.href || social.link
      }))];
    }
    
    // Verificăm și pentru posibile linkuri individuale
    const possibleLinkFields = ['website', 'officialWebsite', 'homepage', 'facebookPage', 'facebookUrl',
                               'twitterUrl', 'instagramUrl', 'youtubeUrl', 'linkedinUrl'];
      possibleLinkFields.forEach(field => {
      if (data[field] && typeof data[field] === 'string' && data[field].trim() !== '') {
        // Validează URL-ul înainte de a-l adăuga
        const url = data[field].trim();
        if (url.match(/^https?:\/\//i) || url.includes('.')) {
          console.log(`Found individual link in ${field}: ${url}`);
          links.push({
            title: field.replace('Url', '').replace(/([A-Z])/g, ' $1').trim(),
            url: url
          });
        } else {
          console.warn(`Found invalid URL in ${field}: ${url}`);
        }
      }
    });
    
    // Verificăm dacă există o imagine principală sau logo care poate fi adăugat la images
    const possibleImageFields = ['imageUrl', 'mainImage', 'primaryImage', 'image', 'photo', 
                                'logoUrl', 'logo', 'thumbnailUrl', 'thumbnail', 'coverImage'];
    
    possibleImageFields.forEach(field => {
      if (data[field] && typeof data[field] === 'string' && data[field].trim() !== '') {
        console.log(`Found individual image in ${field}: ${data[field]}`);
        // Adăugăm la array-ul de imagini doar dacă nu este deja logoUrl
        if (field !== 'logoUrl' && field !== 'logo') {
          images.push({
            imageUrl: data[field],
            caption: `Imagine ${data.name || 'instituție'}`
          });
        }
      }
    });
    
    console.log("Extracted images:", images.length);
    console.log("Extracted links:", links.length);
    
    // Normalizează datele pentru a include toate câmpurile posibile
    const normalizedData = {
      ...data,
      name: data.name || '',
      shortName: data.shortName || data.acronym || data.abbreviation || '',
      type: data.type || data.institutionType || data.category || data.venueType || '',
      foundedYear: data.foundedYear || data.yearFounded || data.founded || data.establishedYear || '',
      closedYear: data.closedYear || data.yearClosed || data.closed || '',
      description: data.description || data.about || data.info || data.summary || '',
      logoUrl: data.logoUrl || data.logo || '',
      imageUrl: data.imageUrl || data.mainImage || data.image || '',
      
      // Handle address properties which might be in different locations
      city: data.city || (data.address && data.address.city) || (data.location && data.location.city) || '',
      county: (data.address && data.address.county) || data.county || (data.location && data.location.county) || '',
      country: data.country || (data.address && data.address.country) || (data.location && data.location.country) || 'România',
      street: (data.address && data.address.street) || data.street || (data.location && data.location.street) || data.address || '',
      postalCode: (data.address && data.address.postalCode) || data.postalCode || (data.location && data.location.postalCode) || '',
      
      // Handle contact properties which might be in different locations
      contactEmail: data.contactEmail || data.email || (data.contact && data.contact.email) || '',
      contactPhone: data.contactPhone || data.phone || (data.contact && data.contact.phone) || '',
      contactWebsite: data.website || data.officialWebsite || (data.contact && data.contact.website) || data.url || '',
      
      // Adăugăm colecțiile extrase
      extractedImages: images,
      extractedLinks: links
    };
    
    console.log("Normalized data for population:", normalizedData);
    
    setFormData(prev => {
      const updatedData = { ...prev };
        
      // Aplicăm câmpurile de bază direct
      if (normalizedData.name) updatedData.name = normalizedData.name;
      if (normalizedData.shortName) updatedData.shortName = normalizedData.shortName;
      
      // Fix îmbunătățit pentru tipul instituției
      if (normalizedData.type) {
        console.log("Trying to match institution type:", normalizedData.type);
        
        // Funcție pentru curățarea textului pentru comparație
        const cleanForComparison = (text) => {
          return text.toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove diacritics
            .replace(/[^\w\s]/g, "") // remove punctuation
            .trim();
        };
        
        // Tipul normalizat pentru comparație
        const normalizedType = cleanForComparison(normalizedData.type);
        
        // Tipuri comune în limba română și engleză pentru a ajuta potrivirile
        const typeMap = {
          "teatru": "Teatru de stat",
          "theater": "Teatru de stat",
          "theatre": "Teatru de stat",
          "teatru national": "Teatru național",
          "national theatre": "Teatru național",
          "national theater": "Teatru național",
          "teatru municipal": "Teatru municipal",
          "municipal theatre": "Teatru municipal",
          "municipal theater": "Teatru municipal",
          "teatru independent": "Teatru independent",
          "independent theatre": "Teatru independent",
          "independent theater": "Teatru independent",
          "companie": "Companie de teatru",
          "company": "Companie de teatru",
          "theatre company": "Companie de teatru",
          "theater company": "Companie de teatru",
          "festival": "Festival",
          "scoala": "Școală de teatru",
          "school": "Școală de teatru",
          "theatre school": "Școală de teatru",
          "theater school": "Școală de teatru",
          "opera": "Operă națională",
          "opera house": "Operă națională",
          "national opera": "Operă națională",
          "centru cultural": "Centru cultural",
          "cultural center": "Centru cultural",
          "cultural centre": "Centru cultural",
          "asociatie": "Asociație",
          "association": "Asociație",
          "fundatie": "Fundație",
          "foundation": "Fundație",
          "filarmonica": "Filarmonica",
          "philharmonic": "Filarmonica",
          "muzeu": "Muzeu",
          "museum": "Muzeu",
          "universitate": "Universitate",
          "university": "Universitate"
        };
        
        // Încercăm mai întâi să găsim o potrivire în maparea tipurilor
        let foundType = null;
        
        // Verifică maparea tipurilor pentru o potrivire directă
        for (const [key, value] of Object.entries(typeMap)) {
          if (normalizedType.includes(cleanForComparison(key))) {
            foundType = value;
            console.log(`Found type match in mapping: ${key} -> ${value}`);
            break;
          }
        }
        
        // Dacă nu găsim o potrivire în mapare, încercăm potrivirea cu lista de tipuri
        if (!foundType) {
          // Încearcă o potrivire exactă mai întâi
          foundType = institutionTypes.find(type => 
            cleanForComparison(type) === normalizedType
          );
          
          // Dacă nu găsim o potrivire exactă, încercăm o potrivire parțială
          if (!foundType) {
            foundType = institutionTypes.find(type => 
              normalizedType.includes(cleanForComparison(type)) || 
              cleanForComparison(type).includes(normalizedType)
            );
          }
        }
        
        console.log("Matched institution type:", foundType);
        updatedData.type = foundType || "Altele"; // Folosim "Altele" ca tip implicit dacă nu găsim o potrivire
      }
      
      if (normalizedData.foundedYear) updatedData.foundedYear = normalizedData.foundedYear;
      if (normalizedData.closedYear) updatedData.closedYear = normalizedData.closedYear;
      if (normalizedData.description) updatedData.description = normalizedData.description;
      
      // Actualizăm logoUrl dacă există - folosim prima imagine disponibilă dacă nu există logo
      if (normalizedData.logoUrl) {
        updatedData.logoUrl = normalizedData.logoUrl;
      } else if (normalizedData.imageUrl) {
        updatedData.logoUrl = normalizedData.imageUrl;
      } else if (normalizedData.extractedImages && normalizedData.extractedImages.length > 0) {
        // Dacă nu avem logo dar avem imagini, folosim prima imagine ca logo
        const firstImage = normalizedData.extractedImages[0];
        updatedData.logoUrl = firstImage.imageUrl || firstImage.url || '';
      }
      
      // Address - ensure we properly update all address fields
      updatedData.address = { ...prev.address };
      
      // Use normalized values for address fields
      if (normalizedData.street) updatedData.address.street = normalizedData.street;
      if (normalizedData.city) updatedData.address.city = normalizedData.city;
      if (normalizedData.county) updatedData.address.county = normalizedData.county;
      if (normalizedData.country) updatedData.address.country = normalizedData.country;
      if (normalizedData.postalCode) updatedData.address.postalCode = normalizedData.postalCode;
      
      // Contact information - ensure we properly update all contact fields
      updatedData.contact = { ...prev.contact };
      if (normalizedData.contactEmail) updatedData.contact.email = normalizedData.contactEmail;
      if (normalizedData.contactPhone) updatedData.contact.phone = normalizedData.contactPhone;
      if (normalizedData.contactWebsite) updatedData.contact.website = normalizedData.contactWebsite;
        
      // Log which fields were updated - more detailed logging
      console.log('AI data applied to form fields:', {
        name: normalizedData.name ? `Updated to: ${normalizedData.name}` : 'No update',
        shortName: normalizedData.shortName ? `Updated to: ${normalizedData.shortName}` : 'No update',
        type: updatedData.type ? `Updated to: ${updatedData.type}` : 'No update',
        foundedYear: normalizedData.foundedYear ? `Updated to: ${normalizedData.foundedYear}` : 'No update',
        address: {
          street: normalizedData.street ? `Updated to: ${normalizedData.street}` : 'No update',
          city: normalizedData.city ? `Updated to: ${normalizedData.city}` : 'No update',
          country: normalizedData.country ? `Updated to: ${normalizedData.country}` : 'No update'
        },
        contact: {
          email: normalizedData.contactEmail ? `Updated to: ${normalizedData.contactEmail}` : 'No update',
          phone: normalizedData.contactPhone ? `Updated to: ${normalizedData.contactPhone}` : 'No update',
          website: normalizedData.contactWebsite ? `Updated to: ${normalizedData.contactWebsite}` : 'No update'
        },
        description: normalizedData.description ? 'Updated' : 'No update',
        logoUrl: updatedData.logoUrl ? `Updated to: ${updatedData.logoUrl}` : 'No update',
      });
      
      // Adăugăm toate imaginile extrase din răspunsul AI
      if (normalizedData.extractedImages && normalizedData.extractedImages.length > 0) {
        console.log(`Processing ${normalizedData.extractedImages.length} extracted images`);
        
        setInstitutionImages(prev => {
          const currentUrls = prev.map(img => img.imageUrl || img.url);
          const newImages = normalizedData.extractedImages.filter(img => {
            const imageUrl = img.imageUrl || img.url;
            return imageUrl && !currentUrls.includes(imageUrl);
          }).map(img => ({
            id: Date.now() + Math.random(),
            imageUrl: img.imageUrl || img.url,
            caption: img.caption || img.description || `Imagine ${normalizedData.name || 'instituție'}`,
            source: img.source || ''
          }));
          
          console.log(`Adding ${newImages.length} new images to institution`);
          return [...prev, ...newImages];
        });
      }
      
      // Adăugăm toate linkurile externe extrase
      if (normalizedData.extractedLinks && normalizedData.extractedLinks.length > 0) {
        console.log(`Processing ${normalizedData.extractedLinks.length} extracted links`);
        
        setExternalLinks(prev => {
          const currentUrls = prev.map(link => link.url);
          const newLinks = normalizedData.extractedLinks.filter(link => {
            const url = link.url || link.href || link.link;
            return url && !currentUrls.includes(url);
          }).map(link => ({
            id: Date.now() + Math.random(),
            title: link.title || link.name || link.platform || 'Link extern',
            url: link.url || link.href || link.link
          }));
          
          console.log(`Adding ${newLinks.length} new external links to institution`);
          return [...prev, ...newLinks];
        });
      }
      
      console.log("=== FIELD POPULATION COMPLETE ===");
      console.log("Final updated form data:", JSON.stringify(updatedData, null, 2));
      
      return updatedData;
    });
  };
  
  // Manage institution images
  const handleImageChange = (e) => {
    const { name, value } = e.target;
    setNewImage(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAddImage = () => {
    if (!newImage.imageUrl.trim()) {
      setErrors(prev => ({ ...prev, imageUrl: 'URL-ul imaginii este obligatoriu' }));
      return;
    }
    
    setInstitutionImages(prev => [...prev, { ...newImage, id: Date.now() }]);
    setNewImage({ imageUrl: '', caption: '' });
    setErrors(prev => ({ ...prev, imageUrl: '' }));
  };
  
  const handleRemoveImage = (id) => {
    setInstitutionImages(prev => prev.filter(image => image.id !== id));
  };
  
  // Manage external links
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
    // Format URL helper - îmbunătățit pentru validare URL
  const formatUrl = (url) => {
    if (!url || typeof url !== 'string') return '';
    
    // Curăță URL-ul
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return '';
    
    // Verifică dacă URL-ul începe deja cu http:// sau https://
    if (trimmedUrl.match(/^https?:\/\//i)) return trimmedUrl;
    
    // Verifică dacă avem un URL valid
    if (trimmedUrl.includes('.')) {
      return `https://${trimmedUrl}`;
    }
    
    // Dacă nu pare a fi un URL, returnează string-ul gol
    console.warn('URL invalid detectat:', url);
    return '';
  };
    // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    
    // Validate form
    const validationErrors = {};
    if (!formData.name) validationErrors.name = 'Numele instituției este obligatoriu';
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }
    
    try {
      // Log the user information for debugging
      console.log('Current user for audit:', currentUser);
      
      // Pregătim datele pentru backend într-un format compatibil
      // Extragem date din structurile nested pentru a le pregăti pentru backend
      const submissionData = {
        // Câmpuri de bază
        name: formData.name,
        shortName: formData.shortName || '',
        type: formData.type || 'Altele',
        foundedYear: formData.foundedYear || null,
        closedYear: formData.closedYear || null,
        description: formData.description || '',
        logoUrl: formData.logoUrl || '',
        isActive: formData.isActive,
        
        // Extragem datele de adresă
        address: formData.address?.street || '',
        city: formData.address?.city || '',
        county: formData.address?.county || '',
        country: formData.address?.country || 'România',
        postalCode: formData.address?.postalCode || '',
        
        // Extragem datele de contact
        contact_email: formData.contact?.email || '',
        contact_phone: formData.contact?.phone || '',
        website: formatUrl(formData.contact?.website) || '',
        
        // Include images and external links with proper formatting
        images: institutionImages.map(img => ({
          ...img,
          imageUrl: img.imageUrl || img.url || '',
          caption: img.caption || ''
        })),
        externalLinks: externalLinks.map(link => ({
          ...link,
          url: formatUrl(link.url) || ''
        })),
        
        // Adăugăm și structurile originale nested pentru compatibilitate
        addressInfo: formData.address,
        contactInfo: {
          ...formData.contact,
          website: formatUrl(formData.contact?.website)
        },
        
        // Add user information for auditing
        createdBy: currentUser?.id || null,
        updatedBy: currentUser?.id || null
      };
      
      console.log('Submitting institution data:', submissionData);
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

  // Enhanced AI auto-completion with one-click data population
  const handleOneClickAiCompletion = async () => {
    if (!formData.name && !aiSearchQuery) {
      setErrors(prev => ({ ...prev, aiSearch: 'Introduceți numele instituției în căutare sau completați numele în formular' }));
      return;
    }

    setIsAiSearching(true);
    setErrors(prev => ({ ...prev, aiSearch: '' }));
    setAiSearchResults(null);

    try {
      // Use either the search query or the form name
      const searchName = aiSearchQuery.trim() || formData.name.trim();
      
      // Use the enhanced aiService method for institution completion
      const enhancedFormData = await aiService.autoCompleteInstitutionForm(searchName, formData);
      
      // Apply the enhanced data with proper structure mapping
      setFormData(prev => ({
        ...prev,
        name: enhancedFormData.name || prev.name,
        shortName: enhancedFormData.shortName || prev.shortName,
        type: enhancedFormData.institutionType || enhancedFormData.type || prev.type,
        foundedYear: enhancedFormData.foundingYear || enhancedFormData.foundedYear || prev.foundedYear,
        address: {
          street: enhancedFormData.address || prev.address.street,
          city: enhancedFormData.city || prev.address.city,
          county: enhancedFormData.region || prev.address.county,
          country: enhancedFormData.country || prev.address.country,
          postalCode: prev.address.postalCode
        },
        contact: {
          email: enhancedFormData.email || prev.contact.email,
          phone: enhancedFormData.phone || prev.contact.phone,
          website: enhancedFormData.website || prev.contact.website
        },
        description: enhancedFormData.description || enhancedFormData.shortHistory || prev.description,
        imageUrl: enhancedFormData.imageUrl || prev.imageUrl
      }));
      
      setAiSearchResults({ institutionData: enhancedFormData });
      setAiSearchQuery(searchName);

      // Update logo preview if available
      if (enhancedFormData.imageUrl) {
        const img = new Image();
        img.onload = () => setLogoPreview(enhancedFormData.imageUrl);
        img.onerror = () => setLogoPreview('/images/institution-placeholder.jpg');
        img.src = enhancedFormData.imageUrl;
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
    const fieldsToKeep = ['name']; // Keep basic identification
    
    setFormData(prev => ({
      name: prev.name, // Keep the name
      shortName: '',
      type: '',
      foundedYear: '',
      closedYear: '',
      address: {
        street: '',
        city: '',
        county: '',
        country: 'România',
        postalCode: ''
      },
      contact: {
        email: '',
        phone: '',
        website: ''
      },
      description: '',
      imageUrl: '',
      logoUrl: '',
      isActive: true
    }));

    setAiSearchResults(null);
    setAiSearchQuery('');
    setLogoPreview('/images/institution-placeholder.jpg');
    setInstitutionImages([]);
    setExternalLinks([]);
  };

  return (
    <div className="flex flex-col bg-white rounded-lg shadow h-full max-h-full">
      {errors.form && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-2 flex-shrink-0 text-xs">
          {errors.form}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
        {/* AI Search Area - More compact and similar to PersonForm */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-2 rounded-lg border border-blue-100 mb-2 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 mb-1">
              <i className="fas fa-robot text-blue-600 text-xs"></i>
              <span className="text-xs font-medium text-blue-700">Căutare inteligentă</span>
            </div>
            {aiSearchResults && !isAiSearching && (
              <span className="text-xs text-green-600 font-medium">
                <i className="fas fa-check-circle mr-1"></i>Informații găsite
              </span>
            )}
          </div>          <div className="flex gap-1">
            <input
              type="text" 
              value={aiSearchQuery}
              onChange={(e) => setAiSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault(); // Prevent form submission
                  if (!isAiSearching && aiSearchQuery.trim()) {
                    handleAiSearch();
                  }
                } else if (e.key === 'Escape') {
                  setAiSearchQuery(''); // Clear search when Escape is pressed
                }
              }}
              placeholder="Introduceți numele instituției..." 
              className="flex-1 px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
              disabled={isAiSearching}
              autoComplete="off"
              ref={input => input && !aiSearchResults && setTimeout(() => input.focus(), 100)}
            />            <div className="flex gap-1">
              <button 
                type="button"
                onClick={isAiSearching ? null : handleAiSearch}
                disabled={isAiSearching || !aiSearchQuery.trim()}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1"
                title={isAiSearching ? "Căutare în curs..." : "Căutare cu inteligență artificială"}
              >
                {isAiSearching ? (
                  <>
                    <svg className="animate-spin h-3 w-3 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Se caută...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-magic text-xs mr-1"></i>
                    <span>Caută cu AI</span>
                  </>
                )}
              </button>
              
              {/* One-click AI completion button */}
              <button 
                type="button"
                onClick={handleOneClickAiCompletion}
                disabled={isAiSearching || (!formData.name && !aiSearchQuery.trim())}
                className="px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1 btn-ai-complete"
                title="Completare automată cu AI"
              >
                {isAiSearching ? (
                  <>
                    <svg className="animate-spin h-3 w-3 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Completează...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-bolt text-xs mr-1"></i>
                    <span>Completare automată</span>
                  </>
                )}
              </button>
              
              {/* Clear AI data button */}
              {(aiSearchResults || Object.values(formData).some(val => 
                typeof val === 'string' ? val.trim() !== '' : 
                typeof val === 'object' && val !== null ? Object.values(val).some(v => typeof v === 'string' && v.trim() !== '') : false
              )) && (
                <button 
                  type="button"
                  onClick={handleClearAiData}
                  className="px-3 py-1.5 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-xs flex items-center gap-1 btn-ai-clear"
                  title="Șterge datele completate de AI"
                >
                  <i className="fas fa-eraser text-xs mr-1"></i>
                  <span>Șterge AI</span>
                </button>
              )}
            </div>
          </div>
          
          {errors.aiSearch && (
            <div className="mt-1 text-red-600 text-xs flex items-center gap-1">
              <i className="fas fa-exclamation-circle text-xs"></i>
              <span>{errors.aiSearch}</span>
            </div>
          )}
        </div>
          {/* Tabs Navigation - More compact and consistent with PersonForm */}
        <div className="flex border-b border-gray-200 mb-2 overflow-x-auto scrollbar-hide flex-shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors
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

        {/* Tab Content - Improved with better scrolling */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide pr-1 mb-2">
          {/* Basic Information Tab */}
          {activeTab === 'basic' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-3 h-full">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="w-full">
                  <FormInput
                    label="Nume instituție"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required={true}
                    error={errors.name}
                    placeholder="Numele complet al instituției"
                    compact={true}
                    className="w-full"
                  />
                </div>
                
                <div className="w-full">
                  <FormInput
                    label="Nume scurt / Abreviere"
                    name="shortName"
                    value={formData.shortName}
                    onChange={handleChange}
                    error={errors.shortName}
                    placeholder="Ex: TNB, UNATC, etc."
                    compact={true}
                    className="w-full"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="w-full">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Tip instituție
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
                  >
                    <option value="">Selectează tipul...</option>
                    {institutionTypes.map((type, index) => (
                      <option key={index} value={type}>{type}</option>
                    ))}
                  </select>
                  {errors.type && (
                    <p className="mt-1 text-xs text-red-600">{errors.type}</p>
                  )}
                </div>
                
                <div className="w-full">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="w-full">
                      <FormInput
                        label="Anul înființării"
                        name="foundedYear"
                        type="number"
                        min="1000"
                        max={new Date().getFullYear()}
                        value={formData.foundedYear}
                        onChange={handleChange}
                        error={errors.foundedYear}
                        compact={true}
                        className="w-full"
                      />
                    </div>
                    
                    <div className="w-full">
                      <FormInput
                        label="Anul închiderii"
                        name="closedYear"
                        type="number"
                        min="1000"
                        max={new Date().getFullYear()}
                        value={formData.closedYear}
                        onChange={handleChange}
                        error={errors.closedYear}
                        placeholder="Dacă e cazul"
                        compact={true}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                <div className="w-full">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Logo instituție
                  </label>
                  <div className="flex gap-2 items-start">
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
                      <img
                        src={logoPreview}
                        alt="Logo instituție"
                        className={`w-full h-full object-contain transition-opacity duration-200 ${
                          logoPreview === '/images/institution-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
                        }`}
                      />
                    </div>
                    <div className="flex-1 w-full">
                      <FormInput
                        type="url"
                        name="logoUrl"
                        value={formData.logoUrl}
                        onChange={handleChange}
                        placeholder="URL logo instituție"
                        className="w-full"
                        compact={true}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Active status */}
                <div className="flex items-center mt-5">
                  <input
                    id="isActive"
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isActive" className="ml-2 block text-xs text-gray-700">
                    Instituție activă în baza de date
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Address & Contact Tab */}
          {activeTab === 'address' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-3 h-full">
              <h3 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
                <i className="fas fa-map-marker-alt text-gray-500"></i>
                Adresă
              </h3>
              
              <div className="w-full">
                <FormInput
                  label="Strada și numărul"
                  name="address.street"
                  value={formData.address.street}
                  onChange={handleChange}
                  error={errors['address.street']}
                  placeholder="Strada, numărul, bloc, scară, etc."
                  compact={true}
                  className="w-full"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="w-full">
                  <FormInput
                    label="Localitate"
                    name="address.city"
                    value={formData.address.city}
                    onChange={handleChange}
                    error={errors['address.city']}
                    placeholder="Oraș"
                    compact={true}
                    className="w-full"
                  />
                </div>
                
                <div className="w-full">
                  <FormInput
                    label="Județ"
                    name="address.county"
                    value={formData.address.county}
                    onChange={handleChange}
                    error={errors['address.county']}
                    compact={true}
                    className="w-full"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="w-full">
                  <FormInput
                    label="Țară"
                    name="address.country"
                    value={formData.address.country}
                    onChange={handleChange}
                    error={errors['address.country']}
                    compact={true}
                    className="w-full"
                  />
                </div>
                
                <div className="w-full">
                  <FormInput
                    label="Cod poștal"
                    name="address.postalCode"
                    value={formData.address.postalCode}
                    onChange={handleChange}
                    error={errors['address.postalCode']}
                    compact={true}
                    className="w-full"
                  />
                </div>
              </div>
              
              <hr className="my-3" />
              
              <h3 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
                <i className="fas fa-address-card text-gray-500"></i>
                Informații contact
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="w-full">
                  <FormInput
                    label="E-mail"
                    name="contact.email"
                    type="email"
                    value={formData.contact.email}
                    onChange={handleChange}
                    error={errors['contact.email']}
                    placeholder="contact@institutie.ro"
                    compact={true}
                    className="w-full"
                  />
                </div>
                
                <div className="w-full">
                  <FormInput
                    label="Telefon"
                    name="contact.phone"
                    value={formData.contact.phone}
                    onChange={handleChange}
                    error={errors['contact.phone']}
                    placeholder="Ex: +40 123 456 789"
                    compact={true}
                    className="w-full"
                  />
                </div>
              </div>
              
              <div className="w-full">
                <FormInput
                  label="Website"
                  name="contact.website"
                  type="url"
                  value={formData.contact.website}
                  onChange={handleChange}
                  error={errors['contact.website']}
                  placeholder="https://www.website.ro"
                  compact={true}
                  className="w-full"
                  append={formData.contact.website && (
                    <a 
                      href={formatUrl(formData.contact.website)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                    >
                      <i className="fas fa-external-link-alt"></i>
                    </a>
                  )}
                />
              </div>
            </div>
          )}
          
          {/* Description & Images Tab */}
          {activeTab === 'details' && (
            <div className="space-y-3 bg-gray-50 rounded-lg p-3 h-full">
              <h3 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
                <i className="fas fa-file-alt text-gray-500"></i>
                Descriere
              </h3>
              
              <div className="w-full">
                <FormInput
                  label="Descriere instituție"
                  name="description"
                  type="textarea"
                  value={formData.description}
                  onChange={handleChange}
                  error={errors.description}
                  placeholder="Descriere detaliată a instituției..."
                  textareaRows={6}
                  compact={true}
                  className="w-full"
                />
              </div>
              
              <hr className="my-3" />
              
              <h3 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
                <i className="fas fa-images text-gray-500"></i>
                Imagini instituție
              </h3>
              
              {/* Current images list */}
              {institutionImages.length > 0 ? (
                <div className="mb-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {institutionImages.map((image, index) => (
                    <div key={image.id || index} className="relative border border-gray-200 rounded-lg overflow-hidden bg-white">
                      <div className="aspect-w-16 aspect-h-9">
                        <img 
                          src={image.imageUrl} 
                          alt={image.caption || `Imagine ${index + 1}`} 
                          className="object-cover w-full h-full"
                          onError={(e) => e.target.src = '/images/institution-placeholder.jpg'}
                        />
                      </div>
                      <div className="p-2 flex justify-between items-center">
                        <span className="text-xs text-gray-700 truncate">
                          {image.caption || `Imagine ${index + 1}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(image.id || index)}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <i className="fas fa-trash text-xs"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-xs italic mb-3">Nu există imagini adăugate</p>
              )}
              
              {/* Add new image form */}
              <div className="bg-white p-3 border border-gray-200 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2 w-full">
                    <FormInput
                      label="URL imagine"
                      name="imageUrl"
                      value={newImage.imageUrl}
                      onChange={handleImageChange}
                      placeholder="https://example.com/image.jpg"
                      error={errors.imageUrl}
                      compact={true}
                      className="w-full"
                    />
                  </div>
                  
                  <div className="w-full">
                    <FormInput
                      label="Descriere imagine"
                      name="caption"
                      value={newImage.caption}
                      onChange={handleImageChange}
                      placeholder="Descriere opțională"
                      compact={true}
                      className="w-full"
                    />
                  </div>
                </div>
                
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddImage}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs flex items-center gap-1"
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
            <div className="space-y-3 bg-gray-50 rounded-lg p-3 h-full">
              <h3 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
                <i className="fas fa-link text-gray-500"></i>
                Linkuri externe
              </h3>
              
              {/* Current links list */}
              {externalLinks.length > 0 ? (
                <div className="mb-3 border rounded-lg overflow-hidden bg-white">
                  <div className="max-h-64 overflow-y-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0 z-10">
                        <tr>
                          <th scope="col" className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Titlu</th>
                          <th scope="col" className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">URL</th>
                          <th scope="col" className="px-3 py-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider text-right w-16">Acțiune</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {externalLinks.map((link, index) => (
                          <tr key={link.id || index}>
                            <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900">{link.title || '-'}</td>
                            <td className="px-3 py-1.5 text-xs text-gray-900 truncate max-w-xs">
                              <a 
                                href={formatUrl(link.url)} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 hover:underline"
                              >
                                {link.url}
                              </a>
                            </td>
                            <td className="px-3 py-1.5 whitespace-nowrap text-right text-xs font-medium">
                              <button
                                type="button"
                                onClick={() => handleRemoveLink(link.id || index)}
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
                </div>
              ) : (
                <p className="text-gray-500 text-xs italic mb-3">Nu există linkuri externe adăugate</p>
              )}
              
              {/* Add new link form */}
              <div className="bg-white p-3 border border-gray-200 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="w-full">
                    <FormInput
                      label="Titlu link"
                      name="title"
                      value={newLink.title}
                      onChange={handleLinkChange}
                      placeholder="Ex: Wikipedia, Facebook, etc."
                      compact={true}
                      className="w-full"
                    />
                  </div>
                  
                  <div className="md:col-span-2 w-full">
                    <FormInput
                      label="URL link extern"
                      name="url"
                      value={newLink.url}
                      onChange={handleLinkChange}
                      placeholder="https://example.com/"
                      error={errors.linkUrl}
                      compact={true}
                      className="w-full"
                    />
                  </div>
                </div>
                
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddLink}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs flex items-center gap-1"
                  >
                    <i className="fas fa-plus"></i>
                    <span>Adaugă link</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Submit Button - Fixed at bottom */}
        <div className="flex justify-end border-t border-gray-200 pt-3 mt-auto bg-white flex-shrink-0 px-3 pb-3">
          <button
            type="submit"
            disabled={isLoading}
            className="px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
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

export default InstitutionForm;
