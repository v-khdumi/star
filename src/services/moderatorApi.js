import apiClient from './apiClient';

class ModeratorApi {
  // Dashboard Statistics
  async getDashboardStats() {
    try {
      const response = await apiClient.get('/moderator/dashboard/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching moderator dashboard stats:', error);
      throw error;
    }
  }

  // Content Management
  async getIncompleteContent(type, limit = 10) {
    try {
      const response = await apiClient.get(`/moderator/content/incomplete/${type}?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching incomplete ${type}:`, error);
      throw error;
    }
  }

  async getRecentContent(limit = 10) {
    try {
      const response = await apiClient.get(`/moderator/content/recent?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching recent content:', error);
      throw error;
    }
  }

  // Access Verification
  async verifyAccess() {
    try {
      const response = await apiClient.get('/moderator/verify-access');
      return response.data;
    } catch (error) {
      console.error('Error verifying moderator access:', error);
      throw error;
    }
  }
}

// Export singleton instance
const moderatorApi = new ModeratorApi();
export default moderatorApi;
