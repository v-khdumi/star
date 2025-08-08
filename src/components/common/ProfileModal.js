import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { cleanText } from '../../utils/htmlUtils';
import DynamicFieldsDisplay from './DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SocialShareButtons from './SocialShareButtons';
import SafeImage from './SafeImage';
import externalImageService from '../../services/externalImageService';

const ProfileModal = ({ type, data, onClose, onEdit }) => {
  const [activeTab, setActiveTab] = useState('general');
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [isVisible, setIsVisible] = useState(false);
  
  // Dynamic fields
  const { fields: dynamicFields } = useDynamicFields(type);

  // Add visibility animation
  useEffect(() => {
    if (data) {
      console.log('ProfileModal received data:', data);
      console.log('Data fields available:', Object.keys(data));
      // Small delay to trigger CSS transition
      setTimeout(() => setIsVisible(true), 10);
    }
    return () => setIsVisible(false);
  }, [data]);

  // Load gallery images when modal opens
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (data && data.id) {
        setLoading(true);
        console.log('Loading gallery for:', type, data.id);
        try {
          // Load gallery images
          try {
            const galleryResponse = await axios.get(`/api/images/gallery/${type}/${data.id}`);
            console.log('Gallery API response:', galleryResponse.data);
            if (galleryResponse.data.success) {
              setGallery(galleryResponse.data.images || []);
            }
          } catch (galleryError) {
            console.warn(`Could not load gallery for ${type} in modal:`, galleryError);
            // Use any images from the data object as fallback
            if (data.images && Array.isArray(data.images) && data.images.length > 0) {
              console.log('Using fallback images from data.images');
              setGallery(data.images.map((img, index) => ({
                id: index,
                url: typeof img === 'string' ? img : img.url,
                title: typeof img === 'string' ? null : img.title
              })));
            } else if (data.galleryImages && Array.isArray(data.galleryImages) && data.galleryImages.length > 0) {
              console.log('Using fallback images from data.galleryImages');
              setGallery(data.galleryImages.map((img, index) => ({
                id: index,
                url: typeof img === 'string' ? img : img.url || img.image_url,
                title: typeof img === 'string' ? null : img.title || img.caption
              })));
            } else if (data.media && Array.isArray(data.media) && data.media.length > 0) {
              console.log('Using fallback images from data.media');
              setGallery(data.media.map((img, index) => ({
                id: index,
                url: typeof img === 'string' ? img : img.url || img.src,
                title: typeof img === 'string' ? null : img.title || img.name
              })));
            }
          }
          setLoading(false);
        } catch (error) {
          console.error('Error loading associated data:', error);
          setLoading(false);
        }
      }
    };
    
    fetchRelatedData();
  }, [data, type]);

  if (!data) return null;

  // Helper function to get institution type label
  const getInstitutionTypeLabel = (typeId) => {
    const types = {
      1: 'Teatru',
      2: 'Operă',
      3: 'Filarmonică',
      4: 'Ansamblu',
      5: 'Sală de spectacole',
      6: 'Altele'
    };
    return types[typeId] || 'Necunoscut';
  };

  // Format date helper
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

  // Format URL helper
  const formatUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `https://${url}`;
  };

  // Format external URLs (for Wikipedia, IMDb, etc.)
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

  // Get age info for persons
  const getAgeInfo = () => {
    if (type !== 'person' || !data.birth_date) return null;
    
    let birthYear = null;
    try {
      birthYear = new Date(data.birth_date).getFullYear();
    } catch (e) {
      if (typeof data.birth_date === 'string') {
        const match = data.birth_date.match(/\b\d{4}\b/);
        if (match) birthYear = parseInt(match[0]);
      }
    }
    
    if (!birthYear) return null;
    
    if (data.death_date) {
      let deathYear = null;
      try {
        deathYear = new Date(data.death_date).getFullYear();
      } catch (e) {
        if (typeof data.death_date === 'string') {
          const match = data.death_date.match(/\b\d{4}\b/);
          if (match) deathYear = parseInt(match[0]);
        }
      }
      
      if (deathYear) {
        return `${birthYear} - ${deathYear} (${deathYear - birthYear} ani)`;
      }
    }
    
    const currentYear = new Date().getFullYear();
    return `${birthYear} - prezent (${currentYear - birthYear} ani)`;
  };

  // Get years of operation for institutions
  const getYearsOfOperation = () => {
    if (type !== 'institution' || !data.founded_year) return null;
    
    if (data.closed_year) {
      return `${data.founded_year} - ${data.closed_year}`;
    }
    
    return `Din ${data.founded_year}`;
  };

  // Define tabs based on type
  const tabs = type === 'person' ? [
    { id: 'general', label: 'Informații generale', icon: 'fas fa-user' },
    { id: 'biography', label: 'Biografie & Carieră', icon: 'fas fa-book' },
    { id: 'media', label: 'Media & Referințe', icon: 'fas fa-images' }
  ] : [
    { id: 'general', label: 'Informații de bază', icon: 'fas fa-info-circle' },
    { id: 'description', label: 'Descriere & Detalii', icon: 'fas fa-align-left' },
    { id: 'media', label: 'Media & Galerie', icon: 'fas fa-images' }
  ];

  // Render content based on type and tab
  const renderContent = () => {
    if (type === 'person') {
      switch (activeTab) {
        case 'general':
          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Left column - Basic data */}
              <div className="md:col-span-1 space-y-4">
                {/* Date biografice */}
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                    Date biografice
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    {data.birth_place && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Locul nașterii:</div>
                        <div className="text-gray-900 font-medium">{data.birth_place}</div>
                      </div>
                    )}
                    
                    {data.birth_date && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Data nașterii:</div>
                        <div className="text-gray-900 font-medium">{getFormattedDate(data.birth_date)}</div>
                      </div>
                    )}
                    
                    {data.death_place && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Locul decesului:</div>
                        <div className="text-gray-900 font-medium">{data.death_place}</div>
                      </div>
                    )}
                    
                    {data.death_date && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Data decesului:</div>
                        <div className="text-gray-900 font-medium">{getFormattedDate(data.death_date)}</div>
                      </div>
                    )}
                    
                    {data.sex && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Sex:</div>
                        <div className="text-gray-900 font-medium">{data.sex === 'M' ? 'Masculin' : data.sex === 'F' ? 'Feminin' : data.sex}</div>
                      </div>
                    )}
                    
                    {data.nationality && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Naționalitate:</div>
                        <div className="text-gray-900 font-medium">{data.nationality}</div>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Țări de activitate */}
                {data.countries_of_activity && data.countries_of_activity.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-globe-europe text-indigo-500 mr-2"></i>
                      Țări de activitate
                    </h3>
                    
                    <div className="flex flex-wrap gap-2">
                      {data.countries_of_activity.map((country, index) => (
                        <span 
                          key={index}
                          className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full"
                        >
                          {country}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              {/* Right column - Additional info */}
              <div className="md:col-span-2 space-y-4">
                {/* Formare și studii */}
                {data.education && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                      Formare și studii
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.education)}
                    </div>
                  </div>
                )}
                
                {/* Premii și distincții */}
                {data.awards && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-award text-indigo-500 mr-2"></i>
                      Premii și distincții
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.awards)}
                    </div>
                  </div>
                )}
                
                {/* Realizări */}
                {data.achievements && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                      Realizări
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.achievements)}
                    </div>
                  </div>
                )}
                
                {/* Momente importante din carieră */}
                {data.career_highlights && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-star text-indigo-500 mr-2"></i>
                      Momente importante din carieră
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.career_highlights)}
                    </div>
                  </div>
                )}
                
                {/* Alte nume */}
                {data.other_names && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-id-card text-indigo-500 mr-2"></i>
                      Alte nume
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.other_names)}
                    </div>
                  </div>
                )}
                
                {/* Activitate principală */}
                {data.main_activity && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                      Activitate principală
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.main_activity)}
                    </div>
                  </div>
                )}
                
                {/* Biografie - Show on general tab as well */}
                {(data.biography || data.description) && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                      Biografie
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.biography || data.description)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
          
        case 'biography':
          return (
            <div className="space-y-4">
              {/* All biography-related content in one tab */}
              {/* Formare și studii */}
              {data.education && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                    Formare și studii
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.education)}
                  </div>
                </div>
              )}
              
              {/* Premii și distincții */}
              {data.awards && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-award text-indigo-500 mr-2"></i>
                    Premii și distincții
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.awards)}
                  </div>
                </div>
              )}
              
              {/* Realizări */}
              {data.achievements && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                    Realizări
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.achievements)}
                  </div>
                </div>
              )}
              
              {/* Momente importante din carieră */}
              {data.career_highlights && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-star text-indigo-500 mr-2"></i>
                    Momente importante din carieră
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.career_highlights)}
                  </div>
                </div>
              )}
              
              {/* Activitate principală */}
              {data.main_activity && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                    Activitate principală
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.main_activity)}
                  </div>
                </div>
              )}
              
              {/* Biografie */}
              {(data.biography || data.description) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                    Biografie
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.biography || data.description)}
                  </div>
                </div>
              )}
              
              {/* Dynamic Fields Display */}
              {dynamicFields.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <DynamicFieldsDisplay
                    fields={dynamicFields}
                    data={data}
                    title="Informații suplimentare"
                  />
                </div>
              )}
            </div>
          );
          
        case 'media':
          const wikipediaUrl = formatExternalUrl(data.wikipedia_url, 'https://ro.wikipedia.org/wiki/', '');
          const imdbUrl = formatExternalUrl(data.imdb_url, 'https://www.imdb.com/name/', '');
          const cinemagiaUrl = formatExternalUrl(data.cinemagia_url, 'https://www.cinemagia.ro/actor/', '');
          
          // Debug log
          console.log('Media tab - Gallery data:', {
            gallery: gallery,
            dataImages: data.images,
            galleryLength: gallery.length
          });
          
          return (
            <div className="space-y-4">
              {/* Profile Image */}              {data.image_url && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Fotografie</h4>
                  <SafeImage
                    src={data.image_url} 
                    alt={`${data.first_name} ${data.last_name}`} 
                    className="w-full max-w-md mx-auto rounded-lg shadow-lg cursor-pointer hover:opacity-90 transition-opacity"
                    fallbackSrc={externalImageService.getFallbackImage('person')}
                    fallbackIcon="fas fa-user"
                    onClick={() => setSelectedImage({ url: data.image_url, title: 'Fotografie de profil' })}
                    onError={(e) => {
                      externalImageService.handleImageError(data.image_url, 'person', 'ProfileModal media tab');
                    }}
                  />
                </div>
              )}
              
              {/* External References */}
              {(wikipediaUrl || imdbUrl || cinemagiaUrl) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-link text-indigo-500 mr-2"></i>
                    Referințe externe
                  </h3>
                  
                  <div className="space-y-2">
                    {wikipediaUrl && (
                      <a 
                        href={wikipediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fab fa-wikipedia-w text-lg w-6 text-gray-700"></i>
                        <span className="text-sm text-indigo-600 ml-2">Wikipedia</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                    
                    {imdbUrl && (
                      <a 
                        href={imdbUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fab fa-imdb text-lg w-6 text-yellow-500"></i>
                        <span className="text-sm text-indigo-600 ml-2">IMDb</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                    
                    {cinemagiaUrl && (
                      <a 
                        href={cinemagiaUrl}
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
                </div>
              )}
              
              {/* Gallery */}
              {(gallery.length > 0 || (data.images && data.images.length > 0)) && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-images text-indigo-500 mr-2"></i>
                    Galeria imaginilor ({gallery.length || (data.images && data.images.length) || 0})
                  </h3>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {(gallery.length > 0 ? gallery : data.images || []).map((image, index) => (
                      <div
                        key={image.id || index}
                        className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                        onClick={() => setSelectedImage(typeof image === 'string' ? { url: image } : image)}
                      >                        <SafeImage
                          src={typeof image === 'string' ? image : image.url || image.image_url || image.src}
                          alt={typeof image === 'string' ? `Gallery image ${index + 1}` : image.title || `Gallery image ${index + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          fallbackIcon="fas fa-image"
                          onError={(e) => {
                            const imageUrl = typeof image === 'string' ? image : image.url || image.image_url || image.src;
                            externalImageService.handleImageError(imageUrl, 'person', `ProfileModal gallery image ${index + 1}`);
                          }}
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                          <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                        </div>
                        {(typeof image !== 'string' && image.title) && (
                          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <p className="truncate">{image.title}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>              )}
              
              {/* Social Share Buttons */}
              <SocialShareButtons 
                type="person"
                id={data.id}
                title={`${data.first_name} ${data.last_name}`}
                description={data.main_profession || data.biography || ''}
              />
              
              {!data.image_url && !wikipediaUrl && !imdbUrl && !cinemagiaUrl && gallery.length === 0 && (!data.images || data.images.length === 0) && (
                <div className="text-center py-8">
                  <i className="fas fa-images text-4xl text-gray-300 mb-3"></i>
                  <p className="text-gray-500">Nu există conținut media disponibil.</p>
                </div>
              )}
            </div>
          );
          
        default:
          return null;
      }
    } else if (type === 'institution') {
      switch (activeTab) {
        case 'general':
          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Left column - Basic data */}
              <div className="md:col-span-1 space-y-4">
                {/* Basic information */}
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex flex-col">
                      <div className="text-gray-500">Tip instituție:</div>
                      <div className="text-gray-900 font-medium">{getInstitutionTypeLabel(data.type_id)}</div>
                    </div>
                    
                    {data.short_name && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Nume scurt:</div>
                        <div className="text-gray-900 font-medium">{data.short_name}</div>
                      </div>
                    )}
                    
                    {getYearsOfOperation() && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Perioadă activitate:</div>
                        <div className="text-gray-900 font-medium">{getYearsOfOperation()}</div>
                      </div>
                    )}
                    
                    {data.director && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Director:</div>
                        <div className="text-gray-900 font-medium">{data.director}</div>
                      </div>
                    )}
                    
                    {data.capacity && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Capacitate:</div>
                        <div className="text-gray-900 font-medium">{data.capacity} locuri</div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Contact information */}
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-address-card text-indigo-500 mr-2"></i>
                    Date de contact
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    {data.address && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Adresă:</div>
                        <div className="text-gray-900 font-medium">{data.address}</div>
                      </div>
                    )}
                    
                    {(data.city || data.county) && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Locație:</div>
                        <div className="text-gray-900 font-medium">
                          {[data.city, data.county].filter(Boolean).join(', ')}
                        </div>
                      </div>
                    )}
                    
                    {data.postal_code && (
                      <div className="flex flex-col">
                        <div className="text-gray-500">Cod poștal:</div>
                        <div className="text-gray-900 font-medium">{data.postal_code}</div>
                      </div>
                    )}
                    
                    {(data.phone || data.telephone) && (
                      <a 
                        href={`tel:${data.phone || data.telephone}`}
                        className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fas fa-phone text-gray-700 w-6"></i>
                        <span className="text-sm text-gray-700 ml-2">{data.phone || data.telephone}</span>
                      </a>
                    )}
                    
                    {data.email && (
                      <a 
                        href={`mailto:${data.email}`}
                        className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fas fa-envelope text-gray-700 w-6"></i>
                        <span className="text-sm text-indigo-600 ml-2">{data.email}</span>
                      </a>
                    )}
                    
                    {(data.website || data.website_url) && (
                      <a 
                        href={formatUrl(data.website || data.website_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                      >
                        <i className="fas fa-globe text-gray-700 w-6"></i>
                        <span className="text-sm text-indigo-600 ml-2">Website</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                  </div>
                </div>

                {/* Social Media & External Links */}
                {(data.facebook || data.facebook_url || data.instagram || data.instagram_url || 
                  data.twitter || data.twitter_url || data.youtube || data.youtube_url || 
                  data.wikipedia_url || data.linkedin || data.linkedin_url) && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                      Social Media & Referințe
                    </h3>
                    
                    <div className="space-y-2">
                      {(data.facebook || data.facebook_url) && (
                        <a 
                          href={formatUrl(data.facebook || data.facebook_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                        >
                          <i className="fab fa-facebook text-blue-600 w-6"></i>
                          <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                          <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                        </a>
                      )}
                      
                      {(data.instagram || data.instagram_url) && (
                        <a 
                          href={formatUrl(data.instagram || data.instagram_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                        >
                          <i className="fab fa-instagram text-pink-600 w-6"></i>
                          <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                          <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                        </a>
                      )}
                        {(data.twitter || data.twitter_url) && (
                        <a 
                          href={formatUrl(data.twitter || data.twitter_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                        >
                          <div className="w-6 flex items-center justify-center">
                            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current text-gray-800">
                              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                            </svg>
                          </div>
                          <span className="text-sm text-indigo-600 ml-2">X (Twitter)</span>
                          <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                        </a>
                      )}
                      
                      {(data.youtube || data.youtube_url) && (
                        <a 
                          href={formatUrl(data.youtube || data.youtube_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                        >
                          <i className="fab fa-youtube text-red-600 w-6"></i>
                          <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                          <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                        </a>
                      )}

                      {(data.linkedin || data.linkedin_url) && (
                        <a 
                          href={formatUrl(data.linkedin || data.linkedin_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                        >
                          <i className="fab fa-linkedin text-blue-700 w-6"></i>
                          <span className="text-sm text-indigo-600 ml-2">LinkedIn</span>
                          <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                        </a>
                      )}
                      
                      {data.wikipedia_url && (
                        <a 
                          href={formatUrl(data.wikipedia_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center p-2 -mx-2 rounded-md hover:bg-indigo-50 transition-colors"
                        >
                          <i className="fab fa-wikipedia-w text-gray-700 w-6"></i>
                          <span className="text-sm text-indigo-600 ml-2">Wikipedia</span>
                          <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right column - Detailed information */}
              <div className="md:col-span-2 space-y-4">
                {/* Description - Priority to narrative field which is used in backend */}
                {(data.narrative || data.description || data.short_description) && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                      Descriere
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.narrative || data.description || data.short_description)}
                    </div>
                  </div>
                )}

                {/* Mission & Vision */}
                {(data.mission || data.vision) && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-bullseye text-indigo-500 mr-2"></i>
                      Misiune și Viziune
                    </h3>
                    
                    <div className="space-y-3">
                      {data.mission && (
                        <div>
                          <h4 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">Misiune</h4>
                          <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                            {cleanText(data.mission)}
                          </div>
                        </div>
                      )}
                      
                      {data.vision && (
                        <div className={data.mission ? 'pt-2 border-t border-gray-200' : ''}>
                          <h4 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">Viziune</h4>
                          <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                            {cleanText(data.vision)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* History */}
                {data.history && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-history text-indigo-500 mr-2"></i>
                      Istoric
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.history)}
                    </div>
                  </div>
                )}

                {/* Activities */}
                {data.activities && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-tasks text-indigo-500 mr-2"></i>
                      Activități
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.activities)}
                    </div>
                  </div>
                )}

                {/* Awards */}
                {data.awards && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-award text-indigo-500 mr-2"></i>
                      Premii și distincții
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.awards)}
                    </div>
                  </div>
                )}

                {/* Achievements */}
                {data.achievements && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                      Realizări
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.achievements)}
                    </div>
                  </div>
                )}

                {/* Notable Productions */}
                {data.notable_productions && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                      <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                      Producții notabile
                    </h3>
                    <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {cleanText(data.notable_productions)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );

        case 'description':
          return (
            <div className="space-y-4">
              {/* Romanian Description - Check for narrative field too */}
              {(data.description || data.narrative || data.short_description) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                    Descriere
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.description || data.narrative || data.short_description)}
                  </div>
                </div>
              )}
              
              {/* English Description */}
              {(data.description_en || data.narrative_en || data.name_en) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-language text-indigo-500 mr-2"></i>
                    Description (English)
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.description_en || data.narrative_en)}
                  </div>
                </div>
              )}

              {/* Mission */}
              {data.mission && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-bullseye text-indigo-500 mr-2"></i>
                    Misiune
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.mission)}
                  </div>
                </div>
              )}

              {/* Vision */}
              {data.vision && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-eye text-indigo-500 mr-2"></i>
                    Viziune
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.vision)}
                  </div>
                </div>
              )}

              {/* History */}
              {data.history && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-history text-indigo-500 mr-2"></i>
                    Istoric
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.history)}
                  </div>
                </div>
              )}

              {/* Activities */}
              {data.activities && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-tasks text-indigo-500 mr-2"></i>
                    Activități
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.activities)}
                  </div>
                </div>
              )}

              {/* Notable Productions */}
              {data.notable_productions && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                    Producții notabile
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.notable_productions)}
                  </div>
                </div>
              )}

              {/* Awards */}
              {data.awards && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-award text-indigo-500 mr-2"></i>
                    Premii și distincții
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.awards)}
                  </div>
                </div>
              )}

              {/* Achievements */}
              {data.achievements && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                    Realizări
                  </h3>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                    {cleanText(data.achievements)}
                  </div>
                </div>
              )}
            </div>
          );

        case 'media':
          // Debug log to see what data we have
          console.log('Media tab data:', {
            image_url: data.image_url,
            logo_url: data.logo_url,
            gallery: gallery,
            images: data.images,
            galleryImages: data.galleryImages,
            media: data.media
          });

          return (
            <div className="space-y-4">
              {/* Profile Image & Logo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Profile Image */}
                {data.image_url && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Imagine de profil</h4>                    <SafeImage
                      src={data.image_url} 
                      alt={data.name || 'Imagine profil'} 
                      className="w-full rounded-lg shadow-lg cursor-pointer hover:opacity-90 transition-opacity"
                      fallbackSrc={externalImageService.getFallbackImage('institution')}
                      fallbackIcon="fas fa-building"
                      onClick={() => setSelectedImage({ url: data.image_url, title: 'Imagine de profil' })}
                      onError={(e) => {
                        externalImageService.handleImageError(data.image_url, 'institution', 'ProfileModal media tab profile image');
                      }}
                    />
                  </div>
                )}

                {/* Logo */}
                {data.logo_url && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Logo</h4>                    <div className="flex items-center justify-center h-64">
                      <SafeImage
                        src={data.logo_url} 
                        alt={`Logo ${data.name || ''}`} 
                        className="max-h-full max-w-full object-contain cursor-pointer hover:opacity-90 transition-opacity"
                        fallbackSrc={externalImageService.getFallbackImage('institution')}
                        fallbackIcon="fas fa-building"
                        onClick={() => setSelectedImage({ url: data.logo_url, title: 'Logo' })}
                        onError={(e) => {
                          externalImageService.handleImageError(data.logo_url, 'institution', 'ProfileModal logo');
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Gallery - Check multiple possible sources */}
              {(gallery.length > 0 || (data.images && data.images.length > 0) || (data.galleryImages && data.galleryImages.length > 0) || (data.media && data.media.length > 0)) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-images text-indigo-500 mr-2"></i>
                    Galerie imagini ({gallery.length || (data.images && data.images.length) || (data.galleryImages && data.galleryImages.length) || (data.media && data.media.length) || 0})
                  </h3>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {(gallery.length > 0 ? gallery : 
                      data.images && data.images.length > 0 ? data.images :
                      data.galleryImages && data.galleryImages.length > 0 ? data.galleryImages :
                      data.media && data.media.length > 0 ? data.media : []
                    ).map((image, index) => (
                      <div
                        key={image.id || index}
                        className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                        onClick={() => setSelectedImage(typeof image === 'string' ? { url: image } : image)}
                      >                        <SafeImage
                          src={typeof image === 'string' ? image : image.url || image.image_url || image.src}
                          alt={typeof image === 'string' ? `Imagine ${index + 1}` : image.title || image.caption || `Imagine ${index + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          fallbackIcon="fas fa-image"
                          onError={(e) => {
                            const imageUrl = typeof image === 'string' ? image : image.url || image.image_url || image.src;
                            externalImageService.handleImageError(imageUrl, 'general', `ProfileModal media gallery image ${index + 1}`);
                          }}
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                          <i className="fas fa-search-plus text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}              {!data.image_url && !data.logo_url && gallery.length === 0 && (!data.images || data.images.length === 0) && (!data.galleryImages || data.galleryImages.length === 0) && (!data.media || data.media.length === 0) && (
                <div className="text-center py-8">
                  <i className="fas fa-images text-4xl text-gray-300 mb-3"></i>
                  <p className="text-gray-500">Nu există conținut media disponibil.</p>
                </div>
              )}

              {/* Social Share Buttons for institutions */}
              <SocialShareButtons 
                type="institution"
                id={data.id}
                title={data.name || ''}
                description={data.description || data.narrative || data.short_description || ''}
              />
              
              {/* Loading state */}
              {loading && (
                <div className="flex justify-center items-center p-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
                  <span className="ml-2 text-gray-600 text-sm">Se încarcă datele asociate...</span>
                </div>
              )}
            </div>
          );

        default:
          return null;
      }
    }
    return null;
  };

  // Handle close with animation
  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onClose();
    }, 200); // Wait for animation to complete
  };

  return (
    <>
      {/* Modal Portal */}
      <div 
        className={`fixed inset-0 z-50 overflow-y-auto transition-opacity duration-200 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={handleClose}
        ></div>
        
        {/* Modal */}
        <div className="flex items-center justify-center min-h-screen p-4">
          <div 
            className={`relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden transform transition-all duration-200 ${
              isVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 px-6 pt-6 border-b border-gray-200">
              {/* Profile image/logo */}
              <div className="flex-shrink-0">
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100">                  {type === 'institution' && (data.logo_url || data.image_url) ? (
                    <SafeImage
                      src={data.logo_url || data.image_url} 
                      alt={data.name} 
                      className="w-full h-full object-cover"
                      fallbackSrc={externalImageService.getFallbackImage('institution')}
                      fallbackIcon="fas fa-building"
                      style={{ borderRadius: '50%' }}
                      onError={(e) => {
                        externalImageService.handleImageError(data.logo_url || data.image_url, 'institution', 'ProfileModal header');
                      }}
                    />
                  ) : type === 'person' && data.image_url ? (
                    <SafeImage
                      src={data.image_url} 
                      alt={`${data.first_name} ${data.last_name}`} 
                      className="w-full h-full object-cover"
                      fallbackSrc={externalImageService.getFallbackImage('person')}
                      fallbackIcon="fas fa-user"
                      style={{ borderRadius: '50%' }}
                      onError={(e) => {
                        externalImageService.handleImageError(data.image_url, 'person', 'ProfileModal header');
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex justify-center items-center">
                      <i className={`${type === 'institution' ? 'fas fa-building' : 'fas fa-user'} text-xl text-gray-400`}></i>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Name and type */}
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-xl font-bold text-gray-900">
                  {type === 'person' ? (
                    <>{data.first_name} {data.last_name}</>
                  ) : (
                    <>
                      {data.name}
                      {data.name_en && (
                        <span className="text-sm font-normal text-gray-500 block">{data.name_en}</span>
                      )}
                    </>
                  )}
                </h2>
                {type === 'institution' && data.short_name && (
                  <p className="text-gray-500">({data.short_name})</p>
                )}
                {type === 'person' && data.main_profession && (
                  <p className="text-indigo-600 font-medium mt-1">{data.main_profession}</p>
                )}
                {type === 'person' && getAgeInfo() && (
                  <p className="text-gray-500 text-sm mt-1">{getAgeInfo()}</p>
                )}
                {type === 'institution' && data.type_id && (
                  <p className="text-indigo-600 font-medium mt-1">{getInstitutionTypeLabel(data.type_id)}</p>
                )}
              </div>

              {/* Close button */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-500 focus:outline-none focus:text-gray-500 transition ease-in-out duration-150"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="px-6 py-3 border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      py-2 px-1 border-b-2 font-medium text-sm
                      ${activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }
                    `}
                  >
                    <i className={`${tab.icon} mr-2`}></i>
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Content */}
            <div className="px-6 py-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 240px)' }}>
              {renderContent()}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={handleClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Închide
              </button>
              {onEdit && (
                <button
                  onClick={onEdit}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Editează
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Image Gallery Lightbox Modal */}
        {selectedImage && (
          <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[60] p-4">
            <div className="relative max-w-5xl max-h-full">
              <button
                onClick={() => setSelectedImage(null)}
                className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center hover:bg-opacity-75 transition-colors z-10"
              >
                <i className="fas fa-times"></i>
              </button>
              
              <img
                src={selectedImage.url || selectedImage}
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
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ProfileModal;