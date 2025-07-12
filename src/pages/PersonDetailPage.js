import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';
import PersonPerformanceManager from '../components/persons/PersonPerformanceManager';

const PersonDetailPage = () => {
  const { id } = useParams();
  const [person, setPerson] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Load person details and gallery
  useEffect(() => {
    const fetchPersonData = async () => {
      try {
        setLoading(true);
        
        // Fetch person details
        const personResponse = await axios.get(`/api/persons/${id}`);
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
        }
        
      } catch (err) {
        console.error('Error fetching person data:', err);
        setError('Nu s-au putut încărca detaliile persoanei.');
      } finally {
        setLoading(false);
      }
    };
    
    if (id) {
      fetchPersonData();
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
        icon="fas fa-user"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Detalii' },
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
        icon="fas fa-exclamation-triangle"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Persoane', to: '/persoane' },
          { label: 'Eroare' },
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
  const wikipediaUrl = person.wikipedia_url || person.wikipediaUrl || '';
  const imdbUrl = person.imdb_url || person.imdbUrl || '';
  const cinemagiaProfil = person.cinemagia_profil || person.cinemagiaProfil || '';
  const countriesOfActivity = person.countries_of_activity || person.countriesOfActivity || [];
  const education = person.education || '';  const otherNames = person.otherNames || person.other_names || '';
  const awards = person.awards || '';
  const achievements = person.achievements || '';
  const mainActivity = person.mainActivity || person.main_activity || '';
  const countryName = person.country_name || person.country || '';
  
  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/name/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaProfil, 'https://www.cinemagia.ro/actor/', '');
  
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: '/persoane' },
    { label: `${firstName} ${lastName}` },
  ];
  
  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={`${firstName} ${lastName}`}
      subtitle={qualification || "Profil complet"}
      icon="fas fa-user"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <div className="space-y-8">
        {/* Profile Header Card */}
        <StandardCard>
          <div className="relative">
            {/* Header Background */}
            <div className="relative h-32 bg-gradient-to-r from-indigo-700 to-blue-500 -mx-6 -mt-6 rounded-t-lg">
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
              
              {/* Profile Image */}
              <div className="absolute -bottom-12 left-6 w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg">
                {imageUrl ? (
                  <img 
                    src={imageUrl} 
                    alt={`${firstName} ${lastName}`} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.style.display = 'none';
                      e.target.parentNode.classList.add('flex', 'justify-center', 'items-center', 'bg-gray-100');
                      const fallbackIcon = document.createElement('i');
                      fallbackIcon.className = 'fas fa-user text-2xl text-gray-300';
                      e.target.parentNode.appendChild(fallbackIcon);
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex justify-center items-center bg-gray-100">
                    <i className="fas fa-user text-2xl text-gray-300"></i>
                  </div>
                )}
              </div>
              
              {/* Name and Qualification */}
              <div className="absolute bottom-3 left-32 right-6 text-white">
                <h1 className="text-xl font-bold">{firstName} {lastName}</h1>
                {qualification && (
                  <p className="text-indigo-100 font-medium text-sm">{qualification}</p>
                )}
              </div>
            </div>
            
            {/* Space for profile image */}
            <div className="h-12"></div>
          </div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Personal Information */}
          <div className="lg:col-span-1 space-y-6">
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
                
                {getAgeInfo() && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Vârstă/perioadă:</div>
                    <div className="text-gray-900 font-medium flex-1">{getAgeInfo()}</div>
                  </div>
                )}

                {countryName && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Țara:</div>
                    <div className="text-gray-900 font-medium flex-1">{countryName}</div>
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
            {(formattedWikipediaUrl || formattedImdbUrl || formattedCinemagiaUrl) && (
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
                    >
                      <img
                        src={image.url}
                        alt={image.title || 'Gallery image'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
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
          <div className="lg:col-span-2 space-y-6">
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
                  <i className="fas fa-book-open text-indigo-500 mr-7"></i>
                  Biografie
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {biography}
                </div>
              </StandardCard>
            )}
          </div>
        </div>
        
        {/* Person Performance Management */}
        <StandardCard>
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Managementul reprezentațiilor</h2>
          <PersonPerformanceManager personId={id} />
        </StandardCard>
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
            
            <img
              src={selectedImage.url}
              alt={selectedImage.title || 'Gallery image'}
              className="max-w-full max-h-full object-contain rounded-lg"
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