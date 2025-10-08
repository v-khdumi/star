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
  // Get comprehensive incomplete content statistics
  async getIncompleteContentStats() {
    try {
      console.log('📊 Fetching comprehensive incomplete content statistics...');
        // Folosim noul endpoint dedicat pentru statistici comprehensive
      const response = await apiClient.get('/editor/dashboard/incomplete-stats');
      
      if (response.data.success) {
        const data = response.data.data;
        
        return {
          success: true,
          data: {
            breakdown: data.breakdown,
            overall: data.overall
          }
        };
      } else {
        console.error('❌ Failed to fetch comprehensive stats:', response.data.error);
        return {
          success: false,
          error: response.data.error || 'Failed to fetch comprehensive statistics'
        };
      }
    } catch (error) {
      console.error('❌ Error fetching comprehensive incomplete content stats:', error);
      
      // Fallback la metoda anterioară în caz de eroare
      try {
        console.log('🔄 Falling back to legacy method...');
        const [personsResponse, productionsResponse, worksResponse] = await Promise.all([
          this.getIncompleteContent('persons', 1000),
          this.getIncompleteContent('productions', 1000),
          this.getIncompleteContent('works', 1000)
        ]);

        const persons = personsResponse.success ? personsResponse.data : [];
        const productions = productionsResponse.success ? productionsResponse.data : [];
        const works = worksResponse.success ? worksResponse.data : [];

        // Calculăm statistici comprehensive
        const stats = {
          persons: {
            total: persons.length,
            incomplete: persons.length,
            completion_percentage: persons.length > 0 ? 
              Math.round(persons.reduce((sum, item) => sum + (item.completion_percentage || 0), 0) / persons.length) : 100
          },
          productions: {
            total: productions.length, 
            incomplete: productions.length,
            completion_percentage: productions.length > 0 ?
              Math.round(productions.reduce((sum, item) => sum + (item.completion_percentage || 0), 0) / productions.length) : 100
          },
          works: {
            total: works.length,
            incomplete: works.length, 
            completion_percentage: works.length > 0 ?
              Math.round(works.reduce((sum, item) => sum + (item.completion_percentage || 0), 0) / works.length) : 100
          }
        };

        // Calculăm statistici generale
        const totalItems = stats.persons.total + stats.productions.total + stats.works.total;
        const totalIncomplete = stats.persons.incomplete + stats.productions.incomplete + stats.works.incomplete;
        const avgCompletionPercentage = totalItems > 0 ? 
          Math.round(((stats.persons.total * stats.persons.completion_percentage) + 
                     (stats.productions.total * stats.productions.completion_percentage) +
                     (stats.works.total * stats.works.completion_percentage)) / totalItems) : 100;

        const overallStats = {
          total: totalItems,
          incomplete: totalIncomplete,
          completion_percentage: avgCompletionPercentage
        };        console.log('📊 Calculated comprehensive incomplete content stats (fallback):', { stats, overallStats });

        return {
          success: true,
          data: {
            breakdown: stats,
            overall: overallStats
          }
        };
      } catch (fallbackError) {
        console.error('❌ Fallback method also failed:', fallbackError);
                return { 
          success: false, 
          error: 'Failed to calculate comprehensive incomplete content statistics',
          data: {
            breakdown: {
              persons: { total: 0, incomplete: 0, completion_percentage: 100 },
              productions: { total: 0, incomplete: 0, completion_percentage: 100 },
              works: { total: 0, incomplete: 0, completion_percentage: 100 }
            },
            overall: { total: 0, incomplete: 0, completion_percentage: 100 }
          }
        };
      }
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
