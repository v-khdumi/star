import apiClient from './apiClient';

class WorkPerformanceService {
  /**
   * Get all work performances with detailed information
   */
  async getAll() {
    try {
      const response = await apiClient.get('/work-performances');
      return response.data;
    } catch (error) {
      console.error('Error fetching work performances:', error);
      throw error;
    }
  }

  /**
   * Get work performance by ID
   */
  async getById(id) {
    try {
      const response = await apiClient.get(`/work-performances/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching work performance:', error);
      throw error;
    }
  }

  /**
   * Get all performances for a specific work
   */
  async getByWorkId(workId) {
    try {
      const response = await apiClient.get(`/work-performances/work/${workId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching performances for work:', error);
      throw error;
    }
  }

  /**
   * Get all works by performer
   */
  async getByPerformerId(performerId) {
    try {
      const response = await apiClient.get(`/work-performances/performer/${performerId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching works for performer:', error);
      throw error;
    }
  }

  /**
   * Search work performances with filters
   */
  async search(filters = {}) {
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.workTitle) queryParams.append('workTitle', filters.workTitle);
      if (filters.performerName) queryParams.append('performerName', filters.performerName);
      if (filters.performanceType) queryParams.append('performanceType', filters.performanceType);
      if (filters.creationYear) queryParams.append('creationYear', filters.creationYear);
      if (filters.nationality) queryParams.append('nationality', filters.nationality);

      const response = await apiClient.get(`/work-performances/search?${queryParams.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error searching work performances:', error);
      throw error;
    }
  }

  /**
   * Create a new work performance relationship
   */
  async create(workPerformanceData) {
    try {
      const response = await apiClient.post('/work-performances', workPerformanceData);
      return response.data;
    } catch (error) {
      console.error('Error creating work performance:', error);
      throw error;
    }
  }

  /**
   * Update a work performance relationship
   */
  async update(id, workPerformanceData) {
    try {
      const response = await apiClient.put(`/work-performances/${id}`, workPerformanceData);
      return response.data;
    } catch (error) {
      console.error('Error updating work performance:', error);
      throw error;
    }
  }

  /**
   * Delete a work performance relationship
   */
  async delete(id) {
    try {
      const response = await apiClient.delete(`/work-performances/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting work performance:', error);
      throw error;
    }
  }

  /**
   * Create multiple work performance relationships
   */
  async bulkCreate(workPerformances) {
    try {
      const response = await apiClient.post('/work-performances/bulk', {
        workPerformances
      });
      return response.data;
    } catch (error) {
      console.error('Error bulk creating work performances:', error);
      throw error;
    }
  }

  /**
   * Get work performance statistics
   */
  async getWorkStatistics() {
    try {
      const response = await apiClient.get('/work-performances/statistics/works');
      return response.data;
    } catch (error) {
      console.error('Error fetching work statistics:', error);
      throw error;
    }
  }

  /**
   * Get performer performance statistics
   */
  async getPerformerStatistics() {
    try {
      const response = await apiClient.get('/work-performances/statistics/performers');
      return response.data;
    } catch (error) {
      console.error('Error fetching performer statistics:', error);
      throw error;
    }
  }

  /**
   * Get all performance types
   */
  async getPerformanceTypes() {
    try {
      const response = await apiClient.get('/performance-types');
      return response.data;
    } catch (error) {
      console.error('Error fetching performance types:', error);
      throw error;
    }
  }
}

export default new WorkPerformanceService();
