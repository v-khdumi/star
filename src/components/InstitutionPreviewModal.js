import React, { useState, useEffect } from 'react';
import Modal from './Modal';

const InstitutionPreviewModal = ({ institution, open, onClose }) => {
  const [loading, setLoading] = useState(false);
      useEffect(() => {
    const fetchRelatedData = async () => {
      if (institution && open) {
        setLoading(true);
        try {
          setLoading(false);
        } catch (error) {
          console.error('Eroare la încărcarea datelor asociate:', error);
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
  const stages = institution.stages || [];
  const facilities = institution.facilities || [];
  const awards = institution.awards || [];
  const keyPersonnel = institution.key_personnel || institution.keyPersonnel || [];
  const images = institution.images || [];
  const logo = institution.logo || '';

  return (
    <Modal 
      open={open} 
      onClose={onClose} 
      title={name}
      maxWidth="max-w-4xl"
    >
      {loading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header with logo and basic info */}
          <div className="flex flex-col md:flex-row gap-6">
            {/* Institution Logo/Image */}
            <div className="md:w-1/3">
              {(logo || (images && images.length > 0)) ? (
                <img 
                  src={logo || images[0].url || images[0]} 
                  alt={name} 
                  className="w-full h-64 object-contain bg-gray-50 rounded-lg shadow-md p-4"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.className = "w-full h-64 bg-gray-100 rounded-lg shadow-md flex items-center justify-center";
                    e.target.innerHTML = '<i class="fas fa-building text-4xl text-gray-400"></i>';
                  }}
                />
              ) : (
                <div className="w-full h-64 bg-gray-100 rounded-lg shadow-md flex items-center justify-center">
                  <i className="fas fa-building text-4xl text-gray-400"></i>
                </div>
              )}
            </div>

            {/* Basic Information */}
            <div className="md:w-2/3 space-y-4">
              {fullName && fullName !== name && (
                <p className="text-lg text-gray-700 font-medium">{fullName}</p>
              )}
              
              {abbreviation && (
                <p className="text-md text-gray-600">({abbreviation})</p>
              )}
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {type && (
                  <div>
                    <span className="font-semibold text-gray-700">Tip instituție:</span>
                    <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full ml-2">
                      {type}
                    </span>
                  </div>
                )}
                
                {foundingDate && (
                  <div>
                    <span className="font-semibold text-gray-700">Data înființării:</span>
                    <p className="text-gray-900">
                      {new Date(foundingDate).toLocaleDateString('ro-RO', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric' 
                      })}
                    </p>
                  </div>
                )}
                
                {closingDate && (
                  <div>
                    <span className="font-semibold text-gray-700">Data închiderii:</span>
                    <p className="text-gray-900">
                      {new Date(closingDate).toLocaleDateString('ro-RO', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric' 
                      })}
                    </p>
                  </div>
                )}
                
                {address && (
                  <div>
                    <span className="font-semibold text-gray-700">Adresă:</span>
                    <p className="text-gray-900">{address}</p>
                  </div>
                )}
                
                {city && (
                  <div>
                    <span className="font-semibold text-gray-700">Oraș:</span>
                    <p className="text-gray-900">{city}</p>
                  </div>
                )}
                
                {country && (
                  <div>
                    <span className="font-semibold text-gray-700">Țară:</span>
                    <p className="text-gray-900">{country}</p>
                  </div>
                )}
                
                {capacity && (
                  <div>
                    <span className="font-semibold text-gray-700">Capacitate:</span>
                    <p className="text-gray-900">{capacity} locuri</p>
                  </div>
                )}
              </div>

              {/* Contact Information */}
              <div className="space-y-2">
                <h5 className="font-semibold text-gray-700">Contact</h5>
                <div className="grid grid-cols-1 gap-2 text-sm">
                  {phone && (
                    <div className="flex items-center">
                      <i className="fas fa-phone text-gray-500 w-4"></i>
                      <span className="ml-2 text-gray-900">{phone}</span>
                    </div>
                  )}
                  
                  {email && (
                    <div className="flex items-center">
                      <i className="fas fa-envelope text-gray-500 w-4"></i>
                      <a href={`mailto:${email}`} className="ml-2 text-blue-600 hover:text-blue-800">
                        {email}
                      </a>
                    </div>
                  )}
                  
                  {website && (
                    <div className="flex items-center">
                      <i className="fas fa-globe text-gray-500 w-4"></i>
                      <a href={website} target="_blank" rel="noopener noreferrer" className="ml-2 text-blue-600 hover:text-blue-800">
                        {website}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Description and History */}
          {(description || history) && (
            <div className="space-y-4">
              {description && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Descriere</h4>
                  <p className="text-gray-700 text-sm leading-relaxed">{description}</p>
                </div>
              )}
              
              {history && history !== description && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Istoric</h4>
                  <p className="text-gray-700 text-sm leading-relaxed">{history}</p>
                </div>
              )}
            </div>
          )}

          {/* Stages */}
          {stages.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Săli de spectacol</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {stages.map((stage, index) => (
                  <div key={index} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-gray-900">
                      {stage.name || stage}
                    </p>
                    {stage.capacity && (
                      <p className="text-xs text-gray-600">{stage.capacity} locuri</p>
                    )}
                    {stage.description && (
                      <p className="text-xs text-gray-600 mt-1">{stage.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Facilities */}
          {facilities.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Facilități</h4>
              <div className="flex flex-wrap gap-2">
                {facilities.map((facility, index) => (
                  <span key={index} className="inline-block px-3 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                    {typeof facility === 'string' ? facility : facility.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Key Personnel */}
          {keyPersonnel.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Personal cheie</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {keyPersonnel.map((person, index) => (
                  <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-blue-900">
                      {person.name || `${person.firstName || ''} ${person.lastName || ''}`.trim()}
                    </p>
                    {person.position && (
                      <p className="text-xs text-blue-700">{person.position}</p>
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
          {awards.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Premii și recunoașteri</h4>
              <div className="space-y-2">
                {awards.map((award, index) => (
                  <div key={index} className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-yellow-800">{award.name || award}</p>
                    {award.year && (
                      <p className="text-xs text-yellow-600">{award.year}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Social Media */}
          {socialMedia && Object.keys(socialMedia).length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Social Media</h4>
              <div className="flex flex-wrap gap-3">
                {socialMedia.facebook && (
                  <a href={socialMedia.facebook} target="_blank" rel="noopener noreferrer" 
                     className="flex items-center text-blue-600 hover:text-blue-800">
                    <i className="fab fa-facebook mr-2"></i>
                    Facebook
                  </a>
                )}
                {socialMedia.instagram && (
                  <a href={socialMedia.instagram} target="_blank" rel="noopener noreferrer" 
                     className="flex items-center text-pink-600 hover:text-pink-800">
                    <i className="fab fa-instagram mr-2"></i>
                    Instagram
                  </a>
                )}
                {socialMedia.youtube && (
                  <a href={socialMedia.youtube} target="_blank" rel="noopener noreferrer" 
                     className="flex items-center text-red-600 hover:text-red-800">
                    <i className="fab fa-youtube mr-2"></i>
                    YouTube
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Additional Images */}
          {images.length > 1 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Imagini suplimentare</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {images.slice(1, 5).map((image, index) => (
                  <img 
                    key={index}
                    src={image.url || image} 
                    alt={`${name} - imagine ${index + 2}`}
                    className="w-full h-24 object-cover rounded-lg shadow-sm"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default InstitutionPreviewModal;