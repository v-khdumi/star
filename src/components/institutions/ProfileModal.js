import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';

const ProfileModal = ({ institution, open, onClose }) => {
  // State for additional information 
  const [loading, setLoading] = useState(false); // Added missing state definition
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  // Dynamic fields for institution entity
  const { fields: dynamicFields } = useDynamicFields('institution');
    // Load institution data
    // Load additional information when modal opens
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (institution && open) {
        setLoading(true);
        try {
          // Load gallery images for this institution
          if (institution.id) {
            try {
              const galleryResponse = await axios.get(`/api/images/gallery/institution/${institution.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn('Could not load gallery for institution in modal:', galleryError);
              // Gallery loading failure should not break the modal
            }
          }
          setLoading(false);
        } catch (error) {
          console.error('Error loading associated data:', error);
          setLoading(false);
        }
      }
    };
    
    fetchRelatedData();  }, [institution, open]);
    if (!institution) return null;
    // Ensure we have the institution object
  if (!institution) return null;  // Extract values from institution object  const name = institution.name || '';
  const fullName = institution.full_name || institution.fullName || '';
  const abbreviation = institution.abbreviation || '';
  const type = institution.type || '';
  const description = institution.description || institution.narrative || '';
  const descriptionEn = institution.description_en || institution.narrative_en || '';
  const history = institution.history || '';
  const foundingDate = institution.founding_date || institution.foundingDate || '';
  const closingDate = institution.closing_date || institution.closingDate || '';
  const address = institution.address || '';
  const city = institution.city || '';
  const country = institution.country || '';
  const phone = institution.phone || '';
  const email = institution.email || '';
  const website = institution.website || '';
  const socialMedia = institution.social_media || institution.socialMedia || {};
  const facebook = socialMedia.facebook || '';
  const instagram = socialMedia.instagram || '';
  const twitter = socialMedia.twitter || '';  const youtube = socialMedia.youtube || '';
  const logo = institution.logo || '';
  const images = institution.images || [];
  const stages = institution.stages || [];
  const facilities = institution.facilities || [];
  const awards = institution.awards || [];
  const keyPersonnel = institution.key_personnel || institution.keyPersonnel || [];
  
  // Helper function to format social media URLs
  const formatSocialUrl = (url) => {
    if (!url) return '';
    return url.startsWith('http') ? url : `https://${url}`;
  };

  return (
    <Modal      open={open} 
      onClose={onClose} 
      title={institution?.name || ''}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        {/* Header with image and name */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Profile image */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100">
              {(logo || (images && images.length > 0)) ? (
                <img                  src={logo || (typeof images[0] === 'string' ? images[0] : images[0].url)} 
                  alt={institution?.name || ''} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div className={`w-full h-full flex justify-center items-center ${(logo || (images && images.length > 0)) ? 'hidden' : 'flex'}`}>
                <i className="fas fa-building text-xl text-gray-400"></i>
              </div>
            </div>
          </div>
          
          {/* Name and type */}          <div className="flex flex-col">
            <h2 className="text-xl font-bold text-gray-900">{fullName || institution?.name || ''}</h2>
            {abbreviation && (
              <p className="text-sm text-gray-500">{abbreviation}</p>
            )}
            {type && (
              <p className="text-indigo-600 font-medium mt-1">{type}</p>
            )}
          </div>
        </div>        {/* Content in flex layout instead of grid */}
        <div className="flex flex-col md:flex-row gap-4">
          {/* Left column - Basic data */}
          <div className="md:w-1/3 space-y-4">
            {/* Basic information */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-2">
                {foundingDate && (
                  <div className="flex items-center">
                    <i className="fas fa-birthday-cake text-gray-500 w-6"></i>
                    <span className="text-sm text-gray-700 ml-2">
                      Fondată în: {foundingDate}
                    </span>
                  </div>
                )}
                
                {closingDate && (
                  <div className="flex items-center">
                    <i className="fas fa-door-closed text-gray-500 w-6"></i>
                    <span className="text-sm text-gray-700 ml-2">
                      Închisă în: {closingDate}
                    </span>
                  </div>
                )}
                
                {address && (
                  <div className="flex items-center">
                    <i className="fas fa-map-marker-alt text-gray-500 w-6"></i>
                    <span className="text-sm text-gray-700 ml-2">
                      {address}
                    </span>
                  </div>
                )}
                
                {city && (
                  <div className="flex items-center">
                    <i className="fas fa-city text-gray-500 w-6"></i>
                    <span className="text-sm text-gray-700 ml-2">
                      {city}
                    </span>
                  </div>
                )}
                
                {country && (
                  <div className="flex items-center">
                    <i className="fas fa-flag text-gray-500 w-6"></i>
                    <span className="text-sm text-gray-700 ml-2">
                      {country}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Contact information */}
            {(phone || email || website) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-address-card text-indigo-500 mr-2"></i>
                  Date de contact
                </h3>
                
                <div className="space-y-2">
                  {phone && (
                    <a 
                      href={`tel:${phone}`}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-phone text-gray-700 w-6"></i>
                      <span className="text-sm text-gray-700 ml-2">{phone}</span>
                    </a>
                  )}
                  
                  {email && (
                    <a 
                      href={`mailto:${email}`}
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-envelope text-gray-700 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">{email}</span>
                    </a>
                  )}
                  
                  {website && (
                    <a 
                      href={formatSocialUrl(website)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fas fa-globe text-gray-700 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Website</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </div>
            )}
            
            {/* Social Media */}
            {(facebook || instagram || twitter || youtube) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Social Media
                </h3>
                
                <div className="space-y-2">
                  {facebook && (
                    <a 
                      href={formatSocialUrl(facebook)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-facebook text-blue-600 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {instagram && (
                    <a 
                      href={formatSocialUrl(instagram)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-instagram text-pink-500 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {youtube && (
                    <a 
                      href={formatSocialUrl(youtube)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-red-600 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {twitter && (
                    <a 
                      href={formatSocialUrl(twitter)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-twitter text-blue-400 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Twitter</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>          {/* Right column - Detailed information */}
          <div className="md:w-2/3 space-y-4">            {/* Description */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                Descriere
              </h3>
              
              {description ? (
                <div 
                  className="text-gray-700 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              ) : (
                <div className="text-gray-500 text-sm leading-relaxed">
                  Nu există descriere disponibilă pentru această instituție.
                </div>
              )}
            </div>            {/* Description in English */}
            {descriptionEn && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Descriere în engleză
                </h3>
                <div 
                  className="text-gray-700 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: descriptionEn }}
                />
              </div>
            )}
            
              {/* History */}
            {history && history !== description && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Istorie
                </h3>
                <div 
                  className="text-gray-700 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: history }}
                />
              </div>
            )}
            
            {/* Stages */}
            {stages && stages.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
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
            )}
          </div>
        </div>
        
        {/* Image gallery */}
        {gallery.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center">
              <i className="fas fa-images text-indigo-500 mr-2"></i>
              Galerie foto
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {gallery.map((image, index) => (
                <div 
                  key={index} 
                  className="aspect-w-1 aspect-h-1 cursor-pointer rounded-md overflow-hidden"
                  onClick={() => setSelectedImage(image)}
                >
                  <img 
                    src={typeof image === 'string' ? image : image.url} 
                    alt={`Gallery ${index}`}
                    className="w-full h-full object-cover hover:opacity-90 transition-opacity"
                    onError={(e) => e.target.style.display = 'none'}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Image modal */}
        {selectedImage && (
          <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
            <div className="max-w-4xl max-h-full relative">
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
