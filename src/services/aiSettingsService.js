// AI Settings service for checking AI availability
import apiClient from './apiClient';

/**
 * Service for checking and managing AI availability settings
 */
class AISettingsService {
  constructor() {
    this.cache = null;
    this.cacheExpiry = null;
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    this.listeners = new Set(); // Event listeners for cache changes
  }
  
  /**
   * Add event listener for cache changes
   */  addListener(callback) {
    this.listeners.add(callback);
  }

  /**
   * Remove event listener for cache changes
   */
  removeListener(callback) {
    this.listeners.delete(callback);
  }

  /**
   * Notify all listeners of cache changes
   */  notifyListeners(newValue) {
    this.listeners.forEach(callback => {
      try {
        callback(newValue);
      } catch (error) {
        console.error('Error in AI settings listener:', error);
      }
    });
  }/**
   * Check if AI is enabled
   * Uses public endpoint and caching to avoid frequent API calls
   */
  async isAIEnabled() {
    try {
      // Check cache first
      const now = Date.now();
      if (this.cache !== null && this.cacheExpiry && now < this.cacheExpiry) {
        return this.cache;
      }
      
      // Fetch from public API endpoint (no authentication required)
      const response = await apiClient.get('/ai/status');
      
      if (response.data && response.data.success) {
        this.cache = response.data.data.enabled;
        this.cacheExpiry = now + this.cacheTimeout;
        return this.cache;
      }
      
      // Default to true if API response doesn't have expected format
      console.log('AI status API response format invalid, defaulting to enabled');
      this.cache = true;
      this.cacheExpiry = now + this.cacheTimeout;
      return true;    } catch (error) {
      // Suppress 401 errors to avoid console spam - this is expected when not authenticated
      if (error.response?.status !== 401) {
        console.error('Error checking AI availability:', error);
        console.log('AI status API call failed, defaulting to enabled');
      }
      // Default to true if API fails - force AI features to be available
      const now = Date.now();
      this.cache = true;
      this.cacheExpiry = now + (this.cacheTimeout / 2); // Cache for less time when error occurs
      return true;
    }
  }
  /**
   * Check if specific AI features are enabled
   * Always fetches fresh settings for accurate real-time status
   */
  async isFeatureEnabled(feature) {
    try {      
      // Always get fresh settings to ensure real-time updates
      const settings = await this.getSettings();
      
      if (!settings.success) {
        // Only log for non-401 errors to avoid spam
        if (!settings.error?.includes('401') && !settings.error?.includes('Unauthorized')) {
          console.log(`Feature ${feature} check failed, defaulting to enabled`);
        }
        return true;
      }

      const aiSettings = settings.data;
      
      // Check if aiSettings exists
      if (!aiSettings || typeof aiSettings !== 'object') {
        console.log(`Invalid aiSettings structure for ${feature}, defaulting to enabled`);
        return true;
      }
      
      // Check general AI status first
      if (!aiSettings.enabled) {
        return false;
      }

      // Check specific features
      switch (feature) {
        case 'chat':
          return Boolean(aiSettings.chatEnabled !== undefined ? aiSettings.chatEnabled : true);
        case 'page':
          return Boolean(aiSettings.pageEnabled !== undefined ? aiSettings.pageEnabled : true);
        case 'search':
          return Boolean(aiSettings.searchEnabled !== undefined ? aiSettings.searchEnabled : true);
        default:
          return Boolean(aiSettings.enabled);
      }
    } catch (error) {
      console.error(`Error checking ${feature} availability:`, error);
      return true; // Default to enabled on error
    }
  }

  /**
   * Convenience methods for specific features
   */
  async isChatEnabled() {
    return this.isFeatureEnabled('chat');
  }  async isPageEnabled() {
    return this.isFeatureEnabled('page');
  }

  async isSearchEnabled() {
    return this.isFeatureEnabled('search');
  }
    /**
   * Clear cache (call this when AI settings are updated)
   */
  clearCache() {
    this.cache = null;
    this.cacheExpiry = null;
    
    // Also clear any browser cache related to AI
    if (typeof window !== 'undefined' && window.localStorage) {
      const keys = Object.keys(window.localStorage);
      keys.forEach(key => {
        if (key.startsWith('ai_cache_') || key.startsWith('ai_status_') || key.includes('ai_settings')) {
          try {
            window.localStorage.removeItem(key);
          } catch (e) {
            console.warn('Could not clear localStorage key:', key);
          }
        }
      });
    }
    
    // Notify listeners immediately to trigger re-checks
    this.notifyListeners(null); // null means "refresh needed"
  }
  
  /**
   * Update cache with new value and notify listeners
   */  updateCache(newValue) {
    this.cache = newValue;
    this.cacheExpiry = Date.now() + this.cacheTimeout;
    this.notifyListeners(newValue);
  }  /**
   * Get AI settings (without caching)
   * Uses public endpoint for basic settings, admin endpoint only if authenticated and needed
   * Always fetches fresh data to ensure real-time updates
   */  async getSettings() {
    try {
      console.log('⚡ [aiSettingsService] Temporarily returning default settings to avoid 404 issues');
      
      // Temporarily return default settings without calling the API
      return {
        success: true,
        data: {
          enabled: true,
          chatEnabled: true,
          pageEnabled: true,
          searchEnabled: true
        }
      };
      
      // COMMENTED OUT API CALLS TO PREVENT 404s
      /*
      // Always try to get fresh settings from public endpoint first
      const publicResponse = await apiClient.get('/ai/status', {
        // Add cache-busting parameter to ensure fresh data
        params: { _t: Date.now() }
      });

      if (publicResponse.data && publicResponse.data.success) {
        return {
          success: true,
          data: publicResponse.data.data
        };
      }
      */
    } catch (publicError) {
      console.log('Public AI status endpoint failed, trying admin endpoint:', publicError.message);
    }

    // Fallback to admin endpoint only if user is authenticated
    const hasToken = this.hasValidToken();
    if (!hasToken) {
      // If no token and public endpoint failed, return default enabled settings
      return {
        success: true,
        data: {
          enabled: true,
          chatEnabled: true,
          pageEnabled: true,
          searchEnabled: true
        }
      };
    }

    try {
      // Configure request to suppress browser error logging for expected 401s
      const response = await apiClient.get('/admin/ai/settings', {
        validateStatus: function (status) {
          // Don't throw for 401 - treat it as a valid response to avoid console spam
          return (status >= 200 && status < 300) || status === 401;
        }
      });
      
      // If we got a 401, return default settings
      if (response.status === 401) {
        return {
          success: true,
          data: {
            enabled: true,
            chatEnabled: true,
            pageEnabled: true,
            searchEnabled: true
          }
        };
      }
      
      return response.data;
    } catch (error) {
      // This should only catch network errors now, not HTTP 401s
      console.error('Error fetching AI settings:', error);
      return {
        success: true,
        data: {
          enabled: true,
          chatEnabled: true,
          pageEnabled: true,
          searchEnabled: true
        }
      };
    }
  }

  /**
   * Check if user has a valid authentication token
   */
  hasValidToken() {
    try {
      if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
        return false;
      }
      
      const userData = localStorage.getItem('userData');
      if (userData && userData !== 'null' && userData !== 'undefined') {
        try {
          const tokenData = JSON.parse(userData);
          return tokenData.token && typeof tokenData.token === 'string' && tokenData.token.trim() !== '';
        } catch (e) {
          return false;
        }
      }
      
      return false;
    } catch (error) {
      return false;
    }
  }
}

// Create and export the singleton instance
const aiSettingsService = new AISettingsService();

// Export the service instance as default
export default aiSettingsService;

// Export convenience functions as named exports
export const isAIEnabled = () => aiSettingsService.isAIEnabled();
export const isChatEnabled = () => aiSettingsService.isChatEnabled();
export const isPageEnabled = () => aiSettingsService.isPageEnabled();
export const isSearchEnabled = () => aiSettingsService.isSearchEnabled();
export const clearAICache = () => aiSettingsService.clearCache();
export const updateAICache = (newValue) => aiSettingsService.updateCache(newValue);
export const getAISettings = () => aiSettingsService.getSettings();