// Hook for checking AI feature availability
import { useState, useEffect, useCallback } from 'react';
import aiSettingsService from '../services/aiSettingsService';

export const useAIAvailability = (feature = 'general') => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const checkAvailability = useCallback(async () => {
    try {
      setIsLoading(true);
      let enabled;
      
      switch (feature) {
        case 'chat':
          enabled = await aiSettingsService.isChatEnabled();
          break;
        case 'page':
          enabled = await aiSettingsService.isPageEnabled();
          break;
        case 'search':
          enabled = await aiSettingsService.isSearchEnabled();
          break;
        default:
          enabled = await aiSettingsService.isAIEnabled();
          break;
      }
      
      setIsEnabled(enabled);
      console.log(`🤖 AI ${feature} availability checked:`, enabled);
    } catch (error) {
      console.error(`❌ Error checking AI ${feature} availability:`, error);
      setIsEnabled(true); // Default to true on error
    } finally {
      setIsLoading(false);
    }
  }, [feature]);

  useEffect(() => {
    checkAvailability();

    // Listen for cache changes
    const handleCacheChange = () => {
      console.log(`🔄 AI ${feature} cache changed, rechecking...`);
      checkAvailability();
    };

    aiSettingsService.addListener(handleCacheChange);

    return () => {
      aiSettingsService.removeListener(handleCacheChange);
    };
  }, [checkAvailability, feature]);

  return { isEnabled, isLoading, refresh: checkAvailability };
};

export default useAIAvailability;
