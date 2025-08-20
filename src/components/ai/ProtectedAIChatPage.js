import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import AiChatPage from '../../pages/AiChatPage';
import aiSettingsService from '../../services/aiSettingsService';

/**
 * Protected wrapper for AiChatPage that redirects to home if AI page is disabled
 */
const ProtectedAIChatPage = () => {
  const [pageEnabled, setPageEnabled] = useState(null); // null = loading
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkPageEnabled = async () => {
      try {
        setLoading(true);
        const enabled = await aiSettingsService.isPageEnabled();
        setPageEnabled(enabled);
        console.log('🔒 Protected AI Page check:', enabled);
      } catch (error) {
        console.error('❌ Error checking AI Page status in protected route:', error);
        setPageEnabled(false);
      } finally {
        setLoading(false);
      }
    };

    checkPageEnabled();

    // Listen for AI settings changes
    const handlePageSettingsChange = () => {
      checkPageEnabled();
    };

    aiSettingsService.addListener(handlePageSettingsChange);

    return () => {
      aiSettingsService.removeListener(handlePageSettingsChange);
    };
  }, []);

  // Show loading while checking
  if (loading || pageEnabled === null) {
    return null; // Could also show a loading spinner
  }

  // Redirect to home if AI page is disabled
  if (!pageEnabled) {
    return <Navigate to="/" replace />;
  }

  // Render the AI chat page if enabled
  return <AiChatPage />;
};

export default ProtectedAIChatPage;
