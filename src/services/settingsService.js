import apiClient from './apiClient';

class SettingsService {
  constructor() {
    this.settings = null;
    this.initialized = false;
  }  async getSettings() {
    try {
      console.log('📡 [settingsService] getSettings called, initialized:', this.initialized);
      if (!this.initialized) {
        console.log('📡 [settingsService] Fetching settings from API...');
        
        let response;
        try {          // Try the normal API client first (uses proxy in dev, direct in prod)
          response = await apiClient.get('/homepage/settings');
        } catch (proxyError) {
          console.warn('⚠️ [settingsService] Proxy failed, trying direct backend call:', proxyError.message);
          
          // Fallback: Direct backend call with fetch and CORS mode
          try {
            const directResponse = await fetch('http://localhost:3002/api/homepage/settings', {
              method: 'GET',
              mode: 'cors',
              headers: {
                'Content-Type': 'application/json',
              },
            });
            
            if (!directResponse.ok) {
              throw new Error(`HTTP ${directResponse.status}`);
            }
            
            const data = await directResponse.json();
            response = { data: data };
            console.log('✅ [settingsService] Direct backend call successful:', data);
          } catch (directError) {
            console.error('❌ [settingsService] Direct backend call failed:', directError.message);
            throw proxyError; // Re-throw original error
          }
        }
        
        console.log('📨 [settingsService] API response:', response);
        console.log('📊 [settingsService] API response data:', response.data);
        this.settings = response.data || {};
        this.initialized = true;
        console.log('💾 [settingsService] Settings cached:', this.settings);
      } else {
        console.log('📦 [settingsService] Using cached settings:', this.settings);
      }
      return this.settings;
    } catch (error) {
      console.error('❌ [settingsService] Error fetching settings:', error);
      return {};
    }
  }  async getSeparatePagesEnabled(forceRefresh = false) {
    console.log('🔍 [settingsService] getSeparatePagesEnabled called, forceRefresh:', forceRefresh);
    
    if (forceRefresh) {
      console.log('🔄 [settingsService] Force refreshing settings...');
      this.invalidateCache();
    }
    
    const settings = await this.getSettings();
    console.log('📊 [settingsService] Got settings:', settings);
    
    // Handle both boolean true and string 'true'
    const rawValue = settings.use_separate_pages;
    const result = rawValue === true || rawValue === 'true';
    
    console.log('🎯 [settingsService] use_separate_pages value:', rawValue, 
                '| Type:', typeof rawValue, 
                '| Result:', result);
    return result;
  }
  // Invalidate cache when settings are updated
  invalidateCache() {
    console.log('🗑️ [settingsService] Cache invalidated');
    this.settings = null;
    this.initialized = false;
  }
  // Force refresh by clearing cache and fetching fresh data
  async forceRefresh() {
    console.log('🔄 [settingsService] Force refresh requested');
    this.invalidateCache();
    return await this.getSettings();
  }
}

const settingsService = new SettingsService();
export default settingsService;
