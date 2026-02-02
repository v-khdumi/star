import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SocialShareButtons from '../common/SocialShareButtons';
import externalImageService from '../../services/externalImageService';
import EditableTextSection from '../common/EditableTextSection';
import EditableDropdownSection from '../common/EditableDropdownSection';
import EditableDateSection from '../common/EditableDateSection';

const ProfileModal = ({ institution, open, onClose }) => {
  const navigate = useNavigate();
  
  // State for additional information 
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  
  // State for rich text content updates
  const [currentData, setCurrentData] = useState(institution || {});
  
  // Expansion states for showing all items
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllProductions, setShowAllProductions] = useState(false);
  
  // Dynamic fields for institution entity
  const { fields: dynamicFields } = useDynamicFields('institution');

  // Dropdown options matching InstitutionForm
  const typeOptions = [
    { value: 'teatru-national', label: 'Teatru Național' },
    { value: 'teatru-municipal', label: 'Teatru Municipal' },
    { value: 'teatru-de-stat', label: 'Teatru de Stat' },
    { value: 'teatru-independent', label: 'Teatru Independent' },
    { value: 'opera', label: 'Operă' },
    { value: 'opereta', label: 'Operetă' },
    { value: 'filarmonica', label: 'Filarmonică' },
    { value: 'centru-cultural', label: 'Centru Cultural' },
    { value: 'casa-de-cultura', label: 'Casă de Cultură' },
    { value: 'ateneul', label: 'Ateneul' },
    { value: 'universitate', label: 'Universitate' },
    { value: 'academia', label: 'Academia' },
    { value: 'institut', label: 'Institut' },
    { value: 'conservator', label: 'Conservator' },
    { value: 'liceu-de-arte', label: 'Liceu de Arte' },
    { value: 'altele', label: 'Altele' }
  ];

  const isPublicOptions = [
    { value: 'true', label: 'De stat' },
    { value: 'false', label: 'Privată' }
  ];

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setCurrentData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };
  // Update currentData when institution changes
  useEffect(() => {
    if (institution) {
      setCurrentData(institution);
    }
  }, [institution]);

  // Load additional information when modal opens
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (institution && open) {
        try {
          // Load gallery images for this institution
          if (institution.id) {
            try {
              const galleryResponse = await apiClient.get(`/images/gallery/institution/${institution.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for institution in modal:', galleryError);
              // Gallery loading failure should not break the modal
            }

            // Load related persons (angajați, colaboratori)
            try {
              const personsResponse = await apiClient.get(`/institutions/${institution.id}/persons`);
              let persons = [];
              if (personsResponse.data.success) {
                persons = personsResponse.data.persons || [];
              } else if (Array.isArray(personsResponse.data)) {
                persons = personsResponse.data;
              }
              
              // Remove duplicates based on person ID
              const uniquePersons = persons.filter((person, index, array) => 
                array.findIndex(p => p.id === person.id) === index
              );
              
              setRelatedPersons(uniquePersons);
              console.log('✅ InstitutionProfileModal: Related persons loaded, duplicates removed:', persons.length, '->', uniquePersons.length);
            } catch (personsError) {
              console.warn('Could not load persons for institution in modal:', personsError);
              setRelatedPersons([]);
            }

            // Load related productions (spectacole produse de instituție)
            try {
              const productionsResponse = await apiClient.get(`/institutions/${institution.id}/productions`);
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
              console.log('✅ InstitutionProfileModal: Related productions loaded, duplicates removed:', productions.length, '->', uniqueProductions.length);
            } catch (productionsError) {
              console.warn('Could not load productions for institution in modal:', productionsError);
              setRelatedProductions([]);
            }
          }
        } catch (error) {
          console.error('Error loading associated data:', error);
        }
      }
    };
    
    fetchRelatedData();
  }, [institution, open]);

  // Ensure we have the institution object
  if (!institution) return null;  // Extract values from institution object - All fields from __institution table
  const fullName = institution.full_name || institution.fullName || '';
  const abbreviation = institution.abbreviation || '';
  const type = institution.type || '';
  const descriptionEn = institution.description_en || institution.narrative_en || '';
  const facebookUrl = institution.facebook_url || '';
  const instagramUrl = institution.instagram_url || '';
  const twitterUrl = institution.twitter_url || '';
  const youtubeUrl = institution.youtube_url || '';
  const linkedinUrl = institution.linkedin_url || '';
  const logo = institution.logo || '';
  const images = institution.images || [];
  const stages = institution.stages || [];
  const facilities = institution.facilities || [];
  const awards = institution.awards || [];
  const keyPersonnel = institution.key_personnel || institution.keyPersonnel || [];
  const currentDirector = institution.current_director || '';
  const director = institution.director || ''; // Database field
  const formerDirectors = institution.former_directors || '';
  const notableProductions = institution.notable_productions || '';
  const activities = institution.activities || '';
  const achievements = institution.achievements || ''; // Database field
  const partnerships = institution.partnerships || '';
  const funding = institution.funding || '';
  const capacity = institution.capacity || '';
  const architecturalStyle = institution.architectural_style || '';
  const architect = institution.architect || '';
  const renovations = institution.renovations || '';
  const technicalSpecs = institution.technical_specifications || '';
  const accessibilityFeatures = institution.accessibility_features || '';
  const ticketOfficeHours = institution.ticket_office_hours || '';
  const seasonSchedule = institution.season_schedule || '';
  const educationalPrograms = institution.educational_programs || '';
  const digitalLibraryUrl = institution.digital_library_url || '';
  const bibliography = institution.bibliography || '';
  const notes = institution.notes || '';
  
  // Helper function to format social media URLs
  const formatSocialUrl = (url) => {
    if (!url) return '';
    return url.startsWith('http') ? url : `https://${url}`;
  };
  return (
    <Modal      open={open} 
      onClose={onClose} 
      title={institution?.name || ''}
      maxWidth="w-[90%] max-w-7xl"
    >
      <div className="space-y-4">        {/* Header with image and name */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200 pr-12">          {/* Profile image */}          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100">              <img
                src={logo || (images && images.length > 0 ? (typeof images[0] === 'string' ? images[0] : images[0].url) : '') || (gallery && gallery.length > 0 ? gallery[0].url : '')}
                alt={institution?.name || ''}
                className="w-full h-full object-cover"
                onError={(e) => { 
                  e.target.src = externalImageService.getFallbackImage('institution');
                }}
              />
            </div>
          </div>
          
          {/* Name and type */}          <div className="flex-1 flex flex-col">
            <h2 className="text-xl font-bold text-gray-900">{fullName || institution?.name || ''}</h2>
            {abbreviation && (
              <p className="text-sm text-gray-500">{abbreviation}</p>
            )}
            {type && (
              <p className="text-indigo-600 font-medium mt-1">{type}</p>
            )}
          </div>
        </div>
        
        {/* Action Button - moved below header */}
        <div className="flex justify-center sm:justify-end pb-2">
          <button
            onClick={() => navigate(`/institutii/${institution.id}`)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
            title="Vezi pagina completă"
          >
            <i className="fas fa-eye mr-2"></i>
            Vizualizează pagina
          </button>
        </div>{/* Content in flex layout instead of grid */}
        <div className="flex flex-col md:flex-row gap-4">
          {/* Left column - Basic data */}
          <div className="md:w-1/3 space-y-4">            {/* Basic information - Now editable */}
            <EditableDateSection
              title="Data înființării"
              icon="fas fa-birthday-cake"
              content={currentData.founding_date || currentData.foundingDate}
              type="institution"
              entityId={currentData.id}
              fieldName="founding_date"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată data înființării acestei instituții."
              compact={true}
            />

            <EditableDateSection
              title="Data închiderii"
              icon="fas fa-door-closed"
              content={currentData.closing_date || currentData.closingDate}
              type="institution"
              entityId={currentData.id}
              fieldName="closing_date"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată data închiderii acestei instituții."
              compact={true}
            />

            <EditableTextSection
              title="Adresă"
              icon="fas fa-map-marker-alt"
              content={currentData.address}
              type="institution"
              entityId={currentData.id}
              fieldName="address"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată adresa acestei instituții. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Oraș"
              icon="fas fa-city"
              content={currentData.city}
              type="institution"
              entityId={currentData.id}
              fieldName="city"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat orașul acestei instituții. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Județ"
              icon="fas fa-map"
              content={currentData.county}
              type="institution"
              entityId={currentData.id}
              fieldName="county"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat județul acestei instituții. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Cod poștal"
              icon="fas fa-mail-bulk"
              content={currentData.postal_code || currentData.postalCode}
              type="institution"
              entityId={currentData.id}
              fieldName="postal_code"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat codul poștal al acestei instituții. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Țară"
              icon="fas fa-flag"
              content={currentData.country}
              type="institution"
              entityId={currentData.id}
              fieldName="country"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată țara acestei instituții. Faceți clic pentru a adăuga conținut."
            />

            {/* Basic editable information */}
            <EditableTextSection
              title="Nume complet"
              icon="fas fa-building"
              content={currentData.full_name || currentData.fullName}
              type="institution"
              entityId={currentData.id}
              fieldName="full_name"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat numele complet al acestei instituții."
            />

            <EditableTextSection
              title="Abreviere"
              icon="fas fa-compress-alt"
              content={currentData.abbreviation}
              type="institution"
              entityId={currentData.id}
              fieldName="abbreviation"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată abrevierea acestei instituții."
            />

            <EditableDropdownSection
              title="Tip instituție"
              icon="fas fa-building"
              content={currentData.type}
              options={typeOptions}
              placeholder="Selectează tipul de instituție..."
              type="institution"
              entityId={currentData.id}
              fieldName="type"
              onContentUpdate={handleContentUpdate}
            />

            <EditableDropdownSection
              title="Tip organizare"
              icon="fas fa-sitemap"
              content={currentData.is_public ? 'true' : 'false'}
              options={isPublicOptions}
              placeholder="Selectează tipul de organizare..."
              type="institution"
              entityId={currentData.id}
              fieldName="is_public"
              onContentUpdate={handleContentUpdate}
            />

            {/* Contact information - Now editable */}
            <EditableTextSection
              title="Telefon"
              icon="fas fa-phone"
              content={currentData.telephone || currentData.phone}
              type="institution"
              entityId={currentData.id}
              fieldName="telephone"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat numărul de telefon al acestei instituții. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Email"
              icon="fas fa-envelope"
              content={currentData.email}
              type="institution"
              entityId={currentData.id}
              fieldName="email"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat email-ul acestei instituții. Faceți clic pentru a adăuga conținut."
            />

            <EditableTextSection
              title="Website"
              icon="fas fa-globe"
              content={currentData.website}
              type="institution"
              entityId={currentData.id}
              fieldName="website"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat website-ul acestei instituții. Faceți clic pentru a adăuga conținut."
            />
              {/* Social Media */}
            {(facebookUrl || instagramUrl || twitterUrl || youtubeUrl || linkedinUrl) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Social Media
                </h3>
                
                <div className="space-y-2">                  {facebookUrl && (
                    <a 
                      href={formatSocialUrl(facebookUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-facebook text-blue-600 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {instagramUrl && (
                    <a 
                      href={formatSocialUrl(instagramUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-instagram text-pink-500 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {youtubeUrl && (
                    <a 
                      href={formatSocialUrl(youtubeUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-red-600 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                    {twitterUrl && (
                    <a 
                      href={formatSocialUrl(twitterUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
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
                </div>
              </div>
            )}
          </div>          {/* Right column - Detailed information */}
          <div className="md:w-2/3 space-y-4">            {/* Description */}
            <EditableTextSection
              title="Descriere"
              icon="fas fa-align-left"
              content={currentData.description || currentData.narrative}
              type="institution"
              entityId={currentData.id}
              fieldName="description"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată o descriere pentru această instituție."
            />{/* Description in English */}
            {descriptionEn && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Descriere în engleză
                </h3>
                <div 
                  className="text-gray-700 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: descriptionEn }}
                />
              </div>
            )}            {/* History */}
            <EditableTextSection
              title="Istoric"
              icon="fas fa-history"
              content={currentData.history}
              type="institution"
              entityId={currentData.id}
              fieldName="history"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat istoricul acestei instituții."
            />

            {/* Director/Manager */}
            <EditableTextSection
              title="Director/Manager"
              icon="fas fa-user-tie"
              content={currentData.director}
              type="institution"
              entityId={currentData.id}
              fieldName="director"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat directorul acestei instituții."
            />

            {/* Capacity */}
            <EditableTextSection
              title="Capacitate"
              icon="fas fa-chair"
              content={currentData.capacity}
              type="institution"
              entityId={currentData.id}
              fieldName="capacity"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată capacitatea acestei instituții."
            />

            {/* Location Details */}
            <EditableTextSection
              title="Localizare detaliată"
              icon="fas fa-location-arrow"
              content={currentData.location}
              type="institution"
              entityId={currentData.id}
              fieldName="location"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate detalii despre localizarea acestei instituții."
            />

            {/* Internal Code */}
            <EditableTextSection
              title="Cod intern"
              icon="fas fa-code"
              content={currentData.code}
              type="institution"
              entityId={currentData.id}
              fieldName="code"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrat codul intern al acestei instituții."
            />

            {/* Mission */}
            <EditableTextSection
              title="Misiune"
              icon="fas fa-bullseye"
              content={currentData.mission}
              type="institution"
              entityId={currentData.id}
              fieldName="mission"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată misiunea acestei instituții."
            />

            {/* Vision */}
            <EditableTextSection
              title="Viziune"
              icon="fas fa-eye"
              content={currentData.vision}
              type="institution"
              entityId={currentData.id}
              fieldName="vision"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu este înregistrată viziunea acestei instituții."
            />

            {/* Awards */}
            <EditableTextSection
              title="Premii și distincții"
              icon="fas fa-award"
              content={currentData.awards}
              type="institution"
              entityId={currentData.id}
              fieldName="awards"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate premii și distincții pentru această instituție."
            />

            {/* Notable Productions */}
            <EditableTextSection              title="Producții notabile"
              icon="fas fa-theater-masks"
              content={currentData.notable_productions}
              type="institution"
              entityId={currentData.id}
              fieldName="notable_productions"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate producții notabile pentru această instituție."
            />

            {/* Activities */}
            <EditableTextSection
              title="Activități"
              icon="fas fa-calendar-alt"
              content={currentData.activities}
              type="institution"
              entityId={currentData.id}
              fieldName="activities"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate activități pentru această instituție."
            />

            {/* Achievements */}
            <EditableTextSection
              title="Realizări"
              icon="fas fa-trophy"
              content={currentData.achievements}
              type="institution"
              entityId={currentData.id}
              fieldName="achievements"
              onContentUpdate={handleContentUpdate}
              placeholder="Nu sunt înregistrate realizări pentru această instituție."
            />
            
            {/* Stages */}
            {stages && stages.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Săli / Scene
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {stages.map((stage, index) => (
                    <div key={index} className="p-2 border border-gray-200 rounded-md bg-white">
                      <h4 className="font-medium text-indigo-600">{stage.name}</h4>
                      {stage.capacity && (
                        <p className="text-sm text-gray-600 mt-1">
                          <i className="fas fa-chair text-gray-500 mr-1"></i> 
                          {stage.capacity} locuri
                        </p>
                      )}
                      {stage.description && (
                        <p className="text-sm text-gray-600 mt-1">{stage.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Facilities */}
            {facilities && facilities.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-concierge-bell text-indigo-500 mr-2"></i>
                  Facilități
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {facilities.map((facility, index) => (
                    <div key={index} className="p-2 border border-gray-200 rounded-md bg-white">
                      <h4 className="font-medium text-indigo-600">{facility.name}</h4>
                      {facility.description && (
                        <p className="text-sm text-gray-600 mt-1">{facility.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Awards & Recognition */}
            {awards && awards.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și recunoaștere
                </h3>
                <div className="space-y-2">
                  {awards.map((award, index) => (
                    <div key={index} className="p-2 border border-gray-200 rounded-md bg-white">
                      <h4 className="font-medium text-indigo-600">{award.title}</h4>
                      <div className="flex items-center text-sm text-gray-600 mt-1">
                        <i className="fas fa-calendar-alt text-gray-500 mr-1"></i>
                        <span>{award.year}</span>
                      </div>
                      {award.description && (
                        <p className="text-sm text-gray-600 mt-1">{award.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Key Personnel */}
            {keyPersonnel && keyPersonnel.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Personal cheie
                </h3>
                <div className="space-y-2">
                  {keyPersonnel.map((person, index) => (
                    <div key={index} className="p-2 border border-gray-200 rounded-md bg-white">
                      <h4 className="font-medium text-indigo-600">{person.name}</h4>
                      {person.position && (
                        <div className="flex items-center text-sm text-gray-600 mt-1">
                          <i className="fas fa-briefcase text-gray-500 mr-1"></i>
                          <span>{person.position}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>            )}            {/* Dynamic fields display */}
            {dynamicFields && dynamicFields.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <DynamicFieldsDisplay 
                  fields={dynamicFields} 
                  data={institution} 
                  title="Informații suplimentare" 
                />
              </div>
            )}            {/* Persoane asociate */}
            {relatedPersons && relatedPersons.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Persoane asociate ({relatedPersons.length})
                </h3>
                
                <div className="space-y-2">
                  {(showAllPersons ? relatedPersons : relatedPersons.slice(0, 5)).map((person, index) => (                    <div
                      key={person.id}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => navigate(`/persoane/${person.id}`)}
                    >
                      <i className="fas fa-user text-indigo-500 w-4 mr-2"></i>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {person.first_name} {person.last_name}
                        </p>
                        {person.role && (
                          <p className="text-xs text-gray-500">{person.role}</p>
                        )}
                      </div>
                      <i className="fas fa-external-link-alt text-xs text-gray-400"></i>
                    </div>
                  ))}
                  {relatedPersons.length > 5 && (
                    <div className="text-center pt-2">
                      {!showAllPersons ? (
                        <button
                          onClick={() => setShowAllPersons(true)}
                          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          Vezi toate cele {relatedPersons.length} persoane
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowAllPersons(false)}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Afișează mai puțin
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}            {/* Spectacole produse */}
            {relatedProductions && relatedProductions.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Spectacole produse ({relatedProductions.length})
                </h3>
                
                <div className="space-y-2">
                  {(showAllProductions ? relatedProductions : relatedProductions.slice(0, 5)).map((production, index) => (                    <div
                      key={production.id}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => navigate(`/spectacole/${production.id}`)}
                    >
                      <i className="fas fa-theater-masks text-indigo-500 w-4 mr-2"></i>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {production.title}
                        </p>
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
              </div>
            )}
          </div>
        </div>        {/* Informații organizaționale suplimentare */}
        {(currentDirector || director || formerDirectors || notableProductions || activities || achievements || partnerships) && (
          <div className="bg-gray-50 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-building text-indigo-500 mr-2"></i>
              Informații organizaționale
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {(currentDirector || director) && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Director curent:</div>
                  <div className="text-gray-700">{director || currentDirector}</div>
                </div>
              )}
              {formerDirectors && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Foști directori:</div>
                  <div className="text-gray-700">{formerDirectors}</div>
                </div>
              )}
              {activities && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Activități:</div>
                  <div className="text-gray-700 whitespace-pre-line">{activities}</div>
                </div>
              )}
              {achievements && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Realizări:</div>
                  <div className="text-gray-700 whitespace-pre-line">{achievements}</div>
                </div>
              )}
              {partnerships && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Parteneriate:</div>
                  <div className="text-gray-700 whitespace-pre-line">{partnerships}</div>
                </div>
              )}
              {notableProductions && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Producții notabile:</div>
                  <div className="text-gray-700 whitespace-pre-line">{notableProductions}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Informații tehnice și infrastructură */}
        {(capacity || architecturalStyle || architect || renovations || technicalSpecs || accessibilityFeatures) && (
          <div className="bg-gray-50 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-tools text-indigo-500 mr-2"></i>
              Informații tehnice și infrastructură
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {capacity && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Capacitate:</div>
                  <div className="text-gray-700">{capacity}</div>
                </div>
              )}
              {architecturalStyle && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Stil arhitectural:</div>
                  <div className="text-gray-700">{architecturalStyle}</div>
                </div>
              )}
              {architect && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Arhitect:</div>
                  <div className="text-gray-700">{architect}</div>
                </div>
              )}
              {renovations && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Renovări:</div>
                  <div className="text-gray-700 whitespace-pre-line">{renovations}</div>
                </div>
              )}
              {technicalSpecs && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Specificații tehnice:</div>
                  <div className="text-gray-700 whitespace-pre-line">{technicalSpecs}</div>
                </div>
              )}
              {accessibilityFeatures && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Facilități de accesibilitate:</div>
                  <div className="text-gray-700 whitespace-pre-line">{accessibilityFeatures}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Informații practice pentru vizitatori */}
        {(ticketOfficeHours || seasonSchedule || educationalPrograms || funding) && (
          <div className="bg-gray-50 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
              Informații pentru vizitatori
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {ticketOfficeHours && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Program casă de bilete:</div>
                  <div className="text-gray-700 whitespace-pre-line">{ticketOfficeHours}</div>
                </div>
              )}
              {seasonSchedule && (
                <div>
                  <div className="text-gray-500 font-medium mb-1">Program de sezon:</div>
                  <div className="text-gray-700 whitespace-pre-line">{seasonSchedule}</div>
                </div>
              )}
              {educationalPrograms && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Programe educaționale:</div>
                  <div className="text-gray-700 whitespace-pre-line">{educationalPrograms}</div>
                </div>
              )}
              {funding && (
                <div className="md:col-span-2">
                  <div className="text-gray-500 font-medium mb-1">Finanțare:</div>
                  <div className="text-gray-700 whitespace-pre-line">{funding}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Resurse academice și bibliografice */}
        {(digitalLibraryUrl || bibliography || notes) && (
          <div className="bg-gray-50 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
              <i className="fas fa-book text-indigo-500 mr-2"></i>
              Resurse academice
            </h3>
            {digitalLibraryUrl && (
              <div className="mb-3">
                <div className="text-gray-500 font-medium mb-1">Bibliotecă digitală:</div>
                <a href={digitalLibraryUrl.startsWith('http') ? digitalLibraryUrl : `https://${digitalLibraryUrl}`} 
                   target="_blank" rel="noopener noreferrer"
                   className="text-indigo-600 hover:text-indigo-800 break-all">
                  {digitalLibraryUrl}
                </a>
              </div>
            )}
            {bibliography && (
              <div className="mb-3">
                <div className="text-gray-500 font-medium mb-1">Bibliografie:</div>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {bibliography}
                </div>
              </div>
            )}
            {notes && (
              <div>
                <div className="text-gray-500 font-medium mb-1">Notițe:</div>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {notes}
                </div>
              </div>
            )}
          </div>
        )}
          
          {/* Image gallery */}
        {gallery.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-700 flex items-start">
              <i className="fas fa-images text-indigo-500 mr-2"></i>
              Galerie foto
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {gallery.map((image, index) => (
                <div 
                  key={index} 
                  className="aspect-w-1 aspect-h-1 cursor-pointer rounded-md overflow-hidden"
                  onClick={() => setSelectedImage(image)}
                >                  <img
                    src={typeof image === 'string' ? image : image.url} 
                    alt={`Gallery ${index}`}
                    className="w-full h-full object-cover hover:opacity-90 transition-opacity"
                    onError={(e) => { 
                      e.target.src = externalImageService.getFallbackImage('institution');
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Social Share Buttons */}
        <SocialShareButtons 
          type="institution"
          id={institution.id}
          title={institution.name || ''}
          description={institution.description || institution.narrative || ''}
        />
        
        {/* Image modal */}
        {selectedImage && (
          <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
            <div className="w-[90%] max-w-7xl max-h-full relative">
              <img 
                src={typeof selectedImage === 'string' ? selectedImage : selectedImage.url} 
                alt="Selected" 
                className="max-h-[80vh] max-w-full object-contain"
                onError={(e) => e.target.style.display = 'none'}
              />
              <button 
                className="absolute top-2 right-2 text-white p-2 rounded-full bg-black bg-opacity-50 hover:bg-opacity-70"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(null);
                }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ProfileModal;
