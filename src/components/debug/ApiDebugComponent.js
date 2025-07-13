import React, { useState, useEffect } from 'react';
import apiClient from '../services/apiClient';

const ApiDebugComponent = () => {
  const [debugInfo, setDebugInfo] = useState({
    baseURL: '',
    status: 'loading',
    response: null,
    error: null,
    apiClientConfig: null
  });

  useEffect(() => {
    const testConnection = async () => {
      try {
        console.log('🔧 API Debug: Starting connection test...');
        
        // Get API client configuration
        const config = {
          baseURL: apiClient.defaults.baseURL,
          timeout: apiClient.defaults.timeout,
          headers: apiClient.defaults.headers
        };
        
        setDebugInfo(prev => ({ 
          ...prev, 
          baseURL: config.baseURL,
          apiClientConfig: config,
          status: 'testing'
        }));

        // Test the productions endpoint
        const response = await apiClient.get('/directus-extension-core-crud/productions?page=1&limit=3');
        
        console.log('🔧 API Debug: Success!', response);
        
        setDebugInfo(prev => ({
          ...prev,
          status: 'success',
          response: {
            status: response.status,
            statusText: response.statusText,
            dataLength: response.data?.data?.length || 0,
            total: response.data?.pagination?.total || 0,
            firstItem: response.data?.data?.[0] || null
          }
        }));
        
      } catch (error) {
        console.error('🔧 API Debug: Error!', error);
        
        setDebugInfo(prev => ({
          ...prev,
          status: 'error',
          error: {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            url: error.config?.url,
            method: error.config?.method
          }
        }));
      }
    };

    testConnection();
  }, []);

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 m-4">
      <h3 className="text-lg font-bold text-yellow-800 mb-3">🔧 API Debug Information</h3>
      
      <div className="space-y-2 text-sm">
        <div><strong>Base URL:</strong> {debugInfo.baseURL || 'Not set'}</div>
        <div><strong>Status:</strong> <span className={`font-medium ${
          debugInfo.status === 'success' ? 'text-green-600' : 
          debugInfo.status === 'error' ? 'text-red-600' : 'text-yellow-600'
        }`}>{debugInfo.status}</span></div>
        
        {debugInfo.apiClientConfig && (
          <div>
            <strong>API Config:</strong>
            <pre className="bg-gray-100 p-2 mt-1 rounded text-xs overflow-auto">
              {JSON.stringify(debugInfo.apiClientConfig, null, 2)}
            </pre>
          </div>
        )}
        
        {debugInfo.response && (
          <div>
            <strong>Response:</strong>
            <pre className="bg-green-100 p-2 mt-1 rounded text-xs overflow-auto">
              {JSON.stringify(debugInfo.response, null, 2)}
            </pre>
          </div>
        )}
        
        {debugInfo.error && (
          <div>
            <strong>Error:</strong>
            <pre className="bg-red-100 p-2 mt-1 rounded text-xs overflow-auto">
              {JSON.stringify(debugInfo.error, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApiDebugComponent;
