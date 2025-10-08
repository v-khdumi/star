import apiClient from './apiClient';

class ProductionService {
  /**
   * Get all productions with optional filtering
   */  async getAll(params = {}) {
    try {
      const response = await apiClient.get('/productions', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching productions:', error);
      throw error;
    }
  }

  /**
   * Get production by ID
   */
  async getById(id) {
    try {
      const response = await apiClient.get(`/api/productions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching production:', error);
      throw error;
    }
  }

  /**
   * Create a new production
   */
  async create(productionData) {
    try {
      const response = await apiClient.post('/api/productions', productionData);
      return response.data;
    } catch (error) {
      console.error('Error creating production:', error);
      throw error;
    }
  }

  /**
   * Update a production
   */
  async update(id, productionData) {
    try {
      const response = await apiClient.put(`/api/productions/${id}`, productionData);
      return response.data;
    } catch (error) {
      console.error('Error updating production:', error);
      throw error;
    }
  }

  /**
   * Delete a production
   */
  async delete(id) {
    try {
      const response = await apiClient.delete(`/api/productions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting production:', error);
      throw error;
    }
  }

  /**
   * Get child productions (hierarchy)
   */
  async getChildren(parentId) {
    try {
      const response = await apiClient.get(`/api/productions/${parentId}/children`);
      return response.data;
    } catch (error) {
      console.error('Error fetching child productions:', error);
      throw error;
    }
  }

  /**
   * Get parent production (hierarchy)
   */
  async getParent(childId) {
    try {
      const response = await apiClient.get(`/api/productions/${childId}/parent`);
      return response.data;
    } catch (error) {
      console.error('Error fetching parent production:', error);
      throw error;
    }
  }

  /**
   * Get production hierarchy (both ancestors and descendants)
   */
  async getHierarchy(productionId) {
    try {
      const response = await apiClient.get(`/api/productions/${productionId}/hierarchy`);
      return response.data;
    } catch (error) {
      console.error('Error fetching production hierarchy:', error);
      throw error;
    }
  }

  /**
   * Get root productions (top-level, no parents)
   */
  async getRoots() {    try {
      const response = await apiClient.get('/productions/roots/list');
      return response.data;
    } catch (error) {
      console.error('Error fetching root productions:', error);
      throw error;
    }
  }

  /**
   * Get production types
   */  async getTypes() {
    try {
      const response = await apiClient.get('/productions/types');
      return response.data;
    } catch (error) {
      console.error('Error fetching production types:', error);
      throw error;
    }
  }

  /**
   * Get production genres
   */  async getGenres() {
    try {
      const response = await apiClient.get('/productions/genres');
      return response.data;
    } catch (error) {
      console.error('Error fetching production genres:', error);
      throw error;
    }
  }

  /**
   * Get production count
   */  async getCount() {
    try {
      const response = await apiClient.get('/productions/count');
      return response.data;
    } catch (error) {
      console.error('Error fetching production count:', error);
      throw error;
    }
  }

  /**
   * Get recent productions
   */
  async getRecent() {
    try {
      const response = await apiClient.get('/api/productions/recent');
      return response.data;
    } catch (error) {
      console.error('Error fetching recent productions:', error);
      throw error;
    }
  }

  /**
   * Upload images for a production
   */
  async uploadImages(productionId, imageFiles, options = {}) {
    try {
      const formData = new FormData();
      
      // Add each image file
      imageFiles.forEach(file => {
        formData.append('images', file);
      });
      
      // Add any additional options
      if (options.source) {
        formData.append('source', options.source);
      }

      const response = await apiClient.post(`/api/productions/${productionId}/images`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error uploading production images:', error);
      throw error;
    }
  }
}

const productionService = new ProductionService();
export default productionService;
