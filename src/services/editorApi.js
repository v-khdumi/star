import apiClient from './apiClient';

class EditorApi {
  // Dashboard Statistics
  async getDashboardStats() {
    try {
      const response = await apiClient.get('/editor/dashboard/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching editor dashboard stats:', error);
      throw error;
    }
  }

  // Content Management
  async getIncompleteContent(type, limit = 10) {
    try {
      const response = await apiClient.get(`/editor/content/incomplete/${type}?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching incomplete ${type}:`, error);
      throw error;
    }
  }

  async getRecentContent(limit = 10) {
    try {
      const response = await apiClient.get(`/editor/content/recent?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching recent content:', error);
      throw error;
    }
  }

  // Access Verification
  async verifyAccess() {
    try {
      const response = await apiClient.get('/editor/verify-access');
      return response.data;
    } catch (error) {
      console.error('Error verifying editor access:', error);
      throw error;
    }
  }
}

// Export singleton instance
const editorApi = new EditorApi();
export default editorApi;
