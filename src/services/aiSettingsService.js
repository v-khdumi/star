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
   */
  addListener(callback) {
    console.log('👂 AISettingsService: Adding listener, total listeners will be:', this.listeners.size + 1);
    this.listeners.add(callback);
  }

  /**
   * Remove event listener for cache changes
   */
  removeListener(callback) {
    console.log('🔇 AISettingsService: Removing listener, total listeners will be:', this.listeners.size - 1);
    this.listeners.delete(callback);
  }

  /**
   * Notify all listeners of cache changes
   */
  notifyListeners(newValue) {
    console.log('📣 AISettingsService: Notifying', this.listeners.size, 'listeners with value:', newValue);
    this.listeners.forEach(callback => {
      try {
        callback(newValue);
      } catch (error) {
        console.error('Error in AI settings listener:', error);
      }
    });
  }
  /**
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
      return true;
    } catch (error) {
      console.error('Error checking AI availability:', error);
      // Default to true if API fails - force AI features to be available
      console.log('AI status API call failed, defaulting to enabled');
      const now = Date.now();
      this.cache = true;
      this.cacheExpiry = now + (this.cacheTimeout / 2); // Cache for less time when error occurs
      return true;
    }
  }
  
  /**
   * Clear cache (call this when AI settings are updated)
   */
  clearCache() {
    this.cache = null;
    this.cacheExpiry = null;
    // Notify listeners immediately to trigger re-checks
    this.notifyListeners(null); // null means "refresh needed"
  }
  
  /**
   * Update cache with new value and notify listeners
   */
  updateCache(newValue) {
    console.log('🔄 AISettingsService: Updating cache with value:', newValue);
    this.cache = newValue;
    this.cacheExpiry = Date.now() + this.cacheTimeout;
    console.log('📢 AISettingsService: Notifying', this.listeners.size, 'listeners');
    this.notifyListeners(newValue);
  }

  /**
   * Get AI settings (without caching)
   */
  async getSettings() {
    try {
      const response = await apiClient.get('/admin/ai/settings');
      return response.data;
    } catch (error) {
      console.error('Error fetching AI settings:', error);
      return { success: false, error: error.message };
    }
  }
}

// Create and export the singleton instance
const aiSettingsService = new AISettingsService();

// Export the service instance as default
export default aiSettingsService;

// Export convenience functions as named exports
export const isAIEnabled = () => aiSettingsService.isAIEnabled();
export const clearAICache = () => aiSettingsService.clearCache();
export const updateAICache = (newValue) => aiSettingsService.updateCache(newValue);
export const getAISettings = () => aiSettingsService.getSettings();