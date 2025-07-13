import { useState, useEffect, useCallback } from 'react';
import aiSettingsService from '../services/aiSettingsService';

/**
 * Custom hook to check if AI is enabled
 * @returns {Object} { aiEnabled: boolean, loading: boolean, refreshAIStatus: function }
 */
export const useAIEnabled = () => {
  const [aiEnabled, setAiEnabled] = useState(true); // Default to true
  const [loading, setLoading] = useState(true);
  
  // Check AI status from backend
  const checkAIStatus = useCallback(async () => {
    try {
      setLoading(true);
      const enabled = await aiSettingsService.isAIEnabled();
      setAiEnabled(enabled);
      console.log('🤖 AI status checked:', enabled);
    } catch (error) {
      console.error('❌ Error checking AI status:', error);
      // Default to true if check fails
      setAiEnabled(true);
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
    checkAIStatus();
  }, [checkAIStatus]);
  
  // Subscribe to AI settings changes
  useEffect(() => {
    const handleAISettingsChange = (newValue) => {
      console.log('🔄 AI settings changed:', newValue);
      if (newValue !== null) {
        setAiEnabled(newValue);
      } else {
        // Refresh needed
        checkAIStatus();
      }
    };
    
    aiSettingsService.addListener(handleAISettingsChange);
    
    return () => {
      aiSettingsService.removeListener(handleAISettingsChange);
    };
  }, [checkAIStatus]);
    return {
    aiEnabled,
    loading,
    refreshAIStatus: checkAIStatus
  };
};

export default useAIEnabled;
