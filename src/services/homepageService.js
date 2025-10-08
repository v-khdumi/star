// Homepage Settings Service
import apiAdapter from './apiAdapter';

class HomepageService {
  constructor() {
    this.settings = null;
    this.listeners = new Set();
  }

  // Add listener for settings changes
  addListener(listener) {
    this.listeners.add(listener);
  }

  // Remove listener
  removeListener(listener) {
    this.listeners.delete(listener);
  }

  // Notify all listeners
  notifyListeners() {
    this.listeners.forEach(listener => {
      if (typeof listener === 'function') {
        listener(this.settings);
      }
    });
  }

  // Get homepage settings (public)
  async getSettings() {
    try {
      const response = await apiAdapter.getHomepageSettings();
      if (response.success) {
        this.settings = response.data;
        this.notifyListeners();
        return this.settings;
      }
      throw new Error('Failed to fetch homepage settings');    } catch (error) {
      console.error('❌ Error fetching homepage settings:', error);      // Return default settings on error
      this.settings = {
        id: 1,
        hero_background_image: '/assets/images/production.png',
        recent_section_title: 'Date noi introduse',
        show_latest_items: true,
        header_title: 'Repertoriul Digital',
        header_subtitle: 'Spectacole teatrale și muzicale',
        use_separate_pages: true // Default to true for separate pages
      };
      return this.settings;
    }
  }

  // Get latest items (public)
  async getLatestItems(limit = 6) {
    try {
      const response = await apiAdapter.getHomepageLatestItems(limit);
      if (response.success) {
        return response.data;
      }
      throw new Error('Failed to fetch latest items');
    } catch (error) {
      console.error('❌ Error fetching latest items:', error);
      return [];
    }
  }

  // Admin: Get homepage settings
  async getAdminSettings() {
    try {
      const response = await apiAdapter.getAdminHomepageSettings();
      if (response.success) {
        this.settings = response.data;
        this.notifyListeners();
        return this.settings;
      }
      throw new Error('Failed to fetch admin homepage settings');
    } catch (error) {
      console.error('❌ Error fetching admin homepage settings:', error);
      throw error;
    }
  }

  // Admin: Update homepage settings
  async updateSettings(settings) {
    try {
      const response = await apiAdapter.updateHomepageSettings(settings);
      if (response.success) {
        this.settings = response.data;
        this.notifyListeners();
        return this.settings;
      }
      throw new Error('Failed to update homepage settings');
    } catch (error) {
      console.error('❌ Error updating homepage settings:', error);
      throw error;
    }
  }

  // Admin: Get latest items
  async getAdminLatestItems(limit = 6) {
    try {
      const response = await apiAdapter.getAdminHomepageLatestItems(limit);
      if (response.success) {
        return response.data;
      }
      throw new Error('Failed to fetch admin latest items');
    } catch (error) {
      console.error('❌ Error fetching admin latest items:', error);
      throw error;
    }
  }

  // Get current settings synchronously (if already loaded)
  getCurrentSettings() {
    return this.settings;
  }
  // Helper methods
  getHeroBackgroundImage() {
    return this.settings?.hero_background_image || '/assets/images/bg-hero.jpg';
  }

  getRecentSectionTitle() {
    return this.settings?.recent_section_title || 'Date noi introduse';
  }

  shouldShowLatestItems() {
    return this.settings?.show_latest_items !== false;
  }

  // New helper methods for header title
  getHeaderTitle() {
    return this.settings?.header_title || 'Repertoriul Digital';
  }

  getHeaderSubtitle() {
    return this.settings?.header_subtitle || 'Spectacole teatrale și muzicale';
  }
}

// Create and export singleton instance
const homepageService = new HomepageService();
export default homepageService;
