import React from 'react';
import FormInput from '../form/FormInput';

const ExternalLinksTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  formatWikipediaUrl = (url) => url, 
  formatImdbUrl = (url) => url, 
  formatCinemagiaUrl = (url) => url,
  textSizeOverride,
  labelSizeOverride
}) => {  // Ensure formData has the required properties
  const safeFormData = {
    wikipedia_url: '',
    imdb_url: '',
    cinemagia_url: '',
    digital_library_url: '',
    youtube_url: '',
    website: '',
    facebook: '',
    instagram: '',
    twitter: '',    ...formData
  };return (
    <div className="h-full">      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
          {/* Two-column layout for external links */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">            
            <FormInput
              label="Wikipedia"
              name="wikipedia_url"
              value={safeFormData.wikipedia_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://ro.wikipedia.org/wiki/Nume_Prenume"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.wikipedia_url ? (
                <a 
                  href={formatWikipediaUrl(safeFormData.wikipedia_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />            
            
            <FormInput
              label="IMDb"
              name="imdb_url"
              value={safeFormData.imdb_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.imdb.com/name/nm..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.imdb_url ? (
                <a 
                  href={formatImdbUrl(safeFormData.imdb_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />
            
            <FormInput
              label="YouTube"
              name="youtube_url"
              value={safeFormData.youtube_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.youtube.com/channel/..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.youtube_url ? (
                <a 
                  href={safeFormData.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />
          </div>
            <div className="space-y-4">            
            <FormInput
              label="Cinemagia"
              name="cinemagia_url"
              value={safeFormData.cinemagia_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.cinemagia.ro/actori/..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.cinemagia_url ? (
                <a 
                  href={formatCinemagiaUrl(safeFormData.cinemagia_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />

            <FormInput
              label="Bibliotecă Digitală"
              name="digital_library_url"
              value={safeFormData.digital_library_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://digital.lib.ro/..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.digital_library_url ? (
                <a 
                  href={safeFormData.digital_library_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />
            
            <FormInput
              label="Website personal"
              name="website"
              value={safeFormData.website || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.site-personal.ro"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.website ? (
                <a 
                  href={safeFormData.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />
          </div>
        </div>
        
        {/* Social Media Links - Full width section */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className={`font-semibold text-gray-700 mb-4 flex items-center ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-share-alt mr-2 text-blue-600"></i>
            Social Media
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormInput
              label="Facebook"
              name="facebook"
              value={safeFormData.facebook || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.facebook.com/..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.facebook ? (
                <a 
                  href={safeFormData.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />
            
            <FormInput
              label="Instagram"
              name="instagram"
              value={safeFormData.instagram || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.instagram.com/..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.instagram ? (
                <a 
                  href={safeFormData.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />
            
            <FormInput
              label="Twitter"
              name="twitter"
              value={safeFormData.twitter || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://twitter.com/..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              
              append={safeFormData.twitter ? (
                <a 
                  href={safeFormData.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExternalLinksTab;
