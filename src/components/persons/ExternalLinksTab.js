import React from 'react';
import FormInput from '../form/FormInput';

const ExternalLinksTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  formatWikipediaUrl = (url) => url, 
  formatImdbUrl = (url) => url, 
  formatCinemagiaUrl = (url) => url 
}) => {
  // Ensure formData has the required properties
  const safeFormData = {
    wikipediaUrl: '',
    imdbUrl: '',
    cinemagiaProfil: '',
    ...formData
  };

  return (
    <div className="space-y-3 bg-gray-50 rounded-lg p-4">
      <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
        <i className="fas fa-link text-gray-500"></i>
        Linkuri externe
      </h3>
      
      <div className="grid grid-cols-1 gap-3">
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0 w-8 text-center">
            <i className="fab fa-wikipedia-w text-lg"></i>
          </div>
          <div className="flex-1">
            <FormInput
              label="Wikipedia"
              name="wikipediaUrl"
              value={safeFormData.wikipediaUrl || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://ro.wikipedia.org/wiki/Nume_Prenume"
              append={safeFormData.wikipediaUrl ? (
                <a 
                  href={formatWikipediaUrl(safeFormData.wikipediaUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  <i className="fas fa-external-link-alt text-xs"></i>
                </a>
              ) : null}
              compact={true}
              hideLabel={true}
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0 w-8 text-center">
            <i className="fab fa-imdb text-lg text-yellow-500"></i>
          </div>
          <div className="flex-1">
            <FormInput
              label="IMDb"
              name="imdbUrl"
              value={safeFormData.imdbUrl || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.imdb.com/name/nm0000000/"
              append={safeFormData.imdbUrl ? (
                <a 
                  href={formatImdbUrl(safeFormData.imdbUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  <i className="fas fa-external-link-alt text-xs"></i>
                </a>
              ) : null}
              compact={true}
              hideLabel={true}
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0 w-8 text-center">
            <i className="fas fa-film text-lg text-red-500"></i>
          </div>
          <div className="flex-1">
            <FormInput
              label="Cinemagia"
              name="cinemagiaProfil"
              value={safeFormData.cinemagiaProfil || ''}
              onChange={handleChange}
              type="url"
              placeholder="https://www.cinemagia.ro/actor/nume-prenume-000000/"
              append={safeFormData.cinemagiaProfil ? (
                <a 
                  href={formatCinemagiaUrl(safeFormData.cinemagiaProfil)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border-l rounded-r flex items-center"
                >
                  <i className="fas fa-external-link-alt text-xs"></i>
                </a>
              ) : null}
              compact={true}
              hideLabel={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExternalLinksTab;
