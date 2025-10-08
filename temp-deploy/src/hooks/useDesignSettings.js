import { useState, useEffect } from 'react';
import homepageService from '../services/homepageService';

/**
 * Hook pentru a determina dacă să folosim pagini separate sau modal-uri
 * pentru editarea entităților
 */
export const useDesignSettings = () => {
  const [useSeparatePages, setUseSeparatePages] = useState(true);
  const [loading, setLoading] = useState(true);useEffect(() => {
    const loadSettings = async () => {      try {
        console.log('🔧 useDesignSettings: Loading settings directly from API...');
        
        // Make direct API call to avoid service layer issues
        const response = await fetch('/api/homepage/settings');
        const data = await response.json();
        
        console.log('🔧 useDesignSettings: Direct API response:', data);
        console.log('🔧 useDesignSettings: use_separate_pages RAW value:', data.data?.use_separate_pages);
        console.log('🔧 useDesignSettings: use_separate_pages TYPE:', typeof data.data?.use_separate_pages);
        
        if (data.success && data.data) {
          const finalValue = data.data.use_separate_pages ?? true;
          console.log('🔧 useDesignSettings: Final computed value:', finalValue);
          setUseSeparatePages(finalValue);
          console.log('🔧 useDesignSettings: Set useSeparatePages to:', finalValue);
        } else {
          console.log('🔧 useDesignSettings: API response invalid, using default');
          setUseSeparatePages(true);
        }
      } catch (error) {
        console.error('🔧 useDesignSettings: Error loading design settings:', error);
        setUseSeparatePages(true); // fallback to separate pages
      } finally {
        setLoading(false);
      }
    };

    loadSettings();

    // Listen for changes in homepage settings
    const handleSettingsChange = (newSettings) => {
      if (newSettings && typeof newSettings.use_separate_pages === 'boolean') {
        setUseSeparatePages(newSettings.use_separate_pages);
      }
    };

    homepageService.addListener(handleSettingsChange);

    return () => {
      homepageService.removeListener(handleSettingsChange);
    };
  }, []);

  return {
    useSeparatePages,
    loading,
    shouldUseSeparatePages: () => useSeparatePages
  };
};
