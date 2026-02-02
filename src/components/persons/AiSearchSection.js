import React, { useState, useEffect } from 'react';
import aiSettingsService from '../../services/aiSettingsService';

const AiSearchSection = ({ 
  aiSearchQuery, 
  setAiSearchQuery, 
  isAiSearching, 
  handleAiSearch, 
  handleClearAiData, 
  aiSearchResults, 
  formData, 
  errors 
}) => {
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check AI search availability on component mount
  useEffect(() => {
    const checkSearchEnabled = async () => {
      try {
        setLoading(true);
        const enabled = await aiSettingsService.isSearchEnabled();
        setSearchEnabled(enabled);
        console.log('🔍 AI Search status checked:', enabled);
      } catch (error) {
        console.error('❌ Error checking AI Search status:', error);
        setSearchEnabled(false);
      } finally {
        setLoading(false);
      }
    };

    checkSearchEnabled();

    // Listen for AI settings changes
    const handleSearchSettingsChange = () => {
      checkSearchEnabled();
    };

    aiSettingsService.addListener(handleSearchSettingsChange);

    return () => {
      aiSettingsService.removeListener(handleSearchSettingsChange);
    };
  }, []);

  // Don't render the component if AI search is disabled or still loading
  if (loading || !searchEnabled) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100 mb-6 flex-shrink-0">
      <div className="flex items-center gap-2 mb-2">
        <i className="fas fa-robot text-blue-600"></i>
        <span className="text-sm font-medium text-blue-700">Căutare inteligentă</span>
      </div>
      <div className="flex gap-2">
        <input
          type="text" 
          value={aiSearchQuery}
          onChange={(e) => setAiSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (!isAiSearching && aiSearchQuery.trim()) {
                handleAiSearch();
              }
            } else if (e.key === 'Escape') {
              setAiSearchQuery('');
            }
          }}
          placeholder="Introduceți numele persoanei..." 
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm shadow-sm hover:border-gray-400 transition-colors"
          disabled={isAiSearching}
          autoComplete="off"
        />
        <button 
          type="button"
          onClick={handleAiSearch}
          disabled={isAiSearching || !aiSearchQuery.trim()}
          className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1"
          title="Căutare cu inteligență artificială"
        >
          {isAiSearching ? (
            <>
              <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Caută</span>
            </>
          ) : (
            <>
              <i className="fas fa-search text-xs"></i>
              <span>Caută</span>
            </>
          )}
        </button>
        
        {/* Clear AI data button */}
        {(aiSearchResults || Object.values(formData).some(val => 
          typeof val === 'string' ? val.trim() !== '' : false
        )) && (
          <button 
            type="button"
            onClick={handleClearAiData}
            className="px-2 py-1.5 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-xs flex items-center gap-1"
            title="Șterge datele completate de AI"
          >
            <i className="fas fa-eraser text-xs"></i>
            <span>Șterge AI</span>
          </button>
        )}
      </div>
      <p className="text-xs text-gray-600 mt-2">
        Introdu numele persoanei pentru a căuta automat informații despre aceasta folosind AI.
      </p>
      
      {errors.aiSearch && (
        <div className="mt-2 text-red-600 text-sm flex items-center gap-2">
          <i className="fas fa-exclamation-circle"></i>
          <span>{errors.aiSearch}</span>
        </div>
      )}
      
      {aiSearchResults && !isAiSearching && (
        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-2 text-green-700 font-medium mb-1">
            <i className="fas fa-check-circle"></i>
            <span>Informații găsite și completate</span>
          </div>
          <div className="text-sm text-gray-600">
            <p>S-au găsit informații despre "{aiSearchResults.firstName || aiSearchQuery} {aiSearchResults.lastName || ''}" și s-au completat automat în formular.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiSearchSection;
