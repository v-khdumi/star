import apiClient from './apiClient';

/**
 * User Preferences Service - Database-backed preferences instead of localStorage
 * Provides cross-device persistence and better user experience
 */
class UserPreferencesService {
  constructor() {
    // Cache preferences locally for faster access
    this.cache = new Map();
    this.cacheExpiry = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes cache
  }

  /**
   * Get user preference from database with local caching
   * @param {string} key - Preference key (e.g., 'formTextSize')
   * @param {any} defaultValue - Default value if not found
   * @returns {Promise<any>} - Preference value
   */
  async getPreference(key, defaultValue = null) {
    try {
      // Check cache first
      if (this.cache.has(key) && this.cacheExpiry.get(key) > Date.now()) {
        console.log(`🎯 Cache hit for preference: ${key}`);
        return this.cache.get(key);
      }

      console.log(`🔍 Getting user preference: ${key} from database`);
      
      const response = await apiClient.get(`/user/preferences/${key}`);
      
      if (response.data.success) {
        const value = response.data.data.value;
        
        // Cache the result
        this.cache.set(key, value);
        this.cacheExpiry.set(key, Date.now() + this.cacheTimeout);
        
        return value;
      } else {
        console.log(`⚠️ Preference ${key} not found, using default:`, defaultValue);
        return defaultValue;
      }
    } catch (error) {
      console.warn(`Failed to get preference ${key}, using default:`, error.message);
      return defaultValue;
    }
  }

  /**
   * Set user preference in database
   * @param {string} key - Preference key
   * @param {any} value - Preference value
   * @param {string} type - Value type ('string', 'boolean', 'number', 'json')
   * @returns {Promise<boolean>} - Success status
   */
  async setPreference(key, value, type = 'string') {
    try {
      console.log(`💾 Setting user preference: ${key} = ${value} (${type})`);
      
      const response = await apiClient.post(`/user/preferences/${key}`, {
        value,
        type
      });
      
      if (response.data.success) {
        // Update cache
        this.cache.set(key, value);
        this.cacheExpiry.set(key, Date.now() + this.cacheTimeout);
        
        console.log(`✅ Preference ${key} saved successfully`);
        return true;
      } else {
        console.error(`Failed to save preference ${key}:`, response.data.message);
        return false;
      }
    } catch (error) {
      console.error(`Error saving preference ${key}:`, error);
      return false;
    }
  }

  /**
   * Get all user preferences from database
   * @returns {Promise<object>} - All preferences
   */
  async getAllPreferences() {
    try {
      console.log('📋 Getting all user preferences from database');
      
      const response = await apiClient.get('/user/preferences');
      
      if (response.data.success) {
        const preferences = {};
        
        // Extract values from the response structure
        Object.entries(response.data.data).forEach(([key, data]) => {
          preferences[key] = data.value;
          
          // Cache each preference
          this.cache.set(key, data.value);
          this.cacheExpiry.set(key, Date.now() + this.cacheTimeout);
        });
        
        return preferences;
      } else {
        console.error('Failed to get all preferences:', response.data.message);
        return {};
      }
    } catch (error) {
      console.error('Error getting all preferences:', error);
      return {};
    }
  }

  /**
   * Delete user preference from database
   * @param {string} key - Preference key to delete
   * @returns {Promise<boolean>} - Success status
   */
  async deletePreference(key) {
    try {
      console.log(`🗑️ Deleting user preference: ${key}`);
      
      const response = await apiClient.delete(`/user/preferences/${key}`);
      
      if (response.data.success) {
        // Remove from cache
        this.cache.delete(key);
        this.cacheExpiry.delete(key);
        
        console.log(`✅ Preference ${key} deleted successfully`);
        return true;
      } else {
        console.error(`Failed to delete preference ${key}:`, response.data.message);
        return false;
      }
    } catch (error) {
      console.error(`Error deleting preference ${key}:`, error);
      return false;
    }
  }

  /**
   * Migrate existing localStorage preferences to database
   * Called automatically when user logs in
   * @returns {Promise<boolean>} - Migration success status
   */
  async migrateFromLocalStorage() {
    try {
      console.log('🔄 Migrating localStorage preferences to database');
      
      // Check if localStorage is available
      if (typeof window === 'undefined' || !window.localStorage) {
        return true;
      }
      
      const localPreferences = {};
      
      // Common preferences to migrate
      const keysToMigrate = [
        'formTextSize',
        'theme', 
        'language',
        'notifications'
      ];
      
      keysToMigrate.forEach(key => {
        const value = localStorage.getItem(key);
        if (value && value !== 'null' && value !== 'undefined') {
          localPreferences[key] = value;
        }
      });
      
      if (Object.keys(localPreferences).length === 0) {
        console.log('✅ No local preferences to migrate');
        return true;
      }
      
      const response = await apiClient.post('/user/preferences/migrate', {
        localPreferences
      });
      
      if (response.data.success) {
        console.log(`✅ Migrated ${response.data.data.length} preferences to database`);
        
        // Clear migrated preferences from localStorage
        keysToMigrate.forEach(key => {
          try {
            localStorage.removeItem(key);
          } catch (e) {
            console.warn(`Warning: Could not remove ${key} from localStorage:`, e);
          }
        });
        
        return true;
      } else {
        console.error('Failed to migrate preferences:', response.data.message);
        return false;
      }
      
    } catch (error) {
      console.error('Error migrating preferences:', error);
      return false;
    }
  }

  /**
   * Clear all cached preferences
   * Useful when user logs out or preferences are updated elsewhere
   */
  clearCache() {
    console.log('🧹 Clearing preferences cache');
    this.cache.clear();
    this.cacheExpiry.clear();
  }

  /**
   * Convenience methods for common preferences
   */
  
  // Form text size preference
  async getFormTextSize() {
    return await this.getPreference('formTextSize', 'compact');
  }
  
  async setFormTextSize(size) {
    return await this.setPreference('formTextSize', size, 'string');
  }
  
  // Theme preference
  async getTheme() {
    return await this.getPreference('theme', 'light');
  }
  
  async setTheme(theme) {
    return await this.setPreference('theme', theme, 'string');
  }
  
  // Language preference
  async getLanguage() {
    return await this.getPreference('language', 'ro');
  }
  
  async setLanguage(language) {
    return await this.setPreference('language', language, 'string');
  }
  
  // Notifications preference
  async getNotifications() {
    return await this.getPreference('notifications', true);
  }
  
  async setNotifications(enabled) {
    return await this.setPreference('notifications', enabled, 'boolean');
  }
}

/**
 * AI Metrics Service - Database-backed metrics instead of sessionStorage
 * Provides persistent analytics and better debugging capabilities
 */
class AiMetricsService {
  constructor() {
    // Buffer for batching metrics to avoid too many API calls
    this.metricsBuffer = [];
    this.bufferTimeout = null;
    this.bufferFlushInterval = 5000; // 5 seconds
    this.maxBufferSize = 10;
  }

  /**
   * Record AI service metric
   * @param {string} method - AI method name
   * @param {number} startTime - Start timestamp
   * @param {boolean} success - Whether operation succeeded
   * @param {Error} error - Error object if failed
   * @param {string} entityType - Entity type being processed
   */
  recordMetric(method, startTime, success, error = null, entityType = null) {
    try {
      const duration = Date.now() - startTime;
      const errorMessage = error ? error.message : null;
      
      console.log(`📊 Recording AI metric: ${method} - ${duration}ms - ${success ? '✅' : '❌'}`);
      
      const metric = {
        method,
        duration,
        success,
        errorMessage,
        entityType,
        timestamp: new Date().toISOString()
      };
      
      // Add to buffer
      this.metricsBuffer.push(metric);
      
      // Flush buffer if it's getting full
      if (this.metricsBuffer.length >= this.maxBufferSize) {
        this.flushMetricsBuffer();
      } else {
        // Schedule flush if not already scheduled
        this.scheduleBufferFlush();
      }
      
      return metric;
    } catch (error) {
      console.warn('Failed to record AI metric:', error);
    }
  }

  /**
   * Flush metrics buffer to database
   */
  async flushMetricsBuffer() {
    if (this.metricsBuffer.length === 0) {
      return;
    }
    
    try {
      console.log(`📤 Flushing ${this.metricsBuffer.length} AI metrics to database`);
      
      // Send all buffered metrics
      const promises = this.metricsBuffer.map(metric =>
        apiClient.post('/user/ai-metrics', metric).catch(error => {
          console.warn('Failed to send AI metric:', error);
        })
      );
      
      await Promise.allSettled(promises);
      
      // Clear buffer
      this.metricsBuffer = [];
      
      // Clear scheduled flush
      if (this.bufferTimeout) {
        clearTimeout(this.bufferTimeout);
        this.bufferTimeout = null;
      }
      
    } catch (error) {
      console.error('Error flushing metrics buffer:', error);
    }
  }

  /**
   * Schedule buffer flush
   */
  scheduleBufferFlush() {
    if (this.bufferTimeout) {
      return; // Already scheduled
    }
    
    this.bufferTimeout = setTimeout(() => {
      this.flushMetricsBuffer();
    }, this.bufferFlushInterval);
  }

  /**
   * Get performance metrics from database
   * @param {number} limit - Maximum number of metrics to retrieve
   * @returns {Promise<object>} - Performance statistics
   */
  async getPerformanceMetrics(limit = 100) {
    try {
      console.log('📈 Getting AI performance metrics from database');
      
      const response = await apiClient.get(`/user/ai-metrics?limit=${limit}`);
      
      if (response.data.success) {
        return response.data.data;
      } else {
        console.error('Failed to get performance metrics:', response.data.message);
        return null;
      }
    } catch (error) {
      console.error('Error getting performance metrics:', error);
      return null;
    }
  }

  /**
   * Clear all AI metrics for current user
   * @returns {Promise<boolean>} - Success status
   */
  async clearPerformanceMetrics() {
    try {
      console.log('🧹 Clearing AI performance metrics from database');
      
      const response = await apiClient.delete('/user/ai-metrics');
      
      if (response.data.success) {
        console.log('✅ AI metrics cleared successfully');
        return true;
      } else {
        console.error('Failed to clear metrics:', response.data.message);
        return false;
      }
    } catch (error) {
      console.error('Error clearing metrics:', error);
      return false;
    }
  }

  /**
   * Migrate existing sessionStorage metrics to database
   * Called automatically when user logs in
   * @returns {Promise<boolean>} - Migration success status
   */
  async migrateFromSessionStorage() {
    try {
      console.log('🔄 Migrating sessionStorage AI metrics to database');
      
      // Check if sessionStorage is available
      if (typeof window === 'undefined' || !window.sessionStorage) {
        return true;
      }
      
      const sessionMetrics = sessionStorage.getItem('aiServiceMetrics');
      if (!sessionMetrics) {
        console.log('✅ No session metrics to migrate');
        return true;
      }
      
      let metrics;
      try {
        metrics = JSON.parse(sessionMetrics);
      } catch (e) {
        console.warn('Failed to parse session metrics:', e);
        return true;
      }
      
      if (!Array.isArray(metrics) || metrics.length === 0) {
        return true;
      }
      
      const response = await apiClient.post('/user/ai-metrics/migrate', {
        sessionMetrics: metrics
      });
      
      if (response.data.success) {
        console.log(`✅ Migrated ${response.data.message} to database`);
        
        // Clear migrated metrics from sessionStorage
        try {
          sessionStorage.removeItem('aiServiceMetrics');
        } catch (e) {
          console.warn('Warning: Could not remove aiServiceMetrics from sessionStorage:', e);
        }
        
        return true;
      } else {
        console.error('Failed to migrate AI metrics:', response.data.message);
        return false;
      }
      
    } catch (error) {
      console.error('Error migrating AI metrics:', error);
      return false;
    }
  }

  /**
   * Force flush any pending metrics
   * Called when user logs out or app is closing
   */
  async forceFush() {
    await this.flushMetricsBuffer();
  }
}

// Create singleton instances
const userPreferencesService = new UserPreferencesService();
const aiMetricsService = new AiMetricsService();

export { userPreferencesService, aiMetricsService };
