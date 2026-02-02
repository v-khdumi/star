import React, { useState } from 'react';
import apiClient from '../../services/apiClient';

/**
 * ProductionWorkManager - Component pentru gestionarea lucrării (piesei) asociate unui spectacol
 * Permite căutarea și asocierea unei lucrări cu o producție
 */
const ProductionWorkManager = ({ productionId, work, onWorkUpdated }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Search for works
  const handleSearch = async (term) => {
    setSearchTerm(term);
    if (term.length < 2) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.get(`/works/search?q=${encodeURIComponent(term)}`);
      const results = response.data?.data || response.data || [];
      setSearchResults(Array.isArray(results) ? results : []);
    } catch (error) {
      console.error('Error searching works:', error);
      setSearchResults([]);
    }
    setLoading(false);
  };

  // Select a work
  const handleSelectWork = async (selectedWork) => {
    try {
      // Update the production's work_id
      await apiClient.put(`/entities/productions/${productionId}`, {
        work_id: selectedWork.id
      });
      
      onWorkUpdated(selectedWork);
      setSearchTerm('');
      setSearchResults([]);
      setIsSearching(false);
    } catch (error) {
      console.error('Error linking work to production:', error);
      alert('Eroare la asocierea lucrării cu spectacolul.');
    }
  };

  // Remove work association
  const handleRemoveWork = async () => {
    if (!window.confirm('Sigur doriți să eliminați asocierea cu această lucrare?')) return;
    
    try {
      await apiClient.put(`/entities/productions/${productionId}`, {
        work_id: null
      });
      
      onWorkUpdated(null);
    } catch (error) {
      console.error('Error removing work association:', error);
      alert('Eroare la eliminarea asocierii.');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-purple-50 to-white">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          <i className="fas fa-book text-purple-500 mr-2"></i>
          Lucrarea (Piesa)
        </h3>
      </div>
      <div className="p-5">
        {/* Current associated work */}
        {work ? (
          <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-100 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <i className="fas fa-book text-purple-600"></i>
              </div>
              <div>
                <p className="font-medium text-purple-900">
                  {work.title || work.name_ro || work.name_original || 'Lucrare'}
                </p>
                {work.author && (
                  <p className="text-sm text-purple-600">de {work.author}</p>
                )}
                {work.genre && (
                  <p className="text-xs text-purple-500">{work.genre}</p>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsSearching(true)}
                className="px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-md hover:bg-purple-200 transition-colors"
              >
                <i className="fas fa-exchange-alt mr-1"></i>
                Schimbă
              </button>
              <button
                onClick={handleRemoveWork}
                className="px-3 py-1.5 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
              >
                <i className="fas fa-times mr-1"></i>
                Elimină
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 bg-gray-50 rounded-lg mb-4">
            <i className="fas fa-book text-gray-300 text-3xl mb-2"></i>
            <p className="text-gray-500 text-sm">Nicio lucrare asociată</p>
            <button
              onClick={() => setIsSearching(true)}
              className="mt-2 px-4 py-2 text-sm bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
            >
              <i className="fas fa-plus mr-1"></i>
              Adaugă lucrare
            </button>
          </div>
        )}

        {/* Search section */}
        {(isSearching || !work) && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Caută lucrare după titlu..."
                  className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
              </div>
              {isSearching && work && (
                <button
                  onClick={() => {
                    setIsSearching(false);
                    setSearchTerm('');
                    setSearchResults([]);
                  }}
                  className="px-3 py-2 text-gray-600 hover:text-gray-800"
                >
                  <i className="fas fa-times"></i>
                </button>
              )}
            </div>

            {/* Loading indicator */}
            {loading && (
              <div className="text-center py-3">
                <i className="fas fa-spinner fa-spin text-purple-500"></i>
                <span className="ml-2 text-gray-500">Se caută...</span>
              </div>
            )}

            {/* Search results */}
            {searchResults.length > 0 && (
              <div className="border border-gray-200 rounded-md max-h-60 overflow-y-auto">
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    onClick={() => handleSelectWork(result)}
                    className="p-3 hover:bg-purple-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
                  >
                    <p className="font-medium text-gray-800">
                      {result.title || result.name_ro || result.name_original}
                    </p>
                    <div className="flex gap-3 text-xs text-gray-500 mt-1">
                      {result.author && <span>de {result.author}</span>}
                      {result.genre && <span>• {result.genre}</span>}
                      {result.year_written && <span>• {result.year_written}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* No results message */}
            {searchTerm.length >= 2 && !loading && searchResults.length === 0 && (
              <p className="text-center text-gray-500 text-sm py-3">
                Nu s-au găsit lucrări pentru "{searchTerm}"
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductionWorkManager;