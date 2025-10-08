// Test useDesignSettings hook manually
import React, { useState, useEffect } from 'react';
import { useDesignSettings } from '../../hooks/useDesignSettings';

const DebugDesignSettings = () => {
  const { useSeparatePages, loading } = useDesignSettings();
  const [manualTest, setManualTest] = useState(null);

  useEffect(() => {
    // Manual API test
    const testApi = async () => {
      try {
        const response = await fetch('/api/homepage/settings');
        const data = await response.json();
        setManualTest(data);
        console.log('Manual API test:', data);
      } catch (error) {
        console.error('Manual API test failed:', error);
      }
    };
    testApi();
  }, []);

  return (
    <div style={{ 
      position: 'fixed', 
      top: '10px', 
      right: '10px', 
      background: 'white', 
      border: '2px solid red', 
      padding: '10px',
      zIndex: 9999
    }}>
      <h3>Debug Design Settings</h3>
      <p>Hook useSeparatePages: <strong>{String(useSeparatePages)}</strong></p>
      <p>Hook loading: <strong>{String(loading)}</strong></p>
      <p>Manual API test: <strong>{manualTest ? String(manualTest.data?.use_separate_pages) : 'Loading...'}</strong></p>
    </div>
  );
};

export default DebugDesignSettings;
