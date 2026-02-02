import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SocialShareButtons from '../common/SocialShareButtons';
import externalImageService from '../../services/externalImageService';
import { cleanText } from '../../utils/htmlUtils';
import EditableTextSection from '../common/EditableTextSection';
import EditableDropdownSection from '../common/EditableDropdownSection';
import EditableDateSection from '../common/EditableDateSection';

const ProfileModal = ({ person, open, onClose }) => {
  const navigate = useNavigate();
  
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [relatedInstitutions, setRelatedInstitutions] = useState([]);
  
  // State for rich text content updates
  const [currentData, setCurrentData] = useState(person || {});
  
  // Expansion states for showing all items
  const [showAllWorks, setShowAllWorks] = useState(false);
  const [showAllProductions, setShowAllProductions] = useState(false);
  
  // Institution options state
  const [institutionOptions, setInstitutionOptions] = useState([]);
  
  // Dynamic fields for person entity
  const { fields: dynamicFields } = useDynamicFields('person');

  // Dropdown options - matching PersonForm
  const qualificationOptions = [
    { value: 'Actor principal', label: 'Actor principal' },
    { value: 'Actor secundar', label: 'Actor secundar' },
    { value: 'Regizor principal', label: 'Regizor principal' },
    { value: 'Regizor asistent', label: 'Regizor asistent' },
    { value: 'Dramaturg', label: 'Dramaturg' },
    { value: 'Scenograf', label: 'Scenograf' },
    { value: 'Coregraf', label: 'Coregraf' },
    { value: 'Compozitor', label: 'Compozitor' },
    { value: 'Director artistic', label: 'Director artistic' },
    { value: 'Director executiv', label: 'Director executiv' },
    { value: 'Critic teatral', label: 'Critic teatral' },
    { value: 'Profesor', label: 'Profesor' },
    { value: 'Altele', label: 'Altele' }
  ];

  const professionOptions = [
    { value: 'Actor', label: 'Actor' },
    { value: 'Actriță', label: 'Actriță' },
    { value: 'Regizor', label: 'Regizor' },
    { value: 'Dramaturg', label: 'Dramaturg' },
    { value: 'Scenograf', label: 'Scenograf' },
    { value: 'Coregraf', label: 'Coregraf' },
    { value: 'Compozitor', label: 'Compozitor' },
    { value: 'Director artistic', label: 'Director artistic' },
    { value: 'Director executiv', label: 'Director executiv' },
    { value: 'Critic teatral', label: 'Critic teatral' },
    { value: 'Profesor', label: 'Profesor' },
    { value: 'Traducător', label: 'Traducător' },
    { value: 'Producător', label: 'Producător' },
    { value: 'Scenograf lumini', label: 'Scenograf lumini' },
    { value: 'Scenograf sunet', label: 'Scenograf sunet' }
  ];
  
  const sexOptions = [
    { value: 'M', label: 'Masculin' },
    { value: 'F', label: 'Feminin' },
    { value: 'X', label: 'Alt/Nedefinit' }
  ];

  const actorOptions = [
    { value: true, label: 'Da' },
    { value: false, label: 'Nu' }
  ];

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setCurrentData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };

  // Update currentData when person changes
  useEffect(() => {
    if (person) {
      setCurrentData(person);
    }
  }, [person]);

  // Încărcarea informațiilor suplimentare când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (person && open) {
        setLoading(true);
        try {
          // Load institutions for dropdown
          try {
            const institutionsResponse = await apiClient.get('/institutions');
            if (institutionsResponse.data.success && institutionsResponse.data.data) {
              const institutions = institutionsResponse.data.data.map(inst => ({
                value: inst.id,
                label: inst.name
              }));
              setInstitutionOptions(institutions);
            }
          } catch (institutionsError) {
            console.warn('Could not load institutions:', institutionsError);
          }

          // Load gallery images for this person
          if (person.id) {
            try {
              const galleryResponse = await apiClient.get(`/images/gallery/person/${person.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for person in modal:', galleryError);
            }
              // Load related works (lucrări)
            try {
              const worksResponse = await apiClient.get(`/persons/${person.id}/works`);
              let works = [];
              if (worksResponse.data.success) {
                works = worksResponse.data.works || [];
              } else if (Array.isArray(worksResponse.data)) {
                works = worksResponse.data;
              }
              
              // Remove duplicates based on work ID
              const uniqueWorks = works.filter((work, index, array) => 
                array.findIndex(w => w.id === work.id) === index
              );
              
              setRelatedWorks(uniqueWorks);
              console.log('✅ PersonProfileModal: Related works loaded, duplicates removed:', works.length, '->', uniqueWorks.length);
            } catch (worksError) {
              console.warn('Could not load works for person in modal:', worksError);
              setRelatedWorks([]);
            }

            // Load related productions (spectacole)
            try {
              const productionsResponse = await apiClient.get(`/persons/${person.id}/productions`);
              let productions = [];
              if (productionsResponse.data.success) {
                productions = productionsResponse.data.productions || [];
              } else if (Array.isArray(productionsResponse.data)) {
                productions = productionsResponse.data;
              }
              
              // Remove duplicates based on production ID
              const uniqueProductions = productions.filter((production, index, array) => 
                array.findIndex(p => p.id === production.id) === index
              );
              
              setRelatedProductions(uniqueProductions);
              console.log('✅ PersonProfileModal: Related productions loaded, duplicates removed:', productions.length, '->', uniqueProductions.length);
            } catch (productionsError) {
              console.warn('Could not load productions for person in modal:', productionsError);
              setRelatedProductions([]);
            }

            // Load related institutions (instituții asociate)
            try {
              const institutionsResponse = await apiClient.get(`/persons/${person.id}/institutions`);
              let institutions = [];
              if (institutionsResponse.data.success) {
                institutions = institutionsResponse.data.institutions || [];
              } else if (Array.isArray(institutionsResponse.data)) {
                institutions = institutionsResponse.data;
              }
              
              // Remove duplicates based on institution ID
              const uniqueInstitutions = institutions.filter((institution, index, array) => 
                array.findIndex(i => i.id === institution.id) === index
              );
              
              setRelatedInstitutions(uniqueInstitutions);
              console.log('✅ PersonProfileModal: Related institutions loaded, duplicates removed:', institutions.length, '->', uniqueInstitutions.length);
            } catch (institutionsError) {
              console.warn('Could not load institutions for person in modal:', institutionsError);
              setRelatedInstitutions([]);
            }
          }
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

  // Extract only the data fields that are actually used
  const firstName = person.first_name || person.firstName || '';
  const lastName = person.last_name || person.lastName || '';
  const imageUrl = person.image || person.image_url || person.imageUrl || '';
  const qualification = person.main_profession || person.mainProfession || person.qualification || person.qualifier || '';
  const birthDate = person.birth_date || person.birthDate || '';
  const deathDate = person.death_date || person.deathDate || '';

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
  };  return (
    <Modal open={open} onClose={onClose} maxWidth="w-[90%] max-w-7xl">
      <div className="space-y-4">
        {/* Header cu imaginea și numele */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200 pr-12">
          {/* Imagine de profil */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
              <img
                src={imageUrl}
                alt={`${firstName} ${lastName}`}
                className="w-full h-full object-cover"
                onError={(e) => { 
                  e.target.src = externalImageService.getFallbackImage('person');
                }}
              />
            </div>
          </div>

          {/* Nume și calificare */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-gray-900">{cleanText(firstName)} {cleanText(lastName)}</h2>
            {qualification && (
              <p className="text-indigo-600 font-medium mt-1">{cleanText(qualification)}</p>
            )}
            {getAgeInfo() && (
              <p className="text-gray-500 text-sm mt-1">{getAgeInfo()}</p>
            )}
          </div>
        </div>
        
        {/* Action Button - moved below header */}
        <div className="flex justify-center sm:justify-end pb-2">
          <button
            onClick={() => navigate(`/persoane/${person.id}`)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
            title="Vezi pagina completă"
          >
            <i className="fas fa-eye mr-2"></i>
            Vizualizează pagina
          </button>
        </div>

        {/* Conținutul profilului - Grid cu două coloane */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{/* Coloana din stânga - Informații de bază */}
        <div className="md:col-span-1 space-y-4">
          {/* Informații de bază */}
          <div className="bg-gray-50 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-user text-indigo-500 mr-2"></i>
              Informații de bază
            </h3>
            
            <div className="space-y-2 text-sm">              <EditableTextSection
                title="Prenume"
                icon="fas fa-user"
                content={currentData.first_name || currentData.firstName}
                type="person"
                entityId={currentData.id}
                fieldName="first_name"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat prenumele acestei persoane. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableTextSection
                title="Nume"
                icon="fas fa-user"
                content={currentData.last_name || currentData.lastName}
                type="person"
                entityId={currentData.id}
                fieldName="last_name"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat numele acestei persoane. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableDropdownSection
                title="Sex"
                icon="fas fa-venus-mars"
                content={currentData.sex}
                options={sexOptions}
                placeholder="Selectează sexul..."
                type="person"
                entityId={currentData.id}
                fieldName="sex"
                onContentUpdate={handleContentUpdate}
              />

              <EditableDropdownSection
                title="Profesie"
                icon="fas fa-briefcase"
                content={currentData.profession}
                options={professionOptions}
                placeholder="Selectează profesia..."
                type="person"
                entityId={currentData.id}
                fieldName="profession"
                onContentUpdate={handleContentUpdate}
              />              <EditableTextSection
                title="Naționalitate"
                icon="fas fa-flag"
                content={currentData.nationality}
                type="person"
                entityId={currentData.id}
                fieldName="nationality"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrată naționalitatea acestei persoane. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableTextSection
                title="Alte nume"
                icon="fas fa-user-tag"
                content={currentData.otherNames || currentData.other_names}
                type="person"
                entityId={currentData.id}
                fieldName="otherNames"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu sunt înregistrate alte nume pentru această persoană. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableDropdownSection
                title="Calificare"
                icon="fas fa-certificate"
                content={currentData.qualification}
                options={qualificationOptions}
                placeholder="Selectează calificarea..."
                type="person"
                entityId={currentData.id}
                fieldName="qualification"
                onContentUpdate={handleContentUpdate}
              />

              <EditableTextSection                title="Calificativ"
                icon="fas fa-medal"
                content={currentData.qualifier}
                type="person"
                entityId={currentData.id}
                fieldName="qualifier"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat un calificativ pentru această persoană. Faceți clic pentru a adăuga conținut."
                compact={true}
              />              <EditableTextSection
                title="Cod"
                icon="fas fa-hashtag"
                content={currentData.code}
                type="person"
                entityId={currentData.id}
                fieldName="code"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat un cod pentru această persoană. Faceți clic pentru a adăuga conținut."
                compact={true}
              />
            </div>
          </div>

          {/* Date importante */}
          <div className="bg-gray-50 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
              Date importante
            </h3>
            
            <div className="space-y-2 text-sm">
              <EditableDateSection
                title="Data nașterii"
                icon="fas fa-birthday-cake"
                content={currentData.birth_date || currentData.birthDate}
                type="person"
                entityId={currentData.id}
                fieldName="birth_date"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrată data nașterii acestei persoane. Faceți clic pentru a adăuga."
              />

              <EditableTextSection
                title="Locul nașterii"
                icon="fas fa-map-marker-alt"
                content={currentData.birth_place || currentData.birthPlace}
                type="person"
                entityId={currentData.id}
                fieldName="birth_place"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat locul nașterii acestei persoane. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableDateSection
                title="Data decesului"
                icon="fas fa-cross"
                content={currentData.death_date || currentData.deathDate}
                type="person"
                entityId={currentData.id}
                fieldName="death_date"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrată data decesului acestei persoane. Faceți clic pentru a adăuga."
              />

              <EditableTextSection
                title="Locul morții"
                icon="fas fa-cross"
                content={currentData.death_place || currentData.deathPlace}
                type="person"
                entityId={currentData.id}
                fieldName="death_place"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat locul morții acestei persoane. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableTextSection
                title="Anul nașterii"
                icon="fas fa-calendar"
                content={currentData.birth_year}
                type="person"
                entityId={currentData.id}
                fieldName="birth_year"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat anul nașterii acestei persoane. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableTextSection
                title="Anul morții"
                icon="fas fa-calendar-times"
                content={currentData.death_year}
                type="person"
                entityId={currentData.id}
                fieldName="death_year"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat anul morții acestei persoane. Faceți clic pentru a adăuga conținut."
                compact={true}
              />

              <EditableTextSection
                title="Date suplimentare"
                icon="fas fa-info"
                content={currentData.dates}
                type="person"
                entityId={currentData.id}
                fieldName="dates"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu sunt înregistrate date suplimentare pentru această persoană. Faceți clic pentru a adăuga conținut."
                compact={true}
              />
            </div>
          </div>

        </div>{/* Coloana din dreapta - Informații principale */}
        <div className="md:col-span-2 space-y-4">
          {/* Informații biografice și descrieri */}
          <div className="space-y-4">
            <EditableTextSection
              title="Biografie"
              icon="fas fa-align-left"
              content={currentData.biography}
              type="person"
              entityId={currentData.id}
              fieldName="biography"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o biografie pentru această persoană. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Descriere"
              icon="fas fa-file-text"
              content={currentData.description}
              type="person"
              entityId={currentData.id}
              fieldName="description"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o descriere pentru această persoană. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Descriere în engleză"
              icon="fas fa-file-text"
              content={currentData.description_en}
              type="person"
              entityId={currentData.id}
              fieldName="description_en"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o descriere în engleză pentru această persoană. Faceți clic pentru a adăuga conținut."
            />            <EditableTextSection
              title="Premii și distincții"
              icon="fas fa-award"
              content={currentData.awards}
              type="person"
              entityId={currentData.id}
              fieldName="awards"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate premii și distincții pentru această persoană. Faceți clic pentru a adăuga conținut."
            />
          </div>

          {/* Educație și Carieră */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>
              Educație și Carieră
            </h3>
            
            <div className="space-y-4">
              <EditableTextSection
                title="Educație"
                icon="fas fa-school"
                content={currentData.education}
                type="person"
                entityId={currentData.id}
                fieldName="education"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu sunt înregistrate informații despre educația acestei persoane. Faceți clic pentru a adăuga conținut."
              />              <EditableTextSection
                title="Puncte de vârf în carieră"
                icon="fas fa-trophy"
                content={currentData.career_highlights}
                type="person"
                entityId={currentData.id}
                fieldName="career_highlights"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu sunt înregistrate puncte de vârf în cariera acestei persoane. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="Realizări"
                icon="fas fa-trophy"
                content={currentData.achievements}
                type="person"
                entityId={currentData.id}
                fieldName="achievements"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu sunt înregistrate realizări pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="Bibliografie"
                icon="fas fa-book-open"
                content={currentData.bibliography}
                type="person"
                entityId={currentData.id}
                fieldName="bibliography"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrată o bibliografie pentru această persoană. Faceți clic pentru a adăuga conținut."
              />
            </div>
          </div>

          {/* Detalii profesionale */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-briefcase text-indigo-500 mr-2"></i>
              Detalii profesionale
            </h3>
            
            <div className="space-y-4">
              <EditableDropdownSection
                title="Statut actor"
                icon="fas fa-theater-masks"
                content={currentData.actor}
                options={actorOptions}
                placeholder="Selectează statutul..."
                type="person"
                entityId={currentData.id}
                fieldName="actor"
                onContentUpdate={handleContentUpdate}
              />

              <EditableDropdownSection
                title="Instituție"
                icon="fas fa-building"
                content={currentData.institution_id}
                options={institutionOptions}
                placeholder="Selectează instituția..."
                type="person"
                entityId={currentData.id}
                fieldName="institution_id"
                onContentUpdate={handleContentUpdate}
              />

              <EditableTextSection
                title="Țări de activitate"
                icon="fas fa-globe-europe"
                content={Array.isArray(currentData.countries_of_activity) ? currentData.countries_of_activity.join(', ') : currentData.countries_of_activity}
                type="person"
                entityId={currentData.id}
                fieldName="countries_of_activity"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu sunt înregistrate țări de activitate pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableDropdownSection
                title="Activ"
                icon="fas fa-check-circle"
                content={currentData.is_active}
                options={actorOptions}
                placeholder="Selectează statusul..."
                type="person"
                entityId={currentData.id}
                fieldName="is_active"
                onContentUpdate={handleContentUpdate}
              />
            </div>
          </div>

          {/* Linkuri externe */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-external-link-alt text-indigo-500 mr-2"></i>
              Linkuri externe
            </h3>
            
            <div className="space-y-4">
              <EditableTextSection
                title="Website personal"
                icon="fas fa-globe"
                content={currentData.website}
                type="person"
                entityId={currentData.id}
                fieldName="website"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat un website personal pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="Facebook"
                icon="fab fa-facebook"
                content={currentData.facebook}
                type="person"
                entityId={currentData.id}
                fieldName="facebook"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat un profil Facebook pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="Instagram"
                icon="fab fa-instagram"
                content={currentData.instagram}
                type="person"
                entityId={currentData.id}
                fieldName="instagram"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat un profil Instagram pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="LinkedIn"
                icon="fab fa-linkedin"
                content={currentData.linkedin}
                type="person"
                entityId={currentData.id}
                fieldName="linkedin"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat un profil LinkedIn pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="Wikipedia"
                icon="fab fa-wikipedia-w"
                content={currentData.wikipedia_url}
                type="person"
                entityId={currentData.id}
                fieldName="wikipedia_url"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat link-ul Wikipedia pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="IMDb"
                icon="fas fa-film"
                content={currentData.imdb_url}
                type="person"
                entityId={currentData.id}
                fieldName="imdb_url"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat link-ul IMDb pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="Cinemagia"
                icon="fas fa-video"
                content={currentData.cinemagia_url}
                type="person"
                entityId={currentData.id}
                fieldName="cinemagia_url"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat link-ul Cinemagia pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="Biblioteca digitală"
                icon="fas fa-book"
                content={currentData.digital_library_url}
                type="person"
                entityId={currentData.id}
                fieldName="digital_library_url"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat link-ul către biblioteca digitală pentru această persoană. Faceți clic pentru a adăuga conținut."
              />

              <EditableTextSection
                title="URL imagine"
                icon="fas fa-image"
                content={currentData.image_url}
                type="person"
                entityId={currentData.id}
                fieldName="image_url"
                onContentUpdate={handleContentUpdate}
                placeholder="Nu este înregistrat un URL pentru imaginea acestei persoane. Faceți clic pentru a adăuga conținut."              />
            </div>
          </div>

          {/* Lucrări asociate */}
          {relatedWorks && relatedWorks.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                <i className="fas fa-book text-indigo-500 mr-2"></i>
                Lucrări asociate ({relatedWorks.length})
              </h3>
              <div className="space-y-2">
                {(showAllWorks ? relatedWorks : relatedWorks.slice(0, 5)).map((work, index) => (                  <div
                    key={work.id}
                    className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                    onClick={() => navigate(`/lucrari/${work.id}`)}
                  >
                    <i className="fas fa-book text-indigo-500 w-4 mr-2"></i>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {cleanText(work.name_original || work.name_ro || work.title || work.name)}
                      </p>
                      {work.author && (
                        <p className="text-xs text-gray-500">de {work.author}</p>
                      )}
                      {work.year && (
                        <p className="text-xs text-indigo-600">{work.year}</p>
                      )}
                    </div>
                    <i className="fas fa-external-link-alt text-xs text-gray-400"></i>
                  </div>
                ))}
                {relatedWorks.length > 5 && (
                  <div className="text-center pt-2">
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
            </div>
          )}

          {/* Spectacole asociate */}
          {relatedProductions && relatedProductions.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                Spectacole asociate ({relatedProductions.length})
              </h3>
              <div className="space-y-2">
                {(showAllProductions ? relatedProductions : relatedProductions.slice(0, 5)).map((production, index) => (                  <div
                    key={production.id}
                    className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                    onClick={() => navigate(`/spectacole/${production.id}`)}
                  >
                    <i className="fas fa-theater-masks text-indigo-500 w-4 mr-2"></i>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {production.title}
                      </p>
                      {production.institution_name && (
                        <p className="text-xs text-gray-500">{production.institution_name}</p>
                      )}
                      {production.premiere_year && (
                        <p className="text-xs text-gray-500">Premieră: {production.premiere_year}</p>
                      )}
                    </div>
                    <i className="fas fa-external-link-alt text-xs text-gray-400"></i>
                  </div>
                ))}
                {relatedProductions.length > 5 && (
                  <div className="text-center pt-2">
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
            </div>          )}

          {/* Instituții asociate */}
          {relatedInstitutions && relatedInstitutions.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                <i className="fas fa-building text-indigo-500 mr-2"></i>
                Instituții asociate ({relatedInstitutions.length})
              </h3>
              <div className="space-y-2">
                {relatedInstitutions.map((institution, index) => (                  <div
                    key={institution.id}
                    className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                    onClick={() => navigate(`/institutii/${institution.id}`)}
                  >
                    <i className="fas fa-building text-indigo-500 w-4 mr-2"></i>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {institution.name}
                      </p>
                      {institution.city && (
                        <p className="text-xs text-gray-500">{institution.city}</p>
                      )}
                      {institution.productions_count && (
                        <p className="text-xs text-indigo-600">{institution.productions_count} producții</p>
                      )}
                    </div>
                    <i className="fas fa-external-link-alt text-xs text-gray-400"></i>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dynamic Fields Display */}
          {dynamicFields.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <DynamicFieldsDisplay
                fields={dynamicFields}
                data={person}
                title="Informații suplimentare"
              />
            </div>
          )}
        </div>
      </div>      {/* Galeria de imagini - rămâne sub coloane */}
      <div className="mt-6 space-y-4 border-t border-gray-200 pt-6">
        {/* Galeria de imagini */}
        {gallery && gallery.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-images text-indigo-500 mr-2"></i>
              Galeria imaginilor ({gallery.length})
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {gallery.map((image, index) => (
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
                      e.target.src = externalImageService.getFallbackImage('person');
                    }}
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                    <i className="fas fa-search text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"></i>
                  </div>
                  {image.title && (
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <p className="truncate">{image.title}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Social Share Buttons */}
        <SocialShareButtons 
          type="person"
          id={person.id}
          title={`${person.first_name || ''} ${person.last_name || ''}`.trim()}
          description={person.main_profession || person.biography || person.description || ''}
        />
        
        {/* Loading state */}
        {loading && (
          <div className="flex justify-center items-center p-4">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
            <span className="ml-2 text-gray-600 text-sm">Se încarcă datele asociate...</span>
          </div>        )}
      </div>
      
      </div>

      {/* Image Gallery Modal */}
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
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default ProfileModal;
