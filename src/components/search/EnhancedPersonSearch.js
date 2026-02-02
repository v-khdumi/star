import React, { useState, useEffect, useCallback, useMemo } from 'react';
import apiClient from '../../services/apiClient';
import { debounce } from 'lodash';

const EnhancedPersonSearch = ({ 
  onPersonSelect, 
  placeholder = 'Caută persoane cu variante nume...', 
  className = '',
  showVariants = true,
  maxResults = 10 
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showResults, setShowResults] = useState(false);
  // Debounced search function
  const performSearch = useCallback(async (searchQuery) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setShowResults(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get('/integrated/search/persons', {
        params: { 
          q: searchQuery.trim(),
          limit: maxResults,
          include_variants: showVariants
        }
      });      if (response.data.success) {
        setResults(response.data.data || []);
        setShowResults(true);
        console.log(`🔍 Enhanced search found ${response.data.data?.length || 0} persons with variants`);
      } else {
        // Nu afișa eroare dacă nu sunt rezultate
        setResults([]);
        setShowResults(false);
        console.log(`ℹ️ No search results for "${searchQuery}"`);
      }
    } catch (err) {
      console.error('Enhanced person search error:', err);
      // Nu afișa eroare pentru 404 sau lipsă de date
      if (err.response?.status === 404 || err.response?.status === 500) {
        setResults([]);
        setShowResults(false);
        console.log(`ℹ️ Search not available for "${searchQuery}"`);
      } else {
        setError('Eroare la căutarea persoanelor');
        setResults([]);
      }
    } finally {
      setLoading(false);
    }
  }, [maxResults, showVariants]);  const debouncedSearch = useMemo(
    () => debounce((searchQuery) => {
      performSearch(searchQuery);
    }, 300),
    [performSearch]
  );

  useEffect(() => {
    debouncedSearch(query);
    return () => {
      debouncedSearch.cancel();
    };
  }, [query, debouncedSearch]);

  const handleInputChange = (e) => {
    setQuery(e.target.value);
  };

  const handlePersonSelect = (person) => {
    if (onPersonSelect) {
      onPersonSelect(person);
    }
    setQuery('');
    setResults([]);
    setShowResults(false);
  };

  const handleClickOutside = (e) => {
    if (!e.target.closest('.enhanced-search-container')) {
      setShowResults(false);
    }
  };

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const highlightMatch = (text, query) => {
    if (!query || !text) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? 
        <mark key={index} className="bg-yellow-200 px-1 rounded">{part}</mark> : 
        part
    );
  };

  return (
    <div className={`enhanced-search-container relative ${className}`}>
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          placeholder={placeholder}
          className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm hover:border-gray-400 transition-colors"
          onFocus={() => query && setShowResults(true)}
        />
        
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
          {loading ? (
            <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
          ) : (
            <i className="fas fa-search text-gray-400"></i>
          )}
        </div>
      </div>

      {/* Search Results Dropdown */}
      {showResults && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto">
          {error && (
            <div className="p-3 text-sm text-red-600 border-b">
              <i className="fas fa-exclamation-triangle mr-2"></i>
              {error}
            </div>
          )}

          {!error && results.length === 0 && !loading && query && (
            <div className="p-4 text-center text-gray-500">
              <i className="fas fa-search text-gray-300 text-lg mb-2"></i>
              <p className="text-sm">Nu s-au găsit persoane pentru "{query}"</p>
              {showVariants && (
                <p className="text-xs text-gray-400 mt-1">
                  Căutarea include și variantele de nume
                </p>
              )}
            </div>
          )}

          {results.map((person, index) => (
            <div
              key={person.id || index}
              onClick={() => handlePersonSelect(person)}
              className="p-3 hover:bg-indigo-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-user text-indigo-600 text-sm"></i>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-gray-900 truncate">
                      {highlightMatch(`${person.first_name || ''} ${person.last_name || ''}`.trim(), query)}
                    </h4>
                    {person.main_person && (
                      <span className="inline-block px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                        Principal
                      </span>
                    )}
                  </div>
                  
                  {person.profession && (
                    <p className="text-xs text-gray-600 mt-1">
                      <i className="fas fa-briefcase mr-1"></i>
                      {person.profession}
                    </p>
                  )}

                  {person.birth_year && (
                    <p className="text-xs text-gray-500 mt-1">
                      <i className="fas fa-calendar mr-1"></i>
                      Născ. {person.birth_year}
                    </p>
                  )}

                  {/* Show matching variants */}
                  {showVariants && person.matching_variants && person.matching_variants.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <p className="text-xs text-gray-500 mb-1">
                        <i className="fas fa-tags mr-1"></i>
                        Variante găsite:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {person.matching_variants.slice(0, 3).map((variant, i) => (
                          <span
                            key={i}
                            className="inline-block px-2 py-0.5 text-xs bg-blue-50 text-blue-700 rounded border"
                          >
                            {highlightMatch(`${variant.first_name || ''} ${variant.last_name || ''}`.trim(), query)}
                          </span>
                        ))}
                        {person.matching_variants.length > 3 && (
                          <span className="text-xs text-gray-500">
                            +{person.matching_variants.length - 3} altele
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Performance count if available */}
                  {person.performance_count > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      <i className="fas fa-theater-masks mr-1"></i>
                      {person.performance_count} reprezentații
                    </p>
                  )}
                </div>

                <div className="flex items-center text-gray-400">
                  <i className="fas fa-chevron-right text-xs"></i>
                </div>
              </div>
            </div>
          ))}

          {/* Search statistics */}
          {results.length > 0 && (
            <div className="p-2 bg-gray-50 border-t text-center">
              <p className="text-xs text-gray-500">
                {results.length} {results.length === 1 ? 'rezultat găsit' : 'rezultate găsite'}
                {showVariants && ' (includ variante nume)'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EnhancedPersonSearch;
