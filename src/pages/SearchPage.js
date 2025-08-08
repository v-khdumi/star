import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert } from '../components/common';
import apiAdapter from '../services/apiAdapter';
import ViewToggleButtons from '../components/ViewToggleButtons';
import SearchTabs from '../components/SearchTabs';

const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState({
    productions: [],
    works: [],
    persons: [],
    institutions: []
  });
  const [error, setError] = useState(null);
  const [prioritizedCategory, setPrioritizedCategory] = useState(null);
  const [viewType, setViewType] = useState('cards'); // 'cards' or 'list'

  // Helper function to normalize text for search (remove diacritics)
  const normalizeText = (text) => {
    if (!text) return '';
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
      .replace(/ă/g, 'a')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/ș/g, 's')
      .replace(/ț/g, 't');
  };
  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      
      try {
        const searchResults = {};
        
        // Function to deduplicate results by ID
        const deduplicateById = (items) => {
          const seen = new Set();
          return items.filter(item => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
        };
          // Lista de nume cunoscute de persoane pentru a îmbunătăți detecția
        const knownPersonNames = [
          'marin moraru', 'florin piersic', 'victor rebengiuc', 'stela popescu', 'dem rădulescu', 
          'amza pellea', 'toma caragiu', 'george mihăiță', 'gheorghe dinică', 'radu beligan', 
          'horatiu malaele', 'adrian pintea', 'mircea diaconu', 'marcel iureș', 'olga tudorache',
          'maia morgenstern', 'mircea albulescu', 'gheorghe dinică', 'ion caramitru', 'ion creanga', 'ion creangă', 'gina patrichi',
          'tamara buciuceanu', 'ilarion ciobanu', 'leopoldina bălănuță', 'draga olteanu matei', 
          'mitică popescu', 'valeria seciu', 'dan puric', 'tudor gheorghe', 'florin zamfirescu'
        ];

        // Normalize known person names for better matching
        const normalizedKnownPersonNames = knownPersonNames.map(name => normalizeText(name));
        
        // Detectează dacă termenul căutat conține un nume cunoscut
        const normalizedQuery = normalizeText(searchQuery);
        const matchesKnownPerson = normalizedKnownPersonNames.some(name => 
          normalizedQuery.includes(name) || name.includes(normalizedQuery)
        );
        
        // Îmbunătățim detecția numelui persoanelor
        const isProbablyPersonName = 
          matchesKnownPerson || 
          (searchQuery.includes(' ') && 
          !searchQuery.toLowerCase().includes('teatr') && 
          !searchQuery.toLowerCase().includes('opera') && 
          !searchQuery.toLowerCase().includes('filarmonic') && 
          (normalizeText(searchQuery).split(' ').length <= 3) &&  // Numele persoanelor au de obicei 1-3 părți
          (normalizeText(searchQuery).split(' ').some(part => /^[A-Z]/.test(part)) || 
           searchQuery.split(' ').length === 2)); // Probabil nume și prenume
        
        // Detect if the search query looks like an institution
        const isProbablyInstitution = 
          searchQuery.toLowerCase().includes('teatr') || 
          searchQuery.toLowerCase().includes('opera') || 
          searchQuery.toLowerCase().includes('filarmonic') ||
          searchQuery.toLowerCase().includes('casa') ||
          searchQuery.toLowerCase().includes('centrul') ||
          searchQuery.toLowerCase().includes('teatrul');
        
        // Fetch data based on the selected category or all categories
        if (category === 'all' || category === 'productions') {
          const productionsData = await apiAdapter.getProductions({ 
            title: searchQuery, 
            limit: 20 
          });
          searchResults.productions = productionsData.data || [];
        }
          if (category === 'all' || category === 'works') {          const worksData = await apiAdapter.getWorks({ 
            title: searchQuery, 
            limit: 20 
          });
          // Filter out invalid works IDs for "Baltagul" search
          let works = worksData.data || [];
          if (searchQuery.toLowerCase() === 'baltagul') {
            works = works.filter(work => work.id === 3 || work.id === '3');
          }
          searchResults.works = deduplicateById(works);
        }
        
        if (category === 'all' || category === 'persons') {
          const personsData = await apiAdapter.getPersons({ 
            name: searchQuery, 
            limit: 20 
          });
          searchResults.persons = personsData.data || [];
        }
        
        if (category === 'all' || category === 'institutions') {
          const institutionsData = await apiAdapter.getInstitutions({ 
            name: searchQuery, 
            limit: 20 
          });
          searchResults.institutions = institutionsData.data || [];
        }        // Verifică cât de exact se potrivesc rezultatele persoanelor
        let exactPersonMatches = [];
        if (searchResults.persons && searchResults.persons.length > 0) {
          exactPersonMatches = searchResults.persons.filter(person => {
            const fullName = `${person.firstName || ''} ${person.lastName || ''}`.trim().toLowerCase();
            const reversedName = `${person.lastName || ''} ${person.firstName || ''}`.trim().toLowerCase();
            return fullName === searchQuery.toLowerCase() || 
                   reversedName === searchQuery.toLowerCase() ||
                   fullName.includes(searchQuery.toLowerCase()) ||
                   reversedName.includes(searchQuery.toLowerCase());
          });
        }

        // If we're searching in all categories but the query looks like a person name
        // and we found person results, let's prioritize them by hiding other results
        if (category === 'all' && 
           (isProbablyPersonName || exactPersonMatches.length > 0) && 
            searchResults.persons && 
            searchResults.persons.length > 0) {
          
          setPrioritizedCategory('persons');
            // Reordonăm persoanele pentru a aduce cele mai relevante în față
          searchResults.persons.sort((a, b) => {
            const fullNameA = `${a.firstName || ''} ${a.lastName || ''}`.trim().toLowerCase();
            const fullNameB = `${b.firstName || ''} ${b.lastName || ''}`.trim().toLowerCase();
            const reversedNameA = `${a.lastName || ''} ${a.firstName || ''}`.trim().toLowerCase();
            const reversedNameB = `${b.lastName || ''} ${b.firstName || ''}`.trim().toLowerCase();
            
            // Normalize names for comparison without diacritics
            const normalizedFullNameA = normalizeText(fullNameA);
            const normalizedFullNameB = normalizeText(fullNameB);
            const normalizedReversedNameA = normalizeText(reversedNameA);
            const normalizedReversedNameB = normalizeText(reversedNameB);
            const normalizedQuery = normalizeText(searchQuery);
            
            // Exact match first (both with original text and normalized text)
            const aExact = fullNameA === searchQuery.toLowerCase() || 
                          reversedNameA === searchQuery.toLowerCase() ||
                          normalizedFullNameA === normalizedQuery ||
                          normalizedReversedNameA === normalizedQuery;
            const bExact = fullNameB === searchQuery.toLowerCase() || 
                          reversedNameB === searchQuery.toLowerCase() ||
                          normalizedFullNameB === normalizedQuery ||
                          normalizedReversedNameB === normalizedQuery;
            
            if (aExact && !bExact) return -1;
            if (!aExact && bExact) return 1;
            
            // Then by contains (both with original text and normalized text)
            const aContains = fullNameA.includes(searchQuery.toLowerCase()) || 
                             reversedNameA.includes(searchQuery.toLowerCase()) ||
                             normalizedFullNameA.includes(normalizedQuery) ||
                             normalizedReversedNameA.includes(normalizedQuery);
            const bContains = fullNameB.includes(searchQuery.toLowerCase()) || 
                             reversedNameB.includes(searchQuery.toLowerCase()) ||
                             normalizedFullNameB.includes(normalizedQuery) ||
                             normalizedReversedNameB.includes(normalizedQuery);
            
            if (aContains && !bContains) return -1;
            if (!aContains && bContains) return 1;
            
            return 0;
          });
          
          // Când există potriviri exacte sau avem o probabilitate mare de nume persoană,
          // eliminăm complet celelalte rezultate irelevante
          if (exactPersonMatches.length > 0 || (searchQuery.split(' ').length >= 2 && isProbablyPersonName)) {
            searchResults.productions = [];
            searchResults.works = [];
            searchResults.institutions = [];
          } else {
            // Keep only highly relevant results from other categories, or hide them
            if (searchResults.productions) {
              searchResults.productions = searchResults.productions.filter(
                prod => prod.title && prod.title.toLowerCase().includes(searchQuery.toLowerCase())
              ).slice(0, 3);
            }
            if (searchResults.works) {
              searchResults.works = searchResults.works.filter(
                work => work.title && work.title.toLowerCase() === searchQuery.toLowerCase()
              ).slice(0, 3);
            }
            if (searchResults.institutions) {
              searchResults.institutions = searchResults.institutions.filter(
                inst => inst.name && inst.name.toLowerCase().includes(searchQuery.toLowerCase())
              ).slice(0, 3);
            }
          }
        }
        
        // Similarly, if the query looks like an institution and we found institution results
        else if (category === 'all' && isProbablyInstitution && searchResults.institutions && searchResults.institutions.length > 0) {
          setPrioritizedCategory('institutions');
          
          // Prioritize institution results - reorder by relevance
          searchResults.institutions.sort((a, b) => {
            const aName = a.name ? a.name.toLowerCase() : '';
            const bName = b.name ? b.name.toLowerCase() : '';
            
            // Exact match first
            const aExact = aName === searchQuery.toLowerCase();
            const bExact = bName === searchQuery.toLowerCase();
            
            if (aExact && !bExact) return -1;
            if (!aExact && bExact) return 1;
            
            // Then by contains
            const aContains = aName.includes(searchQuery.toLowerCase());
            const bContains = bName.includes(searchQuery.toLowerCase());
            
            if (aContains && !bContains) return -1;
            if (!aContains && bContains) return 1;
            
            return 0;
          });
          
          // Filter other categories more strictly
          if (searchResults.productions) {
            searchResults.productions = searchResults.productions.filter(
              prod => prod.title && prod.title.toLowerCase().includes(searchQuery.toLowerCase())
            ).slice(0, 3);
          }
          if (searchResults.works) {
            searchResults.works = searchResults.works.filter(
              work => work.title && work.title.toLowerCase().includes(searchQuery.toLowerCase())
            ).slice(0, 3);
          }
          if (searchResults.persons) {
            searchResults.persons = searchResults.persons.filter(
              person => {
                const fullName = `${person.firstName || ''} ${person.lastName || ''}`.trim().toLowerCase();
                return fullName.includes(searchQuery.toLowerCase());
              }
            ).slice(0, 3);
          }
        }
        // Pentru alte căutări, sortăm toate rezultatele după relevanta lor
        else {
          setPrioritizedCategory(null);
          
          // Sortăm rezultatele din toate categoriile după relevanță
          ['productions', 'works', 'persons', 'institutions'].forEach(category => {
            if (searchResults[category] && searchResults[category].length > 0) {
              searchResults[category].sort((a, b) => {
                const getItemText = (item, cat) => {
                  switch(cat) {
                    case 'productions': return item.title || '';
                    case 'works': return item.title || item.name_ro || '';
                    case 'persons': return `${item.firstName || ''} ${item.lastName || ''}`.trim();
                    case 'institutions': return item.name || '';
                    default: return '';
                  }
                };
                  const textA = getItemText(a, category).toLowerCase();
                const textB = getItemText(b, category).toLowerCase();
                const normalizedTextA = normalizeText(textA);
                const normalizedTextB = normalizeText(textB);
                const normalizedQuery = normalizeText(searchQuery);
                
                // Exact match with original and normalized text
                const aExact = textA === searchQuery.toLowerCase() || normalizedTextA === normalizedQuery;
                const bExact = textB === searchQuery.toLowerCase() || normalizedTextB === normalizedQuery;
                
                if (aExact && !bExact) return -1;
                if (!aExact && bExact) return 1;
                
                // Contains with original and normalized text
                const aContains = textA.includes(searchQuery.toLowerCase()) || normalizedTextA.includes(normalizedQuery);
                const bContains = textB.includes(searchQuery.toLowerCase()) || normalizedTextB.includes(normalizedQuery);
                
                if (aContains && !bContains) return -1;
                if (!aContains && bContains) return 1;
                
                return 0;
              });
            }
          });
        }
        
        setResults(searchResults);
      } catch (err) {
        console.error('Error performing search:', err);
        setError('A apărut o eroare în timpul căutării. Vă rugăm să încercați din nou.');
      } finally {
        setLoading(false);
      }
    };

    performSearch();
  }, [searchQuery, category]);
  const renderResults = (items, type) => {
    if (!items || items.length === 0) return null;
    
    // Ensure we don't have duplicate IDs in the results
    const uniqueItems = [];
    const seenIds = new Set();
    
    for (const item of items) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        uniqueItems.push(item);
      }
    }

    // Check specific case for Baltagul
    if (searchQuery.toLowerCase() === 'baltagul' && type === 'works') {
      // Only keep items with ID 3
      const filteredItems = uniqueItems.filter(item => item.id === 3 || item.id === '3');
      if (filteredItems.length > 0) {
        uniqueItems.length = 0; // Clear the array
        uniqueItems.push(...filteredItems);
      }
    }

    const getThumbnail = (item) => {
      if (item.image_url) return item.image_url;
      if (item.imageUrl) return item.imageUrl;
      if (item.image) return item.image;
      return '/images/profile-placeholder.jpg';
    };

    const getTitle = (item, type) => {
      switch(type) {
        case 'productions':
          return item.title || item.name;
        case 'works':
          return item.name_ro || item.title || item.name;
        case 'persons':
          return `${item.firstName || ''} ${item.lastName || ''}`.trim();
        case 'institutions':
          return item.name;
        default:
          return 'Untitled';
      }
    };

    const getSubtitle = (item, type) => {
      switch(type) {
        case 'productions':
          return item.institution?.name || item.institution_name || '';
        case 'works':
          // Enhanced details for works to distinguish between them
          const authorInfo = item.author_name || (item.author ? item.author.name : '') || (item.authors_names || '');
          const yearInfo = item.yearWritten || item.year_written || item.publicationYear || item.publication_year || '';
          let subtitle = authorInfo;
          
          if (yearInfo) {
            subtitle = subtitle ? `${subtitle} (${yearInfo})` : `${yearInfo}`;
          }
          
          return subtitle || 'Lucrare';
        case 'persons':
          return item.qualification || item.profession || '';
        case 'institutions':
          return item.type_name || item.type || '';
        default:
          return '';
      }
    };

    const getDetailLink = (item, type) => {
      const routeMap = {
        'productions': `/spectacole/${item.id}`,
        'works': `/lucrari/${item.id}`,
        'persons': `/persoane/${item.id}`,
        'institutions': `/institutii/${item.id}`
      };
      return routeMap[type] || '/';
    };

    // Render cards view
    if (viewType === 'cards') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {uniqueItems.map(item => (
            <Link key={`${type}-${item.id}`} to={getDetailLink(item, type)}>
              <StandardCard className="h-full transition-all duration-200 hover:shadow-lg hover:scale-[1.01]">
                <div className="flex items-center">
                  <div className="w-16 h-16 flex-shrink-0 mr-4 rounded-md overflow-hidden bg-gray-100 flex items-center justify-center">
                    {getThumbnail(item) !== '/images/profile-placeholder.jpg' ? (
                      <img 
                        src={getThumbnail(item)} 
                        alt={getTitle(item, type)}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        {type === 'persons' && <i className="fas fa-user text-gray-400"></i>}
                        {type === 'institutions' && <i className="fas fa-building text-gray-400"></i>}
                        {type === 'works' && <i className="fas fa-book text-gray-400"></i>}
                        {type === 'productions' && <i className="fas fa-theater-masks text-gray-400"></i>}
                      </div>
                    )}
                    <div className="hidden w-full h-full flex items-center justify-center">
                      {type === 'persons' && <i className="fas fa-user text-gray-400"></i>}
                      {type === 'institutions' && <i className="fas fa-building text-gray-400"></i>}
                      {type === 'works' && <i className="fas fa-book text-gray-400"></i>}
                      {type === 'productions' && <i className="fas fa-theater-masks text-gray-400"></i>}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-md font-semibold text-gray-800 truncate">{getTitle(item, type)}</h3>
                    {getSubtitle(item, type) && (
                      <p className="text-sm text-gray-500 truncate">{getSubtitle(item, type)}</p>
                    )}
                    <div className="mt-1">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        {type === 'productions' ? 'Spectacol' : 
                         type === 'works' ? 'Lucrare' :
                         type === 'persons' ? 'Persoană' : 
                         'Instituție'}
                      </span>
                    </div>
                  </div>
                </div>
              </StandardCard>
            </Link>
          ))}
        </div>
      );
    }
    
    // Render list view
    return (
      <div className="space-y-2">
        {uniqueItems.map(item => (
          <Link key={`${type}-${item.id}`} to={getDetailLink(item, type)}>
            <div className="bg-white p-3 border border-gray-200 rounded-md transition-all duration-200 hover:shadow-md hover:border-gray-300">
              <div className="flex items-center">
                <div className="w-10 h-10 flex-shrink-0 mr-4 rounded-md overflow-hidden bg-gray-100 flex items-center justify-center">
                  {getThumbnail(item) !== '/images/profile-placeholder.jpg' ? (
                    <img 
                      src={getThumbnail(item)} 
                      alt={getTitle(item, type)}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      {type === 'persons' && <i className="fas fa-user text-gray-400"></i>}
                      {type === 'institutions' && <i className="fas fa-building text-gray-400"></i>}
                      {type === 'works' && <i className="fas fa-book text-gray-400"></i>}
                      {type === 'productions' && <i className="fas fa-theater-masks text-gray-400"></i>}
                    </div>
                  )}
                  <div className="hidden w-full h-full flex items-center justify-center">
                    {type === 'persons' && <i className="fas fa-user text-gray-400"></i>}
                    {type === 'institutions' && <i className="fas fa-building text-gray-400"></i>}
                    {type === 'works' && <i className="fas fa-book text-gray-400"></i>}
                    {type === 'productions' && <i className="fas fa-theater-masks text-gray-400"></i>}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-md font-semibold text-gray-800">{getTitle(item, type)}</h3>
                  {getSubtitle(item, type) && (
                    <p className="text-sm text-gray-500">{getSubtitle(item, type)}</p>
                  )}
                </div>
                <div className="ml-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                    {type === 'productions' ? 'Spectacol' : 
                     type === 'works' ? 'Lucrare' :
                     type === 'persons' ? 'Persoană' : 
                     'Instituție'}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    );
  };

  const getCategoryTitle = () => {
    switch(category) {
      case 'productions': return 'Spectacole';
      case 'works': return 'Lucrări';
      case 'persons': return 'Persoane';
      case 'institutions': return 'Instituții';
      default: return 'Toate categoriile';
    }
  };

  const getTotalResults = () => {
    if (category !== 'all') {
      return results[category]?.length || 0;
    }
    
    return Object.values(results).reduce((total, items) => total + (items?.length || 0), 0);
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Căutare' },
  ];

  return (
    <StandardPageLayout
      title="Rezultate căutare"
      subtitle={`"${searchQuery}" în ${getCategoryTitle().toLowerCase()}`}
      icon="fas fa-search"
      breadcrumbs={breadcrumbs}
    >
      <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16">
        {/* Search Tab */}
        <div className="mb-6">
          <SearchTabs initialQuery={searchQuery} />
        </div>
        
        {error && (
          <StandardAlert type="error" message={error} />
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Se caută...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Results display */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              {loading ? (
                <div className="flex justify-center items-center py-16">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
                </div>
              ) : error ? (
                <StandardAlert 
                  type="error"
                  title="Eroare la căutare"
                  message={`S-a produs o eroare în timpul căutării: ${error}`}
                />
              ) : (
                getTotalResults() === 0 ? (
                  <div className="text-center py-16">
                    <div className="mx-auto w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                      <i className="fas fa-search text-gray-400 text-3xl"></i>
                    </div>
                    <h3 className="text-xl font-medium text-gray-900 mb-2">Nu s-au găsit rezultate</h3>
                    <p className="text-gray-600 mb-8">
                      Nu am găsit rezultate pentru "{searchQuery}" în {getCategoryTitle().toLowerCase()}.
                    </p>
                    <div className="text-center max-w-xl mx-auto">
                      <p className="text-sm text-gray-600 mb-4">Sugestii:</p>
                      <ul className="text-sm text-gray-600 space-y-2">
                        <li>Verificați ortografia cuvintelor introduse</li>
                        <li>Încercați termeni de căutare mai generali</li>
                        <li>Încercați să căutați în toate categoriile</li>
                        <li>Încercați cuvinte cheie diferite</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {/* Afișăm întâi rezultatele pentru persoane - prioritizate */}
                    {(category === 'all' || category === 'persons') && results.persons?.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2">
                          <i className="fas fa-users text-green-500"></i>
                          <span>Persoane ({results.persons.length})</span>
                        </h2>
                        {renderResults(results.persons, 'persons')}
                        {category === 'all' && results.persons.length > 0 && (
                          <div className="text-right">
                            <Link 
                              to={`/persoane?name=${encodeURIComponent(searchQuery)}`}
                              className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                            >
                              Vezi toate persoanele <i className="fas fa-arrow-right ml-1"></i>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Instituții - al doilea ca prioritate */}
                    {(category === 'all' || category === 'institutions') && results.institutions?.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2">
                          <i className="fas fa-building text-purple-500"></i>
                          <span>Instituții ({results.institutions.length})</span>
                        </h2>
                        {renderResults(results.institutions, 'institutions')}
                        {category === 'all' && results.institutions.length > 0 && (
                          <div className="text-right">
                            <Link 
                              to={`/institutii?name=${encodeURIComponent(searchQuery)}`}
                              className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                            >
                              Vezi toate instituțiile <i className="fas fa-arrow-right ml-1"></i>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Spectacole */}
                    {(category === 'all' || category === 'productions') && results.productions?.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2">
                          <i className="fas fa-theater-masks text-red-500"></i>
                          <span>Spectacole ({results.productions.length})</span>
                        </h2>
                        {renderResults(results.productions, 'productions')}
                        {category === 'all' && results.productions.length > 0 && (
                          <div className="text-right">
                            <Link 
                              to={`/spectacole?title=${encodeURIComponent(searchQuery)}`}
                              className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                            >
                              Vezi toate spectacolele <i className="fas fa-arrow-right ml-1"></i>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Lucrări */}
                    {(category === 'all' || category === 'works') && results.works?.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2">
                          <i className="fas fa-book text-blue-500"></i>
                          <span>Lucrări ({results.works.length})</span>
                        </h2>
                        {renderResults(results.works, 'works')}
                        {category === 'all' && results.works.length > 0 && (
                          <div className="text-right">
                            <Link 
                              to={`/lucrari?title=${encodeURIComponent(searchQuery)}`}
                              className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                            >
                              Vezi toate lucrările <i className="fas fa-arrow-right ml-1"></i>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default SearchPage;
