import React, { useState } from 'react';
import { StandardCard, StandardAlert } from '../components/common';
import SearchForm from '../components/SearchForm';
import apiAdapter from '../services/apiAdapter';

const SearchTestPage = () => {
  const [searchResults, setSearchResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const testQueries = [
    {
      query: "stefan",
      category: "persons",
      description: "Search for 'stefan' (without diacritics) in persons"
    },
    {
      query: "Ștefan",
      category: "persons",
      description: "Search for 'Ștefan' (with diacritics) in persons"
    },
    {
      query: "teatrul",
      category: "institutions",
      description: "Search for 'teatrul' (without diacritics) in institutions"
    },
    {
      query: "Teatrul",
      category: "institutions",
      description: "Search for 'Teatrul' (with diacritics) in institutions"
    },
    {
      query: "padurea",
      category: "works",
      description: "Search for 'padurea' (without diacritics) in works"
    },
    {
      query: "Pădurea",
      category: "works",
      description: "Search for 'Pădurea' (with diacritics) in works"
    }
  ];

  const runTest = async (testQuery) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log(`🔍 Testing search for "${testQuery.query}" in ${testQuery.category}`);
      
      let results = {};
      
      if (testQuery.category === 'persons') {
        results.persons = await apiAdapter.getPersons({ name: testQuery.query, limit: 10 });
      } else if (testQuery.category === 'institutions') {
        results.institutions = await apiAdapter.getInstitutions({ name: testQuery.query, limit: 10 });
      } else if (testQuery.category === 'works') {
        results.works = await apiAdapter.getWorks({ title: testQuery.query, limit: 10 });
      }
      
      setSearchResults({
        query: testQuery.query,
        category: testQuery.category,
        description: testQuery.description,
        results: results
      });
      
      console.log('✅ Search results:', results);
      
    } catch (err) {
      setError(`Error testing search: ${err.message}`);
      console.error('❌ Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const renderResults = () => {
    if (!searchResults) return null;

    const { query, category, description, results } = searchResults;
    const categoryData = results[category]?.data || [];
    
    return (
      <StandardCard>
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-2">Test Results</h3>
          <p className="text-sm text-gray-600 mb-4">{description}</p>
          
          <div className="mb-4">
            <div className="text-sm">
              <strong>Query:</strong> "{query}" | <strong>Category:</strong> {category} | <strong>Results:</strong> {categoryData.length}
            </div>
          </div>
          
          {categoryData.length > 0 ? (
            <div className="space-y-2">
              {categoryData.map((item, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded">
                  {category === 'persons' && (
                    <div>
                      <strong>{item.firstName} {item.lastName}</strong>
                      {item.qualification && <span className="text-sm text-gray-600"> - {item.qualification}</span>}
                    </div>
                  )}
                  {category === 'institutions' && (
                    <div>
                      <strong>{item.name}</strong>
                      {item.city && <span className="text-sm text-gray-600"> - {item.city}</span>}
                    </div>
                  )}
                  {category === 'works' && (
                    <div>
                      <strong>{item.name_ro || item.title}</strong>
                      {item.authors_names && <span className="text-sm text-gray-600"> - {item.authors_names}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <i className="fas fa-search text-4xl mb-4"></i>
              <p>No results found for "{query}"</p>
            </div>
          )}
        </div>
      </StandardCard>
    );
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Search Diacritics Test</h1>
        <p className="text-gray-600">Test the search functionality with Romanian diacritics</p>
      </div>

      {error && (
        <StandardAlert type="error" message={error} />
      )}

      {/* Test Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {testQueries.map((testQuery, index) => (
          <StandardCard key={index}>
            <div className="p-4">
              <h3 className="font-semibold mb-2">Test {index + 1}</h3>
              <p className="text-sm text-gray-600 mb-4">{testQuery.description}</p>
              <button
                onClick={() => runTest(testQuery)}
                disabled={loading}
                className={`w-full px-4 py-2 rounded-md font-medium transition-colors ${
                  loading
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    Testing...
                  </div>
                ) : (
                  `Test "${testQuery.query}" in ${testQuery.category}`
                )}
              </button>
            </div>
          </StandardCard>
        ))}
      </div>

      {/* Results Display */}
      {renderResults()}

      {/* Manual Search Test */}
      <StandardCard>
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">Manual Search Test</h3>
          <p className="text-sm text-gray-600 mb-4">
            Try searching manually with diacritics to see if they work correctly
          </p>
          <SearchForm />
        </div>
      </StandardCard>

      {/* Diacritics Examples */}
      <StandardCard>
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">Romanian Diacritics Examples</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-2">Common Names with Diacritics:</h4>
              <ul className="text-sm space-y-1">
                <li>Ștefan → stefan</li>
                <li>Gheorghe → gheorghe</li>
                <li>Mănuțiu → manutiu</li>
                <li>Petrică → petrica</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Common Words with Diacritics:</h4>
              <ul className="text-sm space-y-1">
                <li>Teatrul → teatrul</li>
                <li>Națională → nationala</li>
                <li>Închisoare → inchisoare</li>
                <li>Întâlnire → intalnire</li>
              </ul>
            </div>
          </div>
        </div>
      </StandardCard>
    </div>
  );
};

export default SearchTestPage;