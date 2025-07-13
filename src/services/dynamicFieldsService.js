/**
 * Service pentru gestionarea câmpurilor dinamice
 */
import apiClient from './apiClient';

export const dynamicFieldsService = {
  /**
   * Salvează valorile câmpurilor dinamice pentru o entitate
   */
  async saveFieldValues(entityType, entityId, values) {
    try {
      const response = await apiClient.post(
        `/admin/form-fields/values/${entityType}/${entityId}`,
        { values }
      );
      
      if (response.data.success) {
        console.log(`✅ Dynamic field values saved for ${entityType} ${entityId}`);
        return { success: true };
      } else {
        console.error(`❌ Failed to save dynamic field values:`, response.data.error);
        return { success: false, error: response.data.error };
      }
    } catch (error) {
      console.error(`❌ Error saving dynamic field values:`, error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Eroare la salvarea câmpurilor dinamice' 
      };
    }
  },

  /**
   * Încarcă valorile câmpurilor dinamice pentru o entitate
   */
  async loadFieldValues(entityType, entityId) {
    try {
      const response = await apiClient.get(
        `/admin/form-fields/values/${entityType}/${entityId}`
      );
      
      if (response.data.success) {
        console.log(`✅ Dynamic field values loaded for ${entityType} ${entityId}`);
        return { success: true, values: response.data.values };
      } else {
        console.error(`❌ Failed to load dynamic field values:`, response.data.error);
        return { success: false, values: {} };
      }
    } catch (error) {
      console.error(`❌ Error loading dynamic field values:`, error);
      return { success: false, values: {} };
    }
  },

  /**
   * Creează un nou câmp dinamic
   */
  async createField(fieldData) {
    try {
      const response = await apiClient.post('/admin/form-fields', fieldData);
      
      if (response.data.success) {
        console.log(`✅ Dynamic field created:`, response.data.data);
        return { success: true, field: response.data.data };
      } else {
        console.error(`❌ Failed to create dynamic field:`, response.data.error);
        return { success: false, error: response.data.error };
      }
    } catch (error) {
      console.error(`❌ Error creating dynamic field:`, error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Eroare la crearea câmpului dinamic' 
      };
    }
  },

  /**
   * Actualizează un câmp dinamic (activare/dezactivare)
   */
  async updateField(fieldId, updates) {
    try {
      const response = await apiClient.put(`/admin/form-fields/${fieldId}`, updates);
      
      if (response.data.success) {
        console.log(`✅ Dynamic field updated:`, response.data.data);
        return { success: true, field: response.data.data };
      } else {
        console.error(`❌ Failed to update dynamic field:`, response.data.error);
        return { success: false, error: response.data.error };
      }
    } catch (error) {
      console.error(`❌ Error updating dynamic field:`, error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Eroare la actualizarea câmpului dinamic' 
      };
    }
  },

  /**
   * Șterge permanent un câmp dinamic
   */
  async deleteField(fieldId) {
    try {
      const response = await apiClient.delete(`/admin/form-fields/${fieldId}`);
      
      if (response.data.success) {
        console.log(`✅ Dynamic field deleted permanently:`, fieldId);
        return { success: true };
      } else {
        console.error(`❌ Failed to delete dynamic field:`, response.data.error);
        return { success: false, error: response.data.error };
      }
    } catch (error) {
      console.error(`❌ Error deleting dynamic field:`, error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Eroare la ștergerea câmpului dinamic' 
      };
    }
  }
};

export default dynamicFieldsService;
