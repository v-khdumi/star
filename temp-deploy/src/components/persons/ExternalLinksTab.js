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
    ...formData
  };return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        
        {/* Two-column layout for external links */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">            <FormInput
              label="Wikipedia"
              name="wikipedia_url"
              value={safeFormData.wikipedia_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://ro.wikipedia.org/wiki/Nume_Prenume"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              append={safeFormData.wikipedia_url ? (
                <a 
                  href={formatWikipediaUrl(safeFormData.wikipedia_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  →
                </a>
              ) : null}
            />            <FormInput
              label="IMDb"
              name="imdb_url"
              value={safeFormData.imdb_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.imdb.com/name/nm..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              append={safeFormData.imdb_url ? (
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
          </div>
          
          <div className="space-y-4">            <FormInput
              label="Cinemagia"
              name="cinemagia_url"
              value={safeFormData.cinemagia_url || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.cinemagia.ro/actori/..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}              append={safeFormData.cinemagia_url ? (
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
              compact={true}              append={safeFormData.digital_library_url ? (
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExternalLinksTab;
