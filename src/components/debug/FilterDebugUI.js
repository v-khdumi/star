import React, { useState, useEffect } from 'react';
import apiAdapter from '../../services/apiAdapter';
import apiClient from '../../services/apiClient';

const FilterDebugUI = ({ pageName = 'Unknown' }) => {
  const [debugData, setDebugData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const testFilters = async () => {
      setLoading(true);
      console.log(`🔍 [${pageName}] Starting filter debug test...`);
      
      const results = {};
      
      try {
        // Test direct API calls
        console.log(`🔍 [${pageName}] Testing direct API calls...`);
        
        // Test institutions
        try {
          const instResponse = await apiClient.get('/filter-options/institutions');
          results.institutions = {
            success: true,
            apiClient: instResponse.data,
            count: {
              cities: instResponse.data?.data?.cities?.length || 0,
              types: instResponse.data?.data?.types?.length || 0,
              countries: instResponse.data?.data?.countries?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Institutions API success:`, results.institutions.count);
        } catch (err) {
          results.institutions = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Institutions API failed:`, err);
        }

        // Test productions
        try {
          const prodResponse = await apiClient.get('/filter-options/productions');
          results.productions = {
            success: true,
            apiClient: prodResponse.data,
            count: {
              genres: prodResponse.data?.data?.genres?.length || 0,
              types: prodResponse.data?.data?.types?.length || 0,
              cities: prodResponse.data?.data?.cities?.length || 0,
              institutions: prodResponse.data?.data?.institutions?.length || 0,
              years: prodResponse.data?.data?.years?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Productions API success:`, results.productions.count);
        } catch (err) {
          results.productions = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Productions API failed:`, err);
        }        // Test persons
        try {
          const persResponse = await apiClient.get('/filter-options/persons');
          results.persons = {
            success: true,
            apiClient: persResponse.data,
            count: {
              professions: persResponse.data?.data?.professions?.length || 0,
              countries: persResponse.data?.data?.countries?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Persons API success:`, results.persons.count);
        } catch (err) {
          results.persons = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Persons API failed:`, err);
        }

        // Test works
        try {
          const worksResponse = await apiClient.get('/filter-options/works');
          results.works = {
            success: true,
            apiClient: worksResponse.data,
            count: {
              genres: worksResponse.data?.data?.genres?.length || 0,
              languages: worksResponse.data?.data?.languages?.length || 0,
              publication_places: worksResponse.data?.data?.publication_places?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Works API success:`, results.works.count);
        } catch (err) {
          results.works = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Works API failed:`, err);
        }

        // Test apiAdapter calls
        console.log(`🔍 [${pageName}] Testing apiAdapter calls...`);
        
        try {
          const adapterInst = await apiAdapter.getInstitutionFilterOptions();
          results.institutionsAdapter = {
            success: adapterInst.success,
            data: adapterInst.data,
            count: {
              cities: adapterInst.data?.cities?.length || 0,
              types: adapterInst.data?.types?.length || 0,
              countries: adapterInst.data?.countries?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Institutions Adapter success:`, results.institutionsAdapter.count);
        } catch (err) {
          results.institutionsAdapter = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Institutions Adapter failed:`, err);
        }        try {
          const adapterProd = await apiAdapter.getProductionFilterOptions();
          results.productionsAdapter = {
            success: adapterProd.success,
            data: adapterProd.data,
            count: {
              genres: adapterProd.data?.genres?.length || 0,
              types: adapterProd.data?.types?.length || 0,
              cities: adapterProd.data?.cities?.length || 0,
              institutions: adapterProd.data?.institutions?.length || 0,
              years: adapterProd.data?.years?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Productions Adapter success:`, results.productionsAdapter.count);
        } catch (err) {
          results.productionsAdapter = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Productions Adapter failed:`, err);
        }

        try {
          const adapterPers = await apiAdapter.getPersonFilterOptions();
          results.personsAdapter = {
            success: adapterPers.success,
            data: adapterPers.data,
            count: {
              professions: adapterPers.data?.professions?.length || 0,
              countries: adapterPers.data?.countries?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Persons Adapter success:`, results.personsAdapter.count);
        } catch (err) {
          results.personsAdapter = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Persons Adapter failed:`, err);
        }

        try {
          const adapterWorks = await apiAdapter.getWorkFilterOptions();
          results.worksAdapter = {
            success: adapterWorks.success,
            data: adapterWorks.data,
            count: {
              genres: adapterWorks.data?.genres?.length || 0,
              languages: adapterWorks.data?.languages?.length || 0,
              publication_places: adapterWorks.data?.publication_places?.length || 0
            }
          };
          console.log(`✅ [${pageName}] Works Adapter success:`, results.worksAdapter.count);
        } catch (err) {
          results.worksAdapter = { success: false, error: err.message };
          console.error(`❌ [${pageName}] Works Adapter failed:`, err);
        }

        setDebugData(results);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    testFilters();
  }, [pageName]);

  if (loading) {
    return (
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-4">
        <div className="flex items-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
          <span className="text-blue-800 font-medium">🔍 [{pageName}] Testing API calls...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-4">
      <h3 className="text-lg font-bold text-yellow-800 mb-3">
        🧪 [{pageName}] Filter API Debug Results
      </h3>
      
      {error && (
        <div className="bg-red-100 border border-red-300 p-2 rounded mb-3">
          <span className="text-red-700">❌ Error: {error}</span>
        </div>
      )}      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Institutions Results */}
        <div className="bg-white border border-gray-200 p-3 rounded">
          <h4 className="font-semibold text-gray-800 mb-2">🏛️ Institutions</h4>
          
          {debugData.institutions?.success ? (
            <div className="text-sm">
              <div className="text-green-600 font-medium">✅ Direct API Success</div>
              <div>Cities: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.institutions.count.cities}</span></div>
              <div>Types: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.institutions.count.types}</span></div>
              <div>Countries: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.institutions.count.countries}</span></div>
            </div>
          ) : (
            <div className="text-red-600 text-sm">❌ API Failed: {debugData.institutions?.error}</div>
          )}

          {debugData.institutionsAdapter?.success ? (
            <div className="text-sm mt-2 pt-2 border-t">
              <div className="text-green-600 font-medium">✅ Adapter Success</div>
              <div>Cities: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.institutionsAdapter.count.cities}</span></div>
              <div>Types: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.institutionsAdapter.count.types}</span></div>
              <div>Countries: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.institutionsAdapter.count.countries}</span></div>
            </div>
          ) : (
            <div className="text-red-600 text-sm mt-2 pt-2 border-t">❌ Adapter Failed: {debugData.institutionsAdapter?.error}</div>
          )}
        </div>

        {/* Productions Results */}
        <div className="bg-white border border-gray-200 p-3 rounded">
          <h4 className="font-semibold text-gray-800 mb-2">🎭 Productions</h4>
          
          {debugData.productions?.success ? (
            <div className="text-sm">
              <div className="text-green-600 font-medium">✅ Direct API Success</div>
              <div>Genres: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productions.count.genres}</span></div>
              <div>Types: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productions.count.types}</span></div>
              <div>Cities: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productions.count.cities}</span></div>
              <div>Institutions: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productions.count.institutions}</span></div>
              <div>Years: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productions.count.years}</span></div>
            </div>
          ) : (
            <div className="text-red-600 text-sm">❌ API Failed: {debugData.productions?.error}</div>
          )}

          {debugData.productionsAdapter?.success ? (
            <div className="text-sm mt-2 pt-2 border-t">
              <div className="text-green-600 font-medium">✅ Adapter Success</div>
              <div>Genres: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productionsAdapter.count.genres}</span></div>
              <div>Types: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productionsAdapter.count.types}</span></div>
              <div>Cities: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productionsAdapter.count.cities}</span></div>
              <div>Institutions: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productionsAdapter.count.institutions}</span></div>
              <div>Years: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.productionsAdapter.count.years}</span></div>
            </div>          ) : (
            <div className="text-red-600 text-sm mt-2 pt-2 border-t">❌ Adapter Failed: {debugData.productionsAdapter?.error}</div>
          )}
        </div>

        {/* Persons Results */}
        <div className="bg-white border border-gray-200 p-3 rounded">
          <h4 className="font-semibold text-gray-800 mb-2">👥 Persons</h4>
          
          {debugData.persons?.success ? (
            <div className="text-sm">
              <div className="text-green-600 font-medium">✅ Direct API Success</div>
              <div>Professions: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.persons.count.professions}</span></div>
              <div>Countries: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.persons.count.countries}</span></div>
            </div>
          ) : (
            <div className="text-red-600 text-sm">❌ API Failed: {debugData.persons?.error}</div>
          )}

          {debugData.personsAdapter?.success ? (
            <div className="text-sm mt-2 pt-2 border-t">
              <div className="text-green-600 font-medium">✅ Adapter Success</div>
              <div>Professions: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.personsAdapter.count.professions}</span></div>
              <div>Countries: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.personsAdapter.count.countries}</span></div>
            </div>
          ) : (
            <div className="text-red-600 text-sm mt-2 pt-2 border-t">❌ Adapter Failed: {debugData.personsAdapter?.error}</div>
          )}
        </div>

        {/* Works Results */}
        <div className="bg-white border border-gray-200 p-3 rounded">
          <h4 className="font-semibold text-gray-800 mb-2">📚 Works</h4>
          
          {debugData.works?.success ? (
            <div className="text-sm">
              <div className="text-green-600 font-medium">✅ Direct API Success</div>
              <div>Genres: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.works.count.genres}</span></div>
              <div>Languages: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.works.count.languages}</span></div>
              <div>Pub. Places: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.works.count.publication_places}</span></div>
            </div>
          ) : (
            <div className="text-red-600 text-sm">❌ API Failed: {debugData.works?.error}</div>
          )}

          {debugData.worksAdapter?.success ? (
            <div className="text-sm mt-2 pt-2 border-t">
              <div className="text-green-600 font-medium">✅ Adapter Success</div>
              <div>Genres: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.worksAdapter.count.genres}</span></div>
              <div>Languages: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.worksAdapter.count.languages}</span></div>
              <div>Pub. Places: <span className="font-mono bg-gray-100 px-1 rounded">{debugData.worksAdapter.count.publication_places}</span></div>
            </div>
          ) : (
            <div className="text-red-600 text-sm mt-2 pt-2 border-t">❌ Adapter Failed: {debugData.worksAdapter?.error}</div>
          )}
        </div>
      </div>{/* Show actual data samples */}
      {debugData.productions?.success && (
        <div className="mt-4 bg-green-50 border border-green-200 p-3 rounded">
          <h4 className="font-semibold text-green-800 mb-2">📊 Complete Real Data from DB:</h4>
          <div className="text-xs space-y-1">
            {debugData.productions.apiClient?.data?.types && (
              <div>
                <span className="font-medium">Types:</span> 
                <span className="font-mono ml-2">{debugData.productions.apiClient.data.types.join(', ')}</span>
              </div>
            )}
            {debugData.productions.apiClient?.data?.cities && (
              <div>
                <span className="font-medium">Cities:</span> 
                <span className="font-mono ml-2">{debugData.productions.apiClient.data.cities.join(', ')}</span>
              </div>
            )}
            {debugData.productions.apiClient?.data?.institutions && (
              <div>
                <span className="font-medium">Institutions:</span> 
                <span className="font-mono ml-2">{debugData.productions.apiClient.data.institutions.join(', ')}</span>
              </div>
            )}
            {debugData.productions.apiClient?.data?.genres && (
              <div>
                <span className="font-medium">Genres:</span> 
                <span className="font-mono ml-2">{debugData.productions.apiClient.data.genres.join(', ')}</span>
              </div>
            )}
            {debugData.productions.apiClient?.data?.years && (
              <div>
                <span className="font-medium">Years:</span> 
                <span className="font-mono ml-2">{debugData.productions.apiClient.data.years.join(', ')}</span>
              </div>
            )}          </div>
        </div>
      )}

      {/* Show institutions data samples */}
      {debugData.institutions?.success && (
        <div className="mt-4 bg-blue-50 border border-blue-200 p-3 rounded">
          <h4 className="font-semibold text-blue-800 mb-2">🏛️ Complete Institutions Data from DB:</h4>
          <div className="text-xs space-y-1">
            {debugData.institutions.apiClient?.data?.cities && (
              <div>
                <span className="font-medium">Cities:</span> 
                <span className="font-mono ml-2">{debugData.institutions.apiClient.data.cities.join(', ')}</span>
              </div>
            )}
            {debugData.institutions.apiClient?.data?.types && (
              <div>
                <span className="font-medium">Types:</span> 
                <span className="font-mono ml-2">{debugData.institutions.apiClient.data.types.join(', ')}</span>
              </div>
            )}
            {debugData.institutions.apiClient?.data?.countries && (
              <div>
                <span className="font-medium">Countries:</span> 
                <span className="font-mono ml-2">{debugData.institutions.apiClient.data.countries.join(', ')}</span>
              </div>
            )}          </div>
        </div>
      )}

      {/* Show persons data samples */}
      {debugData.persons?.success && (
        <div className="mt-4 bg-purple-50 border border-purple-200 p-3 rounded">
          <h4 className="font-semibold text-purple-800 mb-2">👥 Complete Persons Data from DB:</h4>
          <div className="text-xs space-y-1">
            {debugData.persons.apiClient?.data?.professions && (
              <div>
                <span className="font-medium">Professions:</span> 
                <span className="font-mono ml-2">{debugData.persons.apiClient.data.professions.join(', ')}</span>
              </div>
            )}
            {debugData.persons.apiClient?.data?.countries && (
              <div>
                <span className="font-medium">Countries:</span> 
                <span className="font-mono ml-2">{debugData.persons.apiClient.data.countries.join(', ')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Show works data samples */}
      {debugData.works?.success && (
        <div className="mt-4 bg-orange-50 border border-orange-200 p-3 rounded">
          <h4 className="font-semibold text-orange-800 mb-2">📚 Complete Works Data from DB:</h4>
          <div className="text-xs space-y-1">
            {debugData.works.apiClient?.data?.genres && (
              <div>
                <span className="font-medium">Genres:</span> 
                <span className="font-mono ml-2">{debugData.works.apiClient.data.genres.join(', ')}</span>
              </div>
            )}
            {debugData.works.apiClient?.data?.languages && (
              <div>
                <span className="font-medium">Languages:</span> 
                <span className="font-mono ml-2">{debugData.works.apiClient.data.languages.join(', ')}</span>
              </div>
            )}
            {debugData.works.apiClient?.data?.publication_places && (
              <div>
                <span className="font-medium">Publication Places:</span> 
                <span className="font-mono ml-2">{debugData.works.apiClient.data.publication_places.join(', ')}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FilterDebugUI;
