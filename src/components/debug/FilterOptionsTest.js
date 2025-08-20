import React, { useEffect, useState } from 'react';
import apiAdapter from '../../services/apiAdapter';
import apiClient from '../../services/apiClient';

function FilterOptionsTest() {
  const [results, setResults] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testAllEndpoints = async () => {
      console.log('🧪 FilterOptionsTest: Starting comprehensive API test...');
      
      const testResults = {};
      const testErrors = {};

      // Test 1: Direct API client call to productions endpoint
      try {
        console.log('🧪 Test 1: Direct apiClient call to /filter-options/productions');
        const directResponse = await apiClient.get('/filter-options/productions');
        console.log('🧪 Direct API response:', directResponse.data);
        testResults.directProductions = {
          success: true,
          data: directResponse.data,
          url: apiClient.defaults.baseURL + '/filter-options/productions'
        };
      } catch (error) {
        console.error('🧪 Direct API call failed:', error);
        testErrors.directProductions = error.message;
      }

      // Test 2: ApiAdapter call to productions filter options
      try {
        console.log('🧪 Test 2: ApiAdapter.getProductionFilterOptions()');
        const adapterResponse = await apiAdapter.getProductionFilterOptions();
        console.log('🧪 Adapter API response:', adapterResponse);
        testResults.adapterProductions = {
          success: true,
          data: adapterResponse,
        };
      } catch (error) {
        console.error('🧪 Adapter call failed:', error);
        testErrors.adapterProductions = error.message;
      }

      // Test 3: Direct API client call to institutions endpoint
      try {
        console.log('🧪 Test 3: Direct apiClient call to /filter-options/institutions');
        const directInstResponse = await apiClient.get('/filter-options/institutions');
        console.log('🧪 Direct institutions API response:', directInstResponse.data);
        testResults.directInstitutions = {
          success: true,
          data: directInstResponse.data,
          url: apiClient.defaults.baseURL + '/filter-options/institutions'
        };
      } catch (error) {
        console.error('🧪 Direct institutions API call failed:', error);
        testErrors.directInstitutions = error.message;
      }

      // Test 4: ApiAdapter call to institutions filter options
      try {
        console.log('🧪 Test 4: ApiAdapter.getInstitutionFilterOptions()');
        const adapterInstResponse = await apiAdapter.getInstitutionFilterOptions();
        console.log('🧪 Adapter institutions API response:', adapterInstResponse);
        testResults.adapterInstitutions = {
          success: true,
          data: adapterInstResponse,
        };
      } catch (error) {
        console.error('🧪 Adapter institutions call failed:', error);
        testErrors.adapterInstitutions = error.message;
      }

      // Test 5: Base URL check
      console.log('🧪 Test 5: API Client configuration');
      testResults.configuration = {
        baseURL: apiClient.defaults.baseURL,
        environment: process.env.NODE_ENV,
        explicitApiUrl: process.env.REACT_APP_API_URL,
        timeout: apiClient.defaults.timeout
      };

      setResults(testResults);
      setErrors(testErrors);
      setLoading(false);
      
      console.log('🧪 FilterOptionsTest: All tests completed');
      console.log('🧪 Results:', testResults);
      console.log('🧪 Errors:', testErrors);
    };

    testAllEndpoints();
  }, []);

  if (loading) {
    return (
      <div style={{ 
        padding: '20px', 
        border: '3px solid blue', 
        margin: '20px', 
        backgroundColor: '#f0f8ff' 
      }}>
        <h2>🧪 Filter Options API Test - Loading...</h2>
        <p>Testing API endpoints...</p>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '20px', 
      border: '3px solid green', 
      margin: '20px', 
      backgroundColor: '#f0fff0' 
    }}>
      <h2>🧪 Filter Options API Test Results</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <h3>Configuration</h3>
        <pre style={{ fontSize: '12px', backgroundColor: '#eee', padding: '10px' }}>
          {JSON.stringify(results.configuration, null, 2)}
        </pre>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Test 1: Direct Productions Call</h3>
        {results.directProductions ? (
          <div>
            <p style={{ color: 'green' }}>✅ Success</p>
            <p><strong>URL:</strong> {results.directProductions.url}</p>
            <pre style={{ fontSize: '12px', backgroundColor: '#eee', padding: '10px', maxHeight: '200px', overflow: 'auto' }}>
              {JSON.stringify(results.directProductions.data, null, 2)}
            </pre>
          </div>
        ) : (
          <p style={{ color: 'red' }}>❌ Failed: {errors.directProductions}</p>
        )}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Test 2: Adapter Productions Call</h3>
        {results.adapterProductions ? (
          <div>
            <p style={{ color: 'green' }}>✅ Success</p>
            <pre style={{ fontSize: '12px', backgroundColor: '#eee', padding: '10px', maxHeight: '200px', overflow: 'auto' }}>
              {JSON.stringify(results.adapterProductions.data, null, 2)}
            </pre>
          </div>
        ) : (
          <p style={{ color: 'red' }}>❌ Failed: {errors.adapterProductions}</p>
        )}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Test 3: Direct Institutions Call</h3>
        {results.directInstitutions ? (
          <div>
            <p style={{ color: 'green' }}>✅ Success</p>
            <p><strong>URL:</strong> {results.directInstitutions.url}</p>
            <pre style={{ fontSize: '12px', backgroundColor: '#eee', padding: '10px', maxHeight: '200px', overflow: 'auto' }}>
              {JSON.stringify(results.directInstitutions.data, null, 2)}
            </pre>
          </div>
        ) : (
          <p style={{ color: 'red' }}>❌ Failed: {errors.directInstitutions}</p>
        )}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Test 4: Adapter Institutions Call</h3>
        {results.adapterInstitutions ? (
          <div>
            <p style={{ color: 'green' }}>✅ Success</p>
            <pre style={{ fontSize: '12px', backgroundColor: '#eee', padding: '10px', maxHeight: '200px', overflow: 'auto' }}>
              {JSON.stringify(results.adapterInstitutions.data, null, 2)}
            </pre>
          </div>
        ) : (
          <p style={{ color: 'red' }}>❌ Failed: {errors.adapterInstitutions}</p>
        )}
      </div>

      {Object.keys(errors).length > 0 && (
        <div style={{ backgroundColor: '#fee', padding: '10px', borderRadius: '5px' }}>
          <h3 style={{ color: 'red' }}>Errors:</h3>
          <pre style={{ fontSize: '12px' }}>
            {JSON.stringify(errors, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default FilterOptionsTest;
