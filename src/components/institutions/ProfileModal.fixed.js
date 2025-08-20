import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SocialShareButtons from '../common/SocialShareButtons';

const ProfileModal = ({ institution, open, onClose }) => {
  // State for additional information
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Dynamic fields for institution entity
  const { fields: dynamicFields } = useDynamicFields('institution');
    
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
              
              // If API endpoint doesn't exist yet, we'll use any images from the institution object
              if (institution.images && Array.isArray(institution.images) && institution.images.length > 0) {
                setGallery(institution.images.map((img, index) => ({
                  id: index,
                  url: typeof img === 'string' ? img : img.url,
                  title: typeof img === 'string' ? null : img.title
                })));
              }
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
  }, [institution, open]);
  
  if (!institution) return null;

  // Extract values from institution object
  const name = institution.name || '';
  const fullName = institution.full_name || institution.fullName || '';
  const abbreviation = institution.abbreviation || '';
  const type = institution.type || '';
  const description = institution.description || '';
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
  const capacity = institution.capacity || '';
  const stages = institution.stages || Array.isArray(institution.stages) ? institution.stages : [];
  const facilities = institution.facilities || Array.isArray(institution.facilities) ? institution.facilities : [];
  const awards = institution.awards || Array.isArray(institution.awards) ? institution.awards : [];
  const keyPersonnel = institution.key_personnel || institution.keyPersonnel || Array.isArray(institution.keyPersonnel) ? institution.keyPersonnel : [];
  const images = institution.images || Array.isArray(institution.images) ? institution.images : [];
  const logo = institution.logo || '';

  // Helper functions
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
  
  // Format social media URLs
  const formatSocialMediaUrl = (url) => {
    if (!url) return null;
    return url.startsWith('http') ? url : `https://${url}`;
  };
  
  return (
    <Modal 
      open={open} 
      onClose={onClose} 
      title={name}
      maxWidth="w-4/5 max-w-6xl"
    >
      <div className="space-y-4">
        {/* Header with image and name */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Profile image */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100">
              {(logo || (images && images.length > 0)) ? (
                <img 
                  src={logo || (typeof images[0] === 'string' ? images[0] : images[0].url)} 
                  alt={name} 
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
          
          {/* Name and type */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-gray-900">{name}</h2>
            {fullName && fullName !== name && (
              <p className="text-gray-700 font-medium">{fullName}</p>
            )}
            {abbreviation && (
              <p className="text-gray-500">({abbreviation})</p>
            )}
            {type && (
              <p className="text-indigo-600 font-medium mt-1">{type}</p>
            )}
          </div>
        </div>

        {/* Content in grid with two columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Left column - Basic data */}
          <div className="md:col-span-1 space-y-4">
            {/* Basic information */}
            <div className="bg-gray-50 rounded-lg p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
              </h3>
              
              <div className="space-y-2 text-sm">
                {foundingDate && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Data înființării:</div>
                    <div className="text-gray-900 font-medium">{getFormattedDate(foundingDate)}</div>
                  </div>
                )}
                
                {closingDate && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Data închiderii:</div>
                    <div className="text-gray-900 font-medium">{getFormattedDate(closingDate)}</div>
                  </div>
                )}
                
                {address && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Adresă:</div>
                    <div className="text-gray-900 font-medium">{address}</div>
                  </div>
                )}
                
                {city && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Oraș:</div>
                    <div className="text-gray-900 font-medium">{city}</div>
                  </div>
                )}
                
                {country && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Țară:</div>
                    <div className="text-gray-900 font-medium">{country}</div>
                  </div>
                )}
                
                {capacity && (
                  <div className="flex flex-col">
                    <div className="text-gray-500">Capacitate:</div>
                    <div className="text-gray-900 font-medium">{capacity} locuri</div>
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
                      href={website.startsWith('http') ? website : `https://${website}`}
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
            {socialMedia && Object.keys(socialMedia).filter(key => socialMedia[key]).length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Social Media
                </h3>
                
                <div className="space-y-2">
                  {socialMedia.facebook && (
                    <a 
                      href={formatSocialMediaUrl(socialMedia.facebook)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-facebook text-blue-600 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {socialMedia.instagram && (
                    <a 
                      href={formatSocialMediaUrl(socialMedia.instagram)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-instagram text-pink-600 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {socialMedia.youtube && (
                    <a 
                      href={formatSocialMediaUrl(socialMedia.youtube)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-red-600 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                  
                  {socialMedia.linkedin && (
                    <a 
                      href={formatSocialMediaUrl(socialMedia.linkedin)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fab fa-linkedin text-blue-700 w-6"></i>
                      <span className="text-sm text-indigo-600 ml-2">LinkedIn</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                    {socialMedia.twitter && (
                    <a 
                      href={formatSocialMediaUrl(socialMedia.twitter)}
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
          </div>
          
          {/* Right column - Detailed information */}
          <div className="md:col-span-2 space-y-4">
            {/* Description */}
            {description && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {description}
                </div>
              </div>
            )}
            
            {/* History */}
            {history && history !== description && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Istoric
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {history}
                </div>
              </div>
            )}
            
            {/* Stages */}
            {stages && stages.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                  Săli de spectacol
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {stages.map((stage, index) => (
                    <div key={index} className="p-2 border border-indigo-100 rounded bg-indigo-50">
                      <p className="font-medium text-indigo-800">{stage.name || stage}</p>
                      {stage.capacity && (
                        <p className="text-xs text-indigo-600">{stage.capacity} locuri</p>
                      )}
                      {stage.description && (
                        <p className="text-xs text-indigo-600 mt-1">{stage.description}</p>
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
                <div className="flex flex-wrap gap-2">
                  {facilities.map((facility, index) => (
                    <span key={index} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                      {typeof facility === 'string' ? facility : facility.name}
                    </span>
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {keyPersonnel.map((person, index) => (
                    <div key={index} className="p-2 border border-blue-100 rounded bg-blue-50">
                      <p className="font-medium text-blue-800">
                        {person.name || `${person.firstName || ''} ${person.lastName || ''}`.trim()}
                      </p>
                      {person.position && (
                        <p className="text-xs text-blue-600">{person.position}</p>
                      )}
                      {person.period && (
                        <p className="text-xs text-blue-600">{person.period}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Awards */}
            {awards && awards.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>
                <div className="space-y-2">
                  {awards.map((award, index) => (
                    <div key={index} className="p-2 border border-yellow-100 rounded bg-yellow-50">
                      <p className="font-medium text-yellow-800">{award.name || award}</p>
                      {award.year && (
                        <p className="text-xs text-yellow-700">{award.year}</p>
                      )}
                      {award.description && (
                        <p className="text-xs text-yellow-700 mt-1">{award.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Dynamic Fields Display */}
            {dynamicFields.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <DynamicFieldsDisplay
                  fields={dynamicFields}
                  data={institution}
                  title="Informații suplimentare"
                />
              </div>
            )}            {/* Image gallery */}
            {(gallery.length > 0 || images.length > 0) && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-images text-indigo-500 mr-2"></i>
                  Galerie de imagini ({gallery.length || images.length})
                </h3>
                
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {(gallery.length > 0 ? gallery : images).map((image, index) => (
                    <div
                      key={image.id || index}
                      className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                      onClick={() => setSelectedImage(image)}
                    >
                      <img
                        src={image.url || image}
                        alt={image.title || `Gallery image ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => {
                          e.target.style.display = 'none';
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
              type="institution"
              id={institution.id}
              title={institution.name || ''}
              description={institution.description || institution.narrative || ''}
            />
            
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
    </Modal>
  );
};

export default ProfileModal;
