import React, { useState, useEffect } from 'react';
import Modal from '../Modal';

const ProfileModal = ({ person, open, onClose }) => {
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
    
  // Încărcarea informațiilor suplimentare când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (person && open) {
        setLoading(true);
        try {
          // Dacă avem deja toate informațiile în obiectul person, nu mai trebuie să facem cereri suplimentare
          setLoading(false);
        } catch (error) {
          console.error('Eroare la încărcarea datelor asociate:', error);
          setLoading(false);
        }
      }
    };
    
    fetchRelatedData();
  }, [person, open]);
  
  // Verificați dacă există o persoană
  if (!person) return null;
  // Extrage valorile din persoană, luând în considerare ambele formate posibile
  const firstName = person.first_name || person.firstName || '';
  const lastName = person.last_name || person.lastName || '';
  const imageUrl = person.image || person.imageUrl || '';
  const qualification = person.main_profession || person.mainProfession || person.qualification || '';
  const birthDate = person.birth_date || person.birthDate || '';
  const birthPlace = person.birth_place || person.birthPlace || '';
  const deathDate = person.death_date || person.deathDate || '';
  const deathPlace = person.death_place || person.deathPlace || '';
  const biography = person.description || person.biography || '';
  const wikipediaUrl = person.wikipedia_url || person.wikipediaUrl || '';
  const imdbUrl = person.imdb_url || person.imdbUrl || '';
  const cinemagiaProfil = person.cinemagia_profil || person.cinemagiaProfil || '';
  const countriesOfActivity = person.countries_of_activity || person.countriesOfActivity || [];
  const education = person.education || '';
  const otherNames = person.otherNames || person.other_names || '';
  
  // Date suplimentare care ar putea fi prezente
  const role = person.role || '';
  const awards = person.awards || '';
  const achievements = person.achievements || '';
  const mainActivity = person.mainActivity || person.main_activity || '';
  
  
  // Funcții pentru formatare
  const formatExternalUrl = (url, baseUrl, path = '') => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${baseUrl}${path}${url}`;
  };
  
  const getFormattedBirthDate = () => {
    if (!birthDate) return null;
    try {
      const date = new Date(birthDate);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return birthDate;
    }
  };
  
  const getFormattedDeathDate = () => {
    if (!deathDate) return null;
    try {
      const date = new Date(deathDate);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return deathDate;
    }
  };
  
  // Format URLs
  const formattedWikipediaUrl = formatExternalUrl(wikipediaUrl, 'https://ro.wikipedia.org/wiki/', '');
  const formattedImdbUrl = formatExternalUrl(imdbUrl, 'https://www.imdb.com/name/', '');
  const formattedCinemagiaUrl = formatExternalUrl(cinemagiaProfil, 'https://www.cinemagia.ro/actor/', '');
  
  // Vârstă sau perioada de viață
  const getAgeInfo = () => {
    if (!birthDate) return null;
    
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
  
  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-3xl">
      <div className="overflow-hidden">
        {/* Antet cu background gradient și imagine */}
        <div className="relative h-48 bg-gradient-to-r from-indigo-700 to-blue-500 -mx-6 -mt-6">
          <div className="absolute inset-0 opacity-20" style={{ 
            backgroundImage: 'url(/assets/images/pattern.png)',
            backgroundRepeat: 'repeat',
            backgroundSize: '120px',
          }}></div>
          
          {/* Imagine de profil */}
          <div className="absolute -bottom-16 left-6 w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-lg">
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
                  fallbackIcon.className = 'fas fa-user text-4xl text-gray-300';
                  e.target.parentNode.appendChild(fallbackIcon);
                }}
              />
            ) : (
              <div className="w-full h-full flex justify-center items-center bg-gray-100">
                <i className="fas fa-user text-4xl text-gray-300"></i>
              </div>
            )}
          </div>
          
          {/* Nume și calificare */}
          <div className="absolute bottom-3 left-44 right-6 text-white">
            <h2 className="text-2xl font-bold">{firstName} {lastName}</h2>
            {qualification && (
              <p className="text-indigo-100 font-medium">{qualification}</p>
            )}
          </div>
        </div>
        
        {/* Spațiu pentru imaginea de profil */}
        <div className="h-16"></div>
        
        {/* Conținutul profilului - informații principale */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
          {/* Coloana stângă - date personale */}
          <div className="md:col-span-1">
            <div className="space-y-4">
              {/* Date biografice */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Date biografice
                </h3>
                
                <div className="space-y-2 text-sm">
                  {birthPlace && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28">Locul nașterii:</div>
                      <div className="text-gray-900 font-medium flex-1">{birthPlace}</div>
                    </div>
                  )}
                  
                  {getFormattedBirthDate() && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28">Data nașterii:</div>
                      <div className="text-gray-900 font-medium flex-1">{getFormattedBirthDate()}</div>
                    </div>
                  )}
                  
                  {deathPlace && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28">Locul decesului:</div>
                      <div className="text-gray-900 font-medium flex-1">{deathPlace}</div>
                    </div>
                  )}
                  
                  {getFormattedDeathDate() && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28">Data decesului:</div>
                      <div className="text-gray-900 font-medium flex-1">{getFormattedDeathDate()}</div>
                    </div>
                  )}
                  
                  {getAgeInfo() && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28">Vârstă/perioadă:</div>
                      <div className="text-gray-900 font-medium flex-1">{getAgeInfo()}</div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Țări de activitate */}
              {countriesOfActivity && countriesOfActivity.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
                </div>
              )}
              
              {/* Referințe externe */}
              {(formattedWikipediaUrl || formattedImdbUrl || formattedCinemagiaUrl) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
                </div>
              )}
            </div>
          </div>          {/* Coloana dreaptă - biografie și alte informații */}
          <div className="md:col-span-2">            {/* Date despre formație și studii */}
            {education && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
                  Formare și studii
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {education}
                </div>
              </div>
            )}
            
            {/* Premii și distincții */}
            {awards && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {awards}
                </div>
              </div>
            )}
            
            {/* Realizări */}
            {achievements && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                  Realizări
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {achievements}
                </div>
              </div>
            )}
            
            {/* Activitate principală */}
            {mainActivity && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
                  Activitate principală
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {mainActivity}
                </div>
              </div>
            )}
            
            {/* Alte nume */}
            {otherNames && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-id-card text-indigo-500 mr-2"></i>
                  Alte nume
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {otherNames}
                </div>
              </div>
            )}
            
            {/* Biografie */}
            {biography && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Biografie
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {biography}
                </div>
              </div>
            )}
            
            {/* Loading state */}
            {loading && (
              <div className="flex justify-center items-center p-4">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
                <span className="ml-2 text-gray-600 text-sm">Se încarcă datele asociate...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ProfileModal;
