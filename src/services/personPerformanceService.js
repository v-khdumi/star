import apiClient from './apiClient';

class PersonPerformanceService {
  /**
   * Get all person performance relationships
   */
  async getAll() {
    try {
      const response = await apiClient.get('/person-performances');
      return response.data;
    } catch (error) {
      console.error('Error fetching person performances:', error);
      throw error;
    }
  }

  /**
   * Get person performance by ID
   */
  async getById(id) {
    try {
      const response = await apiClient.get(`/person-performances/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching person performance:', error);
      throw error;
    }
  }

  /**
   * Get all performances for a specific person
   */
  async getByPersonId(personId) {
    try {
      const response = await apiClient.get(`/person-performances/person/${personId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching performances for person:', error);
      throw error;
    }
  }

  /**
   * Get all persons by performance type
   */
  async getByPerformanceType(performanceTypeId) {
    try {
      const response = await apiClient.get(`/person-performances/type/${performanceTypeId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching persons by performance type:', error);
      throw error;
    }
  }

  /**
   * Create a new person performance relationship
   */
  async create(personPerformanceData) {
    try {
      const response = await apiClient.post('/person-performances', personPerformanceData);
      return response.data;
    } catch (error) {
      console.error('Error creating person performance:', error);
      throw error;
    }
  }

  /**
   * Update a person performance relationship
   */
  async update(id, personPerformanceData) {
    try {
      const response = await apiClient.put(`/person-performances/${id}`, personPerformanceData);
      return response.data;
    } catch (error) {
      console.error('Error updating person performance:', error);
      throw error;
    }
  }

  /**
   * Delete a person performance relationship
   */
  async delete(id) {
    try {
      const response = await apiClient.delete(`/person-performances/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting person performance:', error);
      throw error;
    }
  }

  /**
   * Create multiple person performance relationships
   */
  async bulkCreate(personPerformances) {
    try {
      const response = await apiClient.post('/person-performances/bulk', {
        personPerformances
      });
      return response.data;
    } catch (error) {
      console.error('Error bulk creating person performances:', error);
      throw error;
    }
  }

  /**
   * Get person performance statistics
   */
  async getStatistics() {
    try {
      const response = await apiClient.get('/person-performances/statistics');
      return response.data;
    } catch (error) {
      console.error('Error fetching person performance statistics:', error);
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

export default new PersonPerformanceService();
