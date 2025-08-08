import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';
import SocialShareButtons from '../components/common/SocialShareButtons';
import SafeImage from '../components/common/SafeImage';
import externalImageService from '../services/externalImageService';

const PersonDetailPage = () => {
  const { id } = useParams();
  const [person, setPerson] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);  // Load person details and gallery
  useEffect(() => {
    const fetchPersonData = async () => {
      // Check if ID is valid
      if (!id || id === 'null' || id === 'undefined') {
        console.error('❌ PersonDetailPage: Invalid person ID:', id);
        setError('ID persoană invalid');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);        // Fetch person details
        const personResponse = await apiClient.get(`/persons/${id}`);
        if (personResponse.data.success) {
          setPerson(personResponse.data.data);
        }
        
        // Fetch gallery images
        try {
          const galleryResponse = await axios.get(`/api/images/gallery/person/${id}`);
          if (galleryResponse.data.success) {
            setGallery(galleryResponse.data.images || []);
          }
        } catch (galleryError) {
          console.warn('Could not load gallery:', galleryError);
          // Gallery loading failure should not break the page
        }        // Fetch related works using same endpoint as ProfileModal
        try {
          console.log('🔍 Fetching related works for person ID:', id);
          const worksResponse = await apiClient.get(`/persons/${id}/works`);
          console.log('📚 Related works response:', worksResponse.data);
          if (worksResponse.data.success) {
            setRelatedWorks(worksResponse.data.works || []);
            console.log('✅ Set related works:', worksResponse.data.works?.length || 0, 'items');
          }
        } catch (worksError) {
          console.warn('❌ Could not load related works:', worksError);
        }

        // Fetch related productions using same endpoint as ProfileModal
        try {
          console.log('🔍 Fetching related productions for person ID:', id);
          const productionsResponse = await apiClient.get(`/persons/${id}/productions`);
          console.log('🎭 Related productions response:', productionsResponse.data);
          if (productionsResponse.data.success) {
            setRelatedProductions(productionsResponse.data.productions || []);
            console.log('✅ Set related productions:', productionsResponse.data.productions?.length || 0, 'items');
          }
        } catch (productionsError) {
          console.warn('❌ Could not load related productions:', productionsError);
        }
        
      } catch (err) {
        console.error('Error fetching person data:', err);
        setError('Nu s-au putut încărca detaliile persoanei.');
      } finally {
        setLoading(false);
      }    };
    
    if (id && id !== 'null' && id !== 'undefined') {
      fetchPersonData();
    } else {
      setLoading(false);
      setError('ID persoană invalid');
    }
  }, [id]);
  
  // Format external URLs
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
  
  // Format dates
  const getFormattedDate = (dateString) => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return dateString;
    }
  };
  
  // Get age information
  const getAgeInfo = () => {
    if (!person?.birth_date && !person?.birthDate) return null;
    
    const birthDate = person.birth_date || person.birthDate;
    let birthYear = null;
    try {
      birthYear = new Date(birthDate).getFullYear();
    } catch (e) {
      if (typeof birthDate === 'string') {
        // Extract year from string if possible
        const match = birthDate.match(/\b\d{4}\b/);
        if (match) birthYear = parseInt(match[0]);
      }
    }
    
    if (!birthYear) return null;
    
    // If we have death date
    const deathDate = person.death_date || person.deathDate;
    if (deathDate) {
      let deathYear = null;
      try {
        deathYear = new Date(deathDate).getFullYear();
      } catch (e) {
        if (typeof deathDate === 'string') {
          // Extract year from string if possible
          const match = deathDate.match(/\b\d{4}\b/);
          if (match) deathYear = parseInt(match[0]);
        }
      }
      
      if (deathYear) {
        return `${birthYear} - ${deathYear} (${deathYear - birthYear} ani)`;
      }
    }
    
    // If only birth date
    const currentYear = new Date().getFullYear();
    return `${birthYear} - prezent (${currentYear - birthYear} ani)`;
  };
  
  if (loading) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Persoană" 
        subtitle="Încărcăm informațiile persoanei..."
        icon="fas fa-user"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Detalii', to: null },
        ]}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-gray-500">Se încarcă detaliile persoanei...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
  
  if (error || !person) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare" 
        subtitle="Nu s-au putut încărca informațiile"
        icon="fas fa-exclamation-triangle"        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Eroare', to: null },
        ]}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
            </div>
            <p className="text-gray-600 mb-2">{error || 'Persoana nu a fost găsită.'}</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
    // Extract person data with fallbacks
  const firstName = person.first_name || person.firstName || '';
  const lastName = person.last_name || person.lastName || '';
  const imageUrl = person.image || person.imageUrl || person.image_url || '';
  const qualification = person.main_profession || person.mainProfession || person.qualification || person.qualifier || '';
  const birthDate = person.birth_date || person.birthDate || '';
  const birthPlace = person.birth_place || person.birthPlace || '';
  const deathDate = person.death_date || person.deathDate || '';
  const deathPlace = person.death_place || person.deathPlace || '';
  const biography = person.description || person.biography || '';
  const biographyEn = person.biography_en || '';
  const wikipediaUrl = person.wikipedia_url || person.wikipediaUrl || '';
  const imdbUrl = person.imdb_url || person.imdbUrl || '';
  const cinemagiaProfil = person.cinemagia_profil || person.cinemagiaProfil || person.cinemagia_url || '';
  const countriesOfActivity = person.countries_of_activity || person.countriesOfActivity || [];
  const education = person.education || '';
  const otherNames = person.otherNames || person.other_names || '';
  const awards = person.awards || '';
  const achievements = person.achievements || '';
  const careerHighlights = person.career_highlights || '';
  const mainActivity = person.mainActivity || person.main_activity || '';
  const countryName = person.country_name || person.country || '';
  const nationality = person.nationality || '';
  const sex = person.sex || '';
  const birthYear = person.birth_year || '';
  const deathYear = person.death_year || '';
  const bibliography = person.bibliography || '';
  const digitalLibraryUrl = person.digital_library_url || '';
  const dates = person.dates || '';
  const code = person.code || '';
  const isActor = person.actor || false;
  
  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/name/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaProfil, 'https://www.cinemagia.ro/actor/', '');
    const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: '/persoane' },
    { label: `${firstName} ${lastName}`, to: null },
  ];
  
  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={`${firstName} ${lastName}`}
      subtitle={qualification || "Profil complet"}
      icon="fas fa-user"
      breadcrumbs={breadcrumbs}
      showBackButton={true}    >
      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">
        {/* Profile Header Card */}
        <StandardCard>
          <div className="relative">
            {/* Header Background */}            <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{ 
              background: 'rgb(44, 82, 130)'
            }}>
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
                {/* Profile Image */}
              <div className="absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full overflow-hidden border-4 border-white shadow-lg">
                <SafeImage
                  src={imageUrl}
                  alt={`${firstName} ${lastName}`}
                  className="w-full h-full object-cover"
                  fallbackSrc={externalImageService.getFallbackImage('person')}
                  fallbackIcon={externalImageService.getFallbackIcon('person')}
                  onError={(e) => {
                    externalImageService.handleImageError(imageUrl, 'person', 'PersonDetailPage profile image');
                  }}
                />
              </div>{/* Name and Qualification */}
              <div className="absolute bottom-2 sm:bottom-3 left-20 sm:left-32 right-3 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">{firstName} {lastName}</h1>
                {qualification && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">{qualification}</p>
                )}
              </div>
            </div>
            
            {/* Space for profile image */}
            <div className="h-8 sm:h-12"></div>
          </div>
        </StandardCard>        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Personal Information */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            {/* Biographical Data */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Date biografice
              </h3>
                <div className="space-y-3 text-sm">
                {birthPlace && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Locul nașterii:</div>
                    <div className="text-gray-900 font-medium flex-1">{birthPlace}</div>
                  </div>
                )}
                
                {getFormattedDate(birthDate) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Data nașterii:</div>
                    <div className="text-gray-900 font-medium flex-1">{getFormattedDate(birthDate)}</div>
                  </div>
                )}
                
                {birthYear && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Anul nașterii:</div>
                    <div className="text-gray-900 font-medium flex-1">{birthYear}</div>
                  </div>
                )}
                
                {deathPlace && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Locul decesului:</div>
                    <div className="text-gray-900 font-medium flex-1">{deathPlace}</div>
                  </div>
                )}
                  {getFormattedDate(deathDate) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Data decesului:</div>
                    <div className="text-gray-900 font-medium flex-1">{getFormattedDate(deathDate)}</div>
                  </div>
                )}
                
                {deathYear && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Anul decesului:</div>
                    <div className="text-gray-900 font-medium flex-1">{deathYear}</div>
                  </div>
                )}
                
                {sex && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Sex:</div>
                    <div className="text-gray-900 font-medium flex-1">{sex === 'M' ? 'Masculin' : sex === 'F' ? 'Feminin' : sex}</div>
                  </div>
                )}
                
                {nationality && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Naționalitate:</div>
                    <div className="text-gray-900 font-medium flex-1">{nationality}</div>
                  </div>
                )}
                
                {countryName && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Țara:</div>
                    <div className="text-gray-900 font-medium flex-1">{countryName}</div>
                  </div>
                )}
                  {getAgeInfo() && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Vârstă/perioadă:</div>
                    <div className="text-gray-900 font-medium flex-1">{getAgeInfo()}</div>
                  </div>
                )}

                {isActor && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Actor:</div>
                    <div className="text-gray-900 font-medium flex-1">Da</div>
                  </div>
                )}

                {code && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Cod:</div>
                    <div className="text-gray-900 font-medium flex-1">{code}</div>
                  </div>
                )}

                {dates && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Date:</div>
                    <div className="text-gray-900 font-medium flex-1">{dates}</div>
                  </div>
                )}
              </div>
            </StandardCard>
            
            {/* Countries of Activity */}
            {countriesOfActivity && countriesOfActivity.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-globe-europe text-indigo-500 mr-2"></i>
                  Țări de activitate
                </h3>
                
                <div className="flex flex-wrap gap-2">
                  {countriesOfActivity.map((country, index) => (
                    <span 
                      key={index}
                      className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full"
                    >
                      {country}
                    </span>
                  ))}
                </div>
              </StandardCard>
            )}
              {/* External References */}
            {(formattedWikipediaUrl || formattedImdbUrl || formattedCinemagiaUrl || digitalLibraryUrl) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Referințe externe
                </h3>
                
                <div className="space-y-2">
                  {formattedWikipediaUrl && (
                    <a 
                      href={formattedWikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-wikipedia-w text-lg w-6 text-gray-700"></i>
                      <span className="text-sm text-indigo-600 ml-2">Wikipedia</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {formattedImdbUrl && (
                    <a 
                      href={formattedImdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-imdb text-lg w-6 text-yellow-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">IMDb</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {formattedCinemagiaUrl && (
                    <a 
                      href={formattedCinemagiaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-film text-lg w-6 text-red-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Cinemagia</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {digitalLibraryUrl && (
                    <a 
                      href={digitalLibraryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-book text-lg w-6 text-blue-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Bibliotecă Digitală</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Image Gallery */}
            {gallery && gallery.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-images text-indigo-500 mr-2"></i>
                  Galeria imaginilor ({gallery.length})
                </h3>
                
                <div className="grid grid-cols-3 gap-2">
                  {gallery.slice(0, 9).map((image, index) => (
                    <div
                      key={image.id}
                      className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                      onClick={() => setSelectedImage(image)}
                    >                      <SafeImage
                        src={image.url}
                        alt={image.title || 'Gallery image'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        fallbackIcon="fas fa-image"
                        onError={(e) => {
                          externalImageService.handleImageError(image.url, 'person', `PersonDetailPage gallery image ${index + 1}`);
                        }}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                        <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                      </div>
                    </div>
                  ))}
                  
                  {gallery.length > 9 && (
                    <div className="aspect-square rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 text-xs">
                      +{gallery.length - 9} mai multe
                    </div>
                  )}
                </div>
              </StandardCard>
            )}
          </div>
            {/* Right Column - Detailed Information */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">
            {/* Education */}
            {education && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                  Formare și studii
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {education}
                </div>
              </StandardCard>
            )}
            
            {/* Career Highlights */}
            {careerHighlights && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Momente importante din carieră
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {careerHighlights}
                </div>
              </StandardCard>
            )}
            
            {/* Awards */}
            {awards && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {awards}
                </div>
              </StandardCard>
            )}
            
            {/* Achievements */}
            {achievements && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {achievements}
                </div>
              </StandardCard>
            )}
            
            {/* Main Activity */}
            {mainActivity && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                  Activitate principală
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {mainActivity}
                </div>
              </StandardCard>
            )}
            
            {/* Other Names */}
            {otherNames && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-id-card text-indigo-500 mr-2"></i>
                  Alte nume
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {otherNames}
                </div>
              </StandardCard>
            )}
              {/* Biography */}
            {biography && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Biografie
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {biography}
                </div>
              </StandardCard>
            )}

            {/* English Biography */}
            {biographyEn && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Biography (English)
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {biographyEn}
                </div>
              </StandardCard>
            )}            {/* Bibliography */}
            {bibliography && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-list text-indigo-500 mr-2"></i>
                  Bibliografie
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {bibliography}
                </div>
              </StandardCard>            )}            {/* Related Works */}
            {relatedWorks && relatedWorks.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-book text-indigo-500 mr-2"></i>
                  Opere asociate ({relatedWorks.length})
                </h3>
                {console.log('🎨 PersonDetailPage: Rendering related works section with', relatedWorks.length, 'works')}
                <div className="grid gap-3">                  {relatedWorks.slice(0, 5).map((work) => (
                    <Link
                      key={work.id}
                      to={`/lucrari/${work.id}`}
                      className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all"
                    >                      <div className="flex-1">                        <h4 className="font-medium text-gray-900 text-sm">
                          {work.name_ro || work.title || work.name}
                        </h4>
                        {work.author && (
                          <p className="text-xs text-gray-500 mt-1">
                            de {work.author}
                          </p>
                        )}
                        {work.description && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {work.description}
                          </p>
                        )}
                        {work.year && (
                          <p className="text-xs text-indigo-600 mt-1">
                            {work.year}
                          </p>
                        )}
                      </div>
                      <i className="fas fa-arrow-right text-gray-400"></i>
                    </Link>
                  ))}
                  {relatedWorks.length > 5 && (
                    <div className="text-center mt-2">
                      <span className="text-xs text-gray-500">
                        și încă {relatedWorks.length - 5} opere...
                      </span>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            {/* Related Productions */}
            {relatedProductions && relatedProductions.length > 0 && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Spectacole asociate ({relatedProductions.length})
                </h3>
                {console.log('🎭 PersonDetailPage: Rendering related productions section with', relatedProductions.length, 'productions')}
                <div className="grid gap-3">
                  {relatedProductions.slice(0, 5).map((production) => (
                    <Link
                      key={production.id}
                      to={`/spectacole/${production.id}`}
                      className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 text-sm">
                          {production.title || production.name}
                        </h4>
                        {production.description && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {production.description}
                          </p>
                        )}
                        {(production.year || production.premiere_date) && (
                          <p className="text-xs text-indigo-600 mt-1">
                            {production.year || new Date(production.premiere_date).getFullYear()}
                          </p>
                        )}
                      </div>
                      <i className="fas fa-arrow-right text-gray-400"></i>
                    </Link>
                  ))}
                  {relatedProductions.length > 5 && (
                    <div className="text-center mt-2">
                      <span className="text-xs text-gray-500">
                        și încă {relatedProductions.length - 5} spectacole...
                      </span>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}            {/* Actions */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-tools text-indigo-500 mr-2"></i>
                Acțiuni
              </h3>
              <div className="space-y-2">
                <Link
                  to="/persoane"
                  className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <i className="fas fa-arrow-left mr-2"></i>
                  Înapoi la persoane
                </Link>
              </div>
              
              {/* Social Share Buttons */}
              <SocialShareButtons 
                type="person"
                id={person.id}
                title={`${firstName} ${lastName}`}
                description={qualification || biography || ''}
              />
            </StandardCard>
          </div>
        </div>
      </div>

      {/* Image Gallery Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="relative max-w-4xl max-h-full">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center hover:bg-opacity-75 transition-colors"
            >
              <i className="fas fa-times"></i>
            </button>
              <SafeImage
              src={selectedImage.url}
              alt={selectedImage.title || 'Gallery image'}
              className="max-w-full max-h-full object-contain rounded-lg"
              fallbackIcon="fas fa-image"
              showErrorMessage={true}
              errorMessage="Imaginea nu poate fi încărcată"
              onError={(e) => {
                externalImageService.handleImageError(selectedImage.url, 'person', 'PersonDetailPage gallery modal');
              }}
            />
            
            {selectedImage.title && (
              <div className="absolute bottom-4 left-4 right-4 bg-black bg-opacity-75 text-white p-3 rounded-lg">
                <h4 className="font-medium">{selectedImage.title}</h4>
                {selectedImage.description && (
                  <p className="text-sm opacity-75 mt-1">{selectedImage.description}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </StandardPageLayout>
  );
};

export default PersonDetailPage;