import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardButton, StandardCard } from '../components/common';
import DynamicFieldsDisplay from '../components/common/DynamicFieldsDisplay';
import { useDynamicFields } from '../hooks/useDynamicFields';
import { useDesignSettings } from '../hooks/useDesignSettings';
import SocialShareButtons from '../components/common/SocialShareButtons';
import { cleanText } from '../utils/htmlUtils';
import externalImageService from '../services/externalImageService';
import { useAuth } from '../context/AuthContext';

// Import new integrated components
import PersonVariants from '../components/persons/PersonVariants';
import PerformanceHistory from '../components/performances/PerformanceHistory';

const PersonDetailPage = () => {
  const { id: personId } = useParams();
  const navigate = useNavigate();
  const { canManageContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();
  
  // Debug authentication
  console.log('🔍 PersonDetailPage - canManageContent:', canManageContent());
  console.log('🔧 PersonDetailPage: useSeparatePages value:', useSeparatePages);
  
  console.log('PersonDetailPage rendering - personId:', personId);
  
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  
  // Edit modal state
  const [showEditForm, setShowEditForm] = useState(false);
  
  // Expansion states for showing all items
  const [showAllWorks, setShowAllWorks] = useState(false);
  const [showAllProductions, setShowAllProductions] = useState(false);
  
  // Extrage valorile din persoană folosind useMemo pentru a se recalcula când person se schimbă
  const personData = useMemo(() => {
    if (!person) {
      return {
        firstName: '',
        lastName: '',
        fullName: '',
        imageUrl: '',
        qualification: '',
        birthDate: '',
        birthPlace: '',
        deathDate: '',
        deathPlace: '',
        nationality: '',
        biography: '',
        education: '',
        awards: '',
        achievements: '',
        careerHighlights: '',
        mainActivity: '',
        otherNames: '',
        wikipediaUrl: '',
        imdbUrl: '',
        cinemagiaUrl: '',
        personalWebsite: '',
        socialMediaUrls: '',
        phoneNumber: '',
        email: '',
        address: '',
        agentContact: '',
        unionMembership: '',
        spokenLanguages: '',
        skills: '',
        physicalAttributes: '',
        workingRoles: '',
        collaborations: '',
        influences: '',
        repertoire: '',
        criticalReception: '',
        legacyImpact: '',
        bibliographySources: '',
        digitalLibraryUrl: '',
        notes: '',
        sex: '',
        biographyEn: '',
        bibliography: '',
        countriesOfActivity: []
      };
    }

    const firstName = person.first_name || person.firstName || '';
    const lastName = person.last_name || person.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim() || person.name || '';    return {
      firstName,
      lastName,
      fullName,
      imageUrl: person.image || person.image_url || (gallery && gallery.length > 0 ? gallery[0].url : '') || '',
      qualification: person.main_profession || person.mainProfession || person.qualification || person.qualifier || '',
      birthDate: person.birth_date || person.birthDate || '',
      birthPlace: person.birth_place || person.birthPlace || '',
      deathDate: person.death_date || person.deathDate || '',
      deathPlace: person.death_place || person.deathPlace || '',
      nationality: person.nationality || '',
      biography: person.biography || person.description || '',
      education: person.education || '',
      awards: person.awards || '',
      achievements: person.achievements || '',
      careerHighlights: person.career_highlights || person.careerHighlights || '',
      mainActivity: person.main_activity || person.mainActivity || '',
      otherNames: person.other_names || person.otherNames || '',
      wikipediaUrl: person.wikipedia_url || person.wikipediaUrl || '',
      imdbUrl: person.imdb_url || person.imdbUrl || '',
      cinemagiaUrl: person.cinemagia_url || person.cinemagiaUrl || '',
      personalWebsite: person.personal_website || person.personalWebsite || '',
      socialMediaUrls: person.social_media_urls || person.socialMediaUrls || '',
      phoneNumber: person.phone_number || person.phoneNumber || '',
      email: person.email || '',
      address: person.address || '',
      agentContact: person.agent_contact || person.agentContact || '',
      unionMembership: person.union_membership || person.unionMembership || '',
      spokenLanguages: person.spoken_languages || person.spokenLanguages || '',
      skills: person.skills || '',
      physicalAttributes: person.physical_attributes || person.physicalAttributes || '',
      workingRoles: person.working_roles || person.workingRoles || '',
      collaborations: person.collaborations || '',
      influences: person.influences || '',
      repertoire: person.repertoire || '',
      criticalReception: person.critical_reception || person.criticalReception || '',
      legacyImpact: person.legacy_impact || person.legacyImpact || '',
      bibliographySources: person.bibliography_sources || person.bibliographySources || '',
      digitalLibraryUrl: person.digital_library_url || person.digitalLibraryUrl || '',
      notes: person.notes || '',
      sex: person.sex || '',
      biographyEn: person.biography_en || '',      bibliography: person.bibliography || '',
      countriesOfActivity: person.countries_of_activity || person.countriesOfActivity || []
    };
  }, [person, gallery]);
  // Destructure pentru accesul mai ușor la datele personei
  const {
    fullName, imageUrl, qualification, birthDate, birthPlace,
    deathDate, deathPlace, nationality, biography, education, awards, achievements,
    careerHighlights, mainActivity, otherNames, wikipediaUrl, imdbUrl, cinemagiaUrl,
    personalWebsite, socialMediaUrls, phoneNumber, email, address, agentContact,
    unionMembership, spokenLanguages, skills, physicalAttributes, workingRoles,
    collaborations, influences, repertoire, criticalReception, legacyImpact,
    bibliographySources, digitalLibraryUrl, notes, sex, biographyEn, bibliography,
    countriesOfActivity
  } = personData;// Debug logging pentru a vedea ce date avem
  useEffect(() => {
    if (person) {
      console.log('Person loaded:', person.first_name, person.last_name);
    }
  }, [person]);
  // Funcții pentru formatare - Enhanced URL formatting
  const formatExternalUrl = (url, baseUrl, path = '') => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    
    // Special handling for Wikipedia URLs
    if (baseUrl.includes('wikipedia.org')) {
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
      
      return `${baseUrl}${pageName}`;
    }
    
    // For other URLs (IMDb, Cinemagia, etc.)
    return `${baseUrl}${path}${url}`;
  };

  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/name/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaUrl, 'https://www.cinemagia.ro/actor/', '');  // Dynamic fields hook
  const { fields: dynamicFields } = useDynamicFields('person');
  // Edit handler
  const handleEdit = () => {
    console.log('🔍 handleEdit called - useSeparatePages:', useSeparatePages, 'for person:', personId);
    
    if (useSeparatePages) {
      // Navigate to separate edit page
      navigate(`/persoane/${personId}/edit`);
    } else {
      // Show inline modal form
      setShowEditForm(true);
    }
  };

  const getFormattedBirthDate = () => {
    if (!birthDate) return null;
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(birthDate).toLocaleDateString('ro-RO', options);
  };

  const getFormattedDeathDate = () => {
    if (!deathDate) return null;
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(deathDate).toLocaleDateString('ro-RO', options);
  };

  const getAgeInfo = () => {
    if (!birthDate) return null;
    const birthYear = new Date(birthDate).getFullYear();
    const currentYear = new Date().getFullYear();
    const age = currentYear - birthYear;
    return `Vârstă: ${age} ani`;
  };  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!personId || personId === 'undefined' || personId === 'null') {
          setError(new Error('ID-ul persoanei este invalid sau lipsește'));
          setLoading(false);
          return;
        }
        
        console.log('Fetching person data for ID:', personId);
        
        // Parallel API calls for better performance
        const [
          personResponse,
          galleryResponse,
          worksResponse,
          productionsResponse
        ] = await Promise.allSettled([
          apiClient.get(`/persons/${personId}`),
          apiClient.get(`/images/gallery/person/${personId}`),
          apiClient.get(`/persons/${personId}/works`),
          apiClient.get(`/persons/${personId}/productions`)
        ]);

        // Handle person data
        if (personResponse.status === 'fulfilled') {
          const personObj = personResponse.value?.data?.data || personResponse.value?.data;
          
          if (!personObj) {
            setError(new Error('Persoana nu a fost găsită'));
            return;
          }
          
          console.log('Person data loaded:', personObj);
          setPerson(personObj);
        } else {
          console.error('Error loading person:', personResponse.reason);
          setError(new Error('Persoana nu a fost găsită'));
          return;
        }        // Handle gallery data
        if (galleryResponse.status === 'fulfilled') {
          const galleryData = galleryResponse.value?.data;
          console.log('🖼️ API - Gallery response received:', galleryResponse.value);
          console.log('🖼️ API - Gallery data:', galleryData);
          console.log('🖼️ API - Gallery data type:', typeof galleryData, 'isArray:', Array.isArray(galleryData));
          console.log('🖼️ API - Gallery success?:', galleryData?.success);
          console.log('🖼️ API - Gallery images array:', galleryData?.images);
          
          if (galleryData?.success) {
            const images = galleryData.images || [];
            console.log('✅ API - Setting gallery from galleryData.images, count:', images.length);
            if (images.length > 0) {
              console.log('✅ API - First image:', images[0]);
            }
            setGallery(images);
          } else if (Array.isArray(galleryData)) {
            console.log('✅ API - Setting gallery from array, count:', galleryData.length);
            if (galleryData.length > 0) {
              console.log('✅ API - First image:', galleryData[0]);
            }
            setGallery(galleryData);
          } else {
            console.warn('❌ API - Gallery data format not recognized:', galleryData);
            setGallery([]);
          }
        } else {
          console.error('❌ API - Failed to load gallery:', galleryResponse.reason);
          setGallery([]);
        }// Handle works data
        if (worksResponse.status === 'fulfilled') {
          const worksData = worksResponse.value?.data;
          let works = [];
          if (worksData?.success) {
            works = worksData.works || [];
          } else if (Array.isArray(worksData)) {
            works = worksData;
          }
          
          // Remove duplicates based on work ID
          const uniqueWorks = works.filter((work, index, array) => 
            array.findIndex(w => w.id === work.id) === index
          );
          
          setRelatedWorks(uniqueWorks);
          console.log('✅ PersonDetailPage: Related works loaded, duplicates removed:', works.length, '->', uniqueWorks.length);
        } else {
          console.warn('Could not load works for person:', worksResponse.reason);
          setRelatedWorks([]);
        }        // Handle productions data  
        if (productionsResponse.status === 'fulfilled') {
          const productionsData = productionsResponse.value?.data;
          let productions = [];
          if (productionsData?.success) {
            productions = productionsData.productions || [];
          } else if (Array.isArray(productionsData)) {
            productions = productionsData;
          }
          
          // Remove duplicates based on production ID
          const uniqueProductions = productions.filter((production, index, array) => 
            array.findIndex(p => p.id === production.id) === index
          );
          
          setRelatedProductions(uniqueProductions);
          console.log('✅ PersonDetailPage: Related productions loaded, duplicates removed:', productions.length, '->', uniqueProductions.length);
        } else {
          console.warn('Could not load productions for person:', productionsResponse.reason);
          setRelatedProductions([]);
        }

      } catch (err) {
        console.error('Error loading person:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();  }, [personId]);

  if (loading) {
    return (
      <StandardPageLayout        backgroundColor="bg-gray-50"
        title="Detalii Persoană" 
        icon="fas fa-user"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Detalii', to: null },
        ]}
        showBackButton={true}      >
        <StandardCard>
          <div className="py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mb-4"></div>
            <p className="text-gray-500">Se încarcă detaliile persoanei...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }

  if (error) {
    return (
      <StandardPageLayout        backgroundColor="bg-gray-50"
        title="Eroare" 
        icon="fas fa-exclamation-triangle"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Eroare', to: null },
        ]}
        showBackButton={true}      >
        <StandardCard>
          <div className="py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center mb-4">
              <i className="fas fa-exclamation-triangle text-red-600 text-2xl ml-5"></i>
            </div>
            <p className="text-gray-600 mb-2">A apărut o eroare la încărcarea datelor.</p>
            <p className="text-gray-500 text-sm">Vă rugăm să reîncercați mai târziu.</p>
            <p className="text-gray-400 text-xs mt-2">{error?.message || 'Unknown error'}</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }

  // Check if person exists (not found scenario)
  if (!loading && !error && !person) {
    console.warn('⚠️ PersonDetailPage - Person not found, ID:', personId);    return (
      <StandardPageLayout 
        backgroundColor="bg-gray-50"
        title="Persoană Nu Găsită" 
        icon="fas fa-user-slash"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Nu găsită', to: null },
        ]}
        showBackButton={true}      >
        <StandardCard>
          <div className="py-8">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center mb-4">
              <i className="fas fa-user-slash text-yellow-600 text-2xl ml-5"></i>
            </div>
            <p className="text-gray-600 mb-2">Persoana cu ID-ul {personId} nu a fost găsită.</p>
            <p className="text-gray-500 text-sm">Vă rugăm să verificați dacă ID-ul este corect.</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }  console.log('🔍 PersonDetailPage - Final render state:', {
    loading,
    error: !!error,
    errorMessage: error?.message,
    person: !!person,
    fullName,
    personId,
    renderCount: Date.now()
  });

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: '/persoane' },
    { label: fullName || 'Detalii', to: null },
  ];
  return (
    <StandardPageLayout
      backgroundColor="bg-gray-50"
      title={fullName || 'Persoană'}
      icon="fas fa-user"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
      onBack={() => navigate('/persoane')}
      headerActions={(() => {
        const canManage = canManageContent();
        console.log('🔍 PersonDetailPage - Rendering headerActions, canManageContent:', canManage);
        
        if (canManage) {
          return (
            <StandardButton
              onClick={handleEdit}
              className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
            >
              <i className="fas fa-edit mr-1"></i>
              Editează
            </StandardButton>
          );
        }
        return null;
      })()}
    >
      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">        {/* Header cu imaginea și numele */}
        <StandardCard>
          <div className="relative">            <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{background: 'rgb(44, 82, 130)'}}>
              <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'url("/assets/images/pattern.png")', backgroundRepeat: 'repeat', backgroundSize: '120px'}}></div>
              
              <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">
                <img
                  src={imageUrl}
                  alt={fullName}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                  onError={(e) => { 
                    e.target.src = externalImageService.getFallbackImage('person');
                  }}
                />
              </div>

              <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">{cleanText(fullName)}</h1>
                {qualification && (
                  <p className="text-sm opacity-90 truncate">{cleanText(qualification)}</p>
                )}
                {getAgeInfo() && (
                  <p className="text-xs opacity-75">{getAgeInfo()}</p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-20 sm:mt-24"></div>
        </StandardCard>

        {/* Conținutul principal - Grid cu două coloane */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Coloana stângă - Date de bază */}
          <div className="lg:col-span-1 space-y-6">
            {/* Date biografice */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Date biografice
              </h3>
              
              <div className="space-y-4 text-sm">
                {birthPlace && (
                  <div>
                    <div className="text-gray-500 font-medium">Locul nașterii:</div>
                    <div className="text-gray-900">{cleanText(birthPlace)}</div>
                  </div>
                )}
                
                {getFormattedBirthDate() && (
                  <div>
                    <div className="text-gray-500 font-medium">Data nașterii:</div>
                    <div className="text-gray-900">{getFormattedBirthDate()}</div>
                  </div>
                )}
                
                {deathPlace && (
                  <div>
                    <div className="text-gray-500 font-medium">Locul decesului:</div>
                    <div className="text-gray-900">{cleanText(deathPlace)}</div>
                  </div>
                )}
                
                {getFormattedDeathDate() && (
                  <div>
                    <div className="text-gray-500 font-medium">Data decesului:</div>
                    <div className="text-gray-900">{getFormattedDeathDate()}</div>
                  </div>
                )}
                  {sex && (
                  <div>
                    <div className="text-gray-500 font-medium">Sex:</div>
                    <div className="text-gray-900">{sex === 'M' ? 'Masculin' : sex === 'F' ? 'Feminin' : sex}</div>
                  </div>
                )}
                
                {person.gender && !sex && (
                  <div>
                    <div className="text-gray-500 font-medium">Gen:</div>
                    <div className="text-gray-900">{cleanText(person.gender)}</div>
                  </div>
                )}
                
                {person.birth_name && (
                  <div>
                    <div className="text-gray-500 font-medium">Nume la naștere:</div>
                    <div className="text-gray-900">{cleanText(person.birth_name)}</div>
                  </div>
                )}
                
                {person.stage_name && (
                  <div>
                    <div className="text-gray-500 font-medium">Nume de scenă:</div>
                    <div className="text-gray-900">{cleanText(person.stage_name)}</div>
                  </div>
                )}
                
                {person.full_name && (
                  <div>
                    <div className="text-gray-500 font-medium">Nume complet:</div>
                    <div className="text-gray-900">{cleanText(person.full_name)}</div>
                  </div>
                )}
                
                {person.birth_year && !birthDate && (
                  <div>
                    <div className="text-gray-500 font-medium">An naștere:</div>
                    <div className="text-gray-900">{person.birth_year}</div>
                  </div>
                )}
                
                {person.death_year && !deathDate && (
                  <div>
                    <div className="text-gray-500 font-medium">An deces:</div>
                    <div className="text-gray-900">{person.death_year}</div>
                  </div>
                )}
                
                {person.profession && (
                  <div>
                    <div className="text-gray-500 font-medium">Profesie:</div>
                    <div className="text-gray-900">{cleanText(person.profession)}</div>
                  </div>
                )}
                
                {person.specialization && (
                  <div>
                    <div className="text-gray-500 font-medium">Specializare:</div>
                    <div className="text-gray-900">{cleanText(person.specialization)}</div>
                  </div>
                )}
                
                {nationality && (
                  <div>
                    <div className="text-gray-500 font-medium">Naționalitate:</div>
                    <div className="text-gray-900">{nationality}</div>
                  </div>
                )}
              </div>
            </StandardCard>

            {/* Țări de activitate */}
            {countriesOfActivity && countriesOfActivity.length > 0 && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-globe-europe text-indigo-500 mr-2"></i>
                  Țări de activitate
                </h3>
                
                <div className="flex flex-wrap gap-2">
                  {countriesOfActivity.map((country, index) => (
                    <span 
                      key={index}
                      className="px-3 py-1 bg-indigo-50 text-indigo-700 text-sm rounded-full"
                    >
                      {country}
                    </span>
                  ))}
                </div>
              </StandardCard>
            )}            {/* Referințe externe */}
            {(formattedWikipediaUrl || formattedImdbUrl || formattedCinemagiaUrl || digitalLibraryUrl || 
              person.facebook || person.instagram || person.twitter || person.website) && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Referințe externe
                </h3>
                
                <div className="space-y-3">
                  {formattedWikipediaUrl && (
                    <a 
                      href={formattedWikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-gray-700 mr-3">📖</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Wikipedia</span>
                      </div>
                      <span className="text-gray-400">↗</span>
                    </a>
                  )}
                  
                  {formattedImdbUrl && (
                    <a 
                      href={formattedImdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-yellow-500 mr-3">🎬</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">IMDb</span>
                      </div>
                      <span className="text-gray-400">↗</span>
                    </a>
                  )}
                  
                  {formattedCinemagiaUrl && (
                    <a 
                      href={formattedCinemagiaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-red-500 mr-3">🎭</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Cinemagia</span>
                      </div>
                      <span className="text-gray-400">↗</span>
                    </a>
                  )}

                  {digitalLibraryUrl && (
                    <a 
                      href={digitalLibraryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-blue-500 mr-3">📚</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Bibliotecă Digitală</span>
                      </div>                      <span className="text-gray-400">↗</span>
                    </a>
                  )}
                  
                  {person.facebook && (
                    <a 
                      href={person.facebook.startsWith('http') ? person.facebook : `https://facebook.com/${person.facebook}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-blue-600 mr-3">📘</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Facebook</span>
                      </div>
                      <span className="text-gray-400">↗</span>
                    </a>
                  )}
                  
                  {person.instagram && (
                    <a 
                      href={person.instagram.startsWith('http') ? person.instagram : `https://instagram.com/${person.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-pink-500 mr-3">📷</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Instagram</span>
                      </div>
                      <span className="text-gray-400">↗</span>
                    </a>
                  )}
                  
                  {person.twitter && (
                    <a 
                      href={person.twitter.startsWith('http') ? person.twitter : `https://twitter.com/${person.twitter}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-blue-400 mr-3">🐦</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Twitter</span>
                      </div>
                      <span className="text-gray-400">↗</span>
                    </a>
                  )}
                  
                  {person.website && (
                    <a 
                      href={person.website.startsWith('http') ? person.website : `https://${person.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3 rounded-md hover:bg-indigo-50 transition-colors border border-gray-200"
                    >
                      <span className="text-2xl w-8 text-gray-600 mr-3">🌐</span>
                      <div className="flex-1">
                        <span className="text-indigo-600 font-medium">Website</span>
                      </div>
                      <span className="text-gray-400">↗</span>
                    </a>
                  )}
                </div>
              </StandardCard>
            )}
          </div>

          {/* Coloana dreaptă - Informații detaliate */}
          <div className="lg:col-span-2 space-y-6">
            {/* Educație */}
            {education && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                  Formare și studii
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(education)}
                </div>
              </StandardCard>
            )}

            {/* Premii și distincții */}
            {awards && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(awards)}
                </div>
              </StandardCard>
            )}

            {/* Realizări */}
            {achievements && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(achievements)}
                </div>
              </StandardCard>
            )}

            {/* Momente importante din carieră */}
            {careerHighlights && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Momente importante din carieră
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(careerHighlights)}
                </div>
              </StandardCard>
            )}

            {/* Activitate principală */}
            {mainActivity && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                  Activitate principală
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(mainActivity)}
                </div>
              </StandardCard>
            )}            {/* Alte nume */}
            {otherNames && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-id-card text-indigo-500 mr-2"></i>
                  Alte nume
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(otherNames)}
                </div>
              </StandardCard>
            )}

            {/* Activitate principală */}
            {mainActivity && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                  Activitate principală
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(mainActivity)}
                </div>
              </StandardCard>
            )}            {/* Biografie scurtă */}
            {person.short_biography && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Biografie scurtă
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(person.short_biography)}
                </div>
              </div>
            )}

            {/* Biografie - cu traduceri */}
            {(biography || person.biography_ro) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Biografie
                </h3>
                
                {/* Română */}
                {(person.biography_ro || biography) && (
                  <div className="mb-4">
                    {person.biography_ro && biographyEn && (
                      <h4 className="text-sm font-semibold text-gray-600 mb-2">
                        <i className="fas fa-flag mr-1"></i> Română
                      </h4>
                    )}
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(person.biography_ro || biography)}
                    </div>
                  </div>
                )}
                
                {/* Engleză */}
                {biographyEn && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-600 mb-2">
                      <i className="fas fa-flag mr-1"></i> English
                    </h4>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(biographyEn)}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bibliografie */}
            {bibliography && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-list text-indigo-500 mr-2"></i>
                  Bibliografie
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(bibliography)}
                </div>
              </div>
            )}

            {/* Informații profesionale suplimentare */}
            {(skills || spokenLanguages || physicalAttributes || workingRoles) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-user-cog text-indigo-500 mr-2"></i>
                  Informații profesionale
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {skills && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Abilități:</div>
                      <div className="text-gray-700">{cleanText(skills)}</div>
                    </div>
                  )}
                  {spokenLanguages && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Limbi vorbite:</div>
                      <div className="text-gray-700">{cleanText(spokenLanguages)}</div>
                    </div>
                  )}
                  {physicalAttributes && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Atribute fizice:</div>
                      <div className="text-gray-700">{cleanText(physicalAttributes)}</div>
                    </div>
                  )}                  {workingRoles && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Roluri profesionale:</div>
                      <div className="text-gray-700">{cleanText(workingRoles)}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Repertoriu și influențe */}
            {(repertoire || influences || collaborations) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-music text-indigo-500 mr-2"></i>
                  Repertoriu și influențe
                </h3>
                {repertoire && (
                  <div className="mb-4">
                    <div className="text-gray-500 font-medium mb-2">Repertoriu:</div>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(repertoire)}
                    </div>
                  </div>
                )}
                {influences && (
                  <div className="mb-4">
                    <div className="text-gray-500 font-medium mb-2">Influențe:</div>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(influences)}
                    </div>
                  </div>
                )}
                {collaborations && (
                  <div>
                    <div className="text-gray-500 font-medium mb-2">Colaborări:</div>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(collaborations)}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Recepție critică și moștenire */}
            {(criticalReception || legacyImpact) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-comments text-indigo-500 mr-2"></i>
                  Recepție și impact
                </h3>
                {criticalReception && (
                  <div className="mb-4">
                    <div className="text-gray-500 font-medium mb-2">Recepție critică:</div>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(criticalReception)}
                    </div>
                  </div>
                )}
                {legacyImpact && (
                  <div>
                    <div className="text-gray-500 font-medium mb-2">Moștenire și impact:</div>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(legacyImpact)}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Informații de contact și administrative */}
            {(personalWebsite || email || phoneNumber || address || agentContact || unionMembership) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-address-card text-indigo-500 mr-2"></i>
                  Informații de contact
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {personalWebsite && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Site personal:</div>
                      <a href={personalWebsite.startsWith('http') ? personalWebsite : `https://${personalWebsite}`} 
                         target="_blank" rel="noopener noreferrer"
                         className="text-indigo-600 hover:text-indigo-800 break-all">
                        {personalWebsite}
                      </a>
                    </div>
                  )}
                  {email && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Email:</div>
                      <a href={`mailto:${email}`} className="text-indigo-600 hover:text-indigo-800">
                        {email}
                      </a>
                    </div>
                  )}
                  {phoneNumber && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Telefon:</div>
                      <div className="text-gray-700">{phoneNumber}</div>
                    </div>
                  )}
                  {address && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Adresă:</div>
                      <div className="text-gray-700">{cleanText(address)}</div>
                    </div>
                  )}
                  {agentContact && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Contact agent:</div>
                      <div className="text-gray-700">{cleanText(agentContact)}</div>
                    </div>
                  )}
                  {unionMembership && (
                    <div>
                      <div className="text-gray-500 font-medium mb-2">Membru al:</div>
                      <div className="text-gray-700">{cleanText(unionMembership)}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Social Media */}
            {socialMediaUrls && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Social Media
                </h3>
                <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {cleanText(socialMediaUrls)}
                </div>
              </div>
            )}

            {/* Surse și bibliografie științifică */}
            {(bibliographySources || notes) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Surse și notițe
                </h3>
                {bibliographySources && (
                  <div className="mb-4">
                    <div className="text-gray-500 font-medium mb-2">Surse bibliografice:</div>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(bibliographySources)}
                    </div>
                  </div>
                )}
                {notes && (
                  <div>
                    <div className="text-gray-500 font-medium mb-2">Notițe:</div>
                    <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {cleanText(notes)}
                    </div>
                  </div>
                )}
              </div>
            )}            {/* Dynamic Fields Display */}
            {dynamicFields && dynamicFields.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <DynamicFieldsDisplay
                  fields={dynamicFields}
                  data={person}
                  title="Informații suplimentare"
                />
              </div>
            )}

            {/* Lucrări asociate */}
            {relatedWorks && relatedWorks.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Lucrări ({relatedWorks.length})
                </h3>                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(showAllWorks ? relatedWorks : relatedWorks.slice(0, 5)).map((work, index) => (
                    <div
                      key={work.id}
                      className="flex items-center p-4 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer border border-gray-200"
                      onClick={() => navigate(`/lucrari/${work.id}`)}
                    >
                      <i className="fas fa-book text-indigo-500 w-5 mr-3"></i>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {cleanText(work.name_original || work.name_ro || work.title || work.name)}
                        </p>
                        {work.author && (
                          <p className="text-sm text-gray-500">de {work.author}</p>
                        )}                        {work.year && (
                          <p className="text-sm text-indigo-600">{work.year}</p>
                        )}
                      </div>
                      <i className="fas fa-external-link-alt text-sm text-gray-400"></i>
                    </div>
                  ))}                </div>
                {relatedWorks.length > 5 && (
                  <div className="pt-4">
                    {!showAllWorks ? (
                      <button
                        onClick={() => setShowAllWorks(true)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Vezi toate cele {relatedWorks.length} lucrări
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowAllWorks(false)}
                        className="text-sm text-gray-500 hover:text-gray-700"
                      >
                        Afișează mai puțin
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Spectacole asociate */}
            {relatedProductions && relatedProductions.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Spectacole ({relatedProductions.length})
                </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(showAllProductions ? relatedProductions : relatedProductions.slice(0, 5)).map((production, index) => (
                    <div
                      key={production.id}
                      className="flex items-center p-4 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer border border-gray-200"
                      onClick={() => navigate(`/spectacole/${production.id}`)}
                    >
                      <i className="fas fa-theater-masks text-indigo-500 w-5 mr-3"></i>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {production.title}
                        </p>
                        {production.institution_name && (
                          <p className="text-sm text-gray-500">{production.institution_name}</p>
                        )}                        {production.premiere_year && (
                          <p className="text-sm text-gray-500">Premieră: {production.premiere_year}</p>
                        )}
                      </div>
                      <i className="fas fa-external-link-alt text-sm text-gray-400"></i>
                    </div>
                  ))}                </div>
                {relatedProductions.length > 5 && (
                  <div className="pt-4">
                    {!showAllProductions ? (
                      <button
                        onClick={() => setShowAllProductions(true)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Vezi toate cele {relatedProductions.length} spectacole
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowAllProductions(false)}
                        className="text-sm text-gray-500 hover:text-gray-700"
                      >
                        Afișează mai puțin
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}            {/* Galeria de imagini */}
            {gallery && gallery.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                  <i className="fas fa-images text-indigo-500 mr-2"></i>
                  Galeria imaginilor ({gallery.length})
                </h3>
                
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {gallery.map((image, index) => {
                    // Debug logging for first image
                    if (index === 0) {
                      console.log('🖼️ GALLERY - First image object:', image);
                      console.log('🖼️ GALLERY - Image URL:', image.url);
                      console.log('🖼️ GALLERY - Image ID:', image.id);
                    }
                    
                    return (
                      <div
                        key={image.id}
                        className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                        onClick={() => setSelectedImage(image)}
                      >
                        <img
                          src={image.url}
                          alt={image.title || `Gallery image ${index + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          onError={(e) => {
                            console.error('❌ GALLERY - Image failed to load:', image.url, 'Index:', index);
                            e.target.src = externalImageService.getFallbackImage('person');
                          }}
                          onLoad={() => {
                            if (index < 3) {
                              console.log(`✅ GALLERY - Image ${index} loaded successfully:`, image.url);
                            }
                          }}
                        />
                        {image.title && (
                          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <p className="truncate">{image.title}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}            {/* Person Variants - Name variations for enhanced search */}
            <PersonVariants 
              personId={person.id} 
              showTitle={true}
              compact={false}
            />

            {/* Performance History - Detailed performance records */}
            <PerformanceHistory 
              entityType="person" 
              entityId={person.id} 
              showTitle={true}
              maxResults={25}
              compact={false}
            />

            {/* Social Share Buttons */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-start">
                <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                Distribuie
              </h3>
              <SocialShareButtons 
                type="person"
                id={person.id}
                title={fullName}
                description={qualification || biography || ''}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Image Gallery Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="relative max-w-5xl max-h-full">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center hover:bg-opacity-75 transition-colors z-10"
            >
              <i className="fas fa-times"></i>
            </button>
            
            <img
              src={selectedImage.url}
              alt={selectedImage.title || 'Gallery image'}
              className="max-w-full max-h-full object-contain rounded-lg"
            />
            
            {(selectedImage.title || selectedImage.description) && (
              <div className="absolute bottom-4 left-4 right-4 bg-black bg-opacity-75 text-white p-4 rounded-lg">
                {selectedImage.title && (
                  <h4 className="font-medium text-lg mb-1">{selectedImage.title}</h4>
                )}
                {selectedImage.description && (
                  <p className="text-sm opacity-90">{selectedImage.description}</p>
                )}
              </div>
            )}          </div>
        </div>
      )}

      {/* Edit Form Modal - 80% Width to match admin layout */}
      {showEditForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Header similar to AdminLayout */}
              <div className="bg-white border-b border-gray-200 px-4 lg:px-6 xl:px-8 py-4 rounded-t-lg flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                      Editează persoana
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      Modifică informațiile despre {cleanText(`${person?.first_name || ''} ${person?.last_name || ''}`.trim())}
                    </p>
                  </div>
                  <StandardButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEditForm(false)}
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
                    aria-label="Închide formularul"
                  >
                    <i className="fas fa-times" aria-hidden="true"></i>
                    <span className="sr-only">Închide</span>
                  </StandardButton>
                </div>
              </div>
              
              {/* Content area */}
              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center">
                    <i className="fas fa-info-circle text-yellow-600 mr-2"></i>
                    <p className="text-yellow-800 text-sm">
                      Pentru editarea persoanelor, te rugăm să folosești pagina de administrare.
                    </p>
                  </div>
                  <div className="mt-3">
                    <StandardButton
                      onClick={() => {
                        setShowEditForm(false);
                        navigate(`/persoane/${personId}/edit`);
                      }}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white"
                    >
                      <i className="fas fa-external-link-alt mr-2"></i>
                      Deschide pagina de editare
                    </StandardButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </StandardPageLayout>
  );
};

export default PersonDetailPage;