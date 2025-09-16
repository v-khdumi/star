import { useState, useEffect } from 'react';
import homepageService from '../services/homepageService';

/**
 * Hook pentru a determina dacă să folosim pagini separate sau modal-uri
 * pentru editarea entităților
 */
export const useDesignSettings = () => {
  const [useSeparatePages, setUseSeparatePages] = useState(false);
  const [loading, setLoading] = useState(true);  useEffect(() => {
    const loadSettings = async () => {
      try {
        // Check if user has admin token first
        const token = localStorage.getItem('token');
        let settings;
        
        console.log('🔧 useDesignSettings: Loading settings, has token:', !!token);
        
        if (token) {
          // Try to get admin settings first for real-time updates
          try {
            settings = await homepageService.getAdminSettings();
            console.log('🔧 useDesignSettings: Admin settings loaded:', settings);
          } catch (adminError) {
            // Fall back to public settings if admin fails
            console.log('🔧 useDesignSettings: Admin settings failed, falling back to public:', adminError.message);
            settings = await homepageService.getSettings();
          }
        } else {
          // Use public settings if no token
          settings = await homepageService.getSettings();
        }
        
        console.log('🔧 useDesignSettings: Final settings:', settings);
        console.log('🔧 useDesignSettings: use_separate_pages value:', settings.use_separate_pages);
        
        setUseSeparatePages(settings.use_separate_pages || false);
        console.log('🔧 useDesignSettings: Set useSeparatePages to:', settings.use_separate_pages || false);
      } catch (error) {
        console.error('🔧 useDesignSettings: Error loading design settings:', error);
        setUseSeparatePages(false); // fallback to modals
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
