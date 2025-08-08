import { useState, useEffect, useCallback } from 'react';
import apiClient from '../services/apiClient';
import dynamicFieldsService from '../services/dynamicFieldsService';

/**
 * Hook pentru gestionarea câmpurilor dinamice de formular
 * @param {string} entityType - Tipul entității (person, work, production, institution)
 * @returns {Object} - Obiect cu câmpurile, metodele de încărcare și starea
 */
export const useDynamicFields = (entityType) => {
  const [fields, setFields] = useState([]);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const loadFields = useCallback(async () => {
    if (!entityType) {
      setFields([]);
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.get(`/editor/form-fields/${entityType}`);
      
      if (response.data.success) {
        // Pentru useDynamicFields, folosim doar câmpurile active și personalizate
        const activeFields = response.data.data
          .filter(field => field.is_active && field.custom)
          .sort((a, b) => (a.display_order || 999) - (b.display_order || 999));
        
        setFields(activeFields);
        
        // Inițializează valorile
        const initialValues = {};
        activeFields.forEach(field => {
          switch (field.field_type) {
            case 'checkbox':
              initialValues[field.field_id] = false;
              break;
            case 'number':
              initialValues[field.field_id] = '';
              break;
            default:
              initialValues[field.field_id] = '';
          }
        });
        setValues(initialValues);
      }
    } catch (err) {
      console.error(`Error loading dynamic fields for ${entityType}:`, err);
      setError(err.response?.data?.error || 'Eroare la încărcarea câmpurilor');
    } finally {
      setLoading(false);
    }
  }, [entityType]);

  // Adaugă listener pentru actualizări de câmpuri
  useEffect(() => {
    loadFields();
    
    // Listener pentru actualizări din admin panel
    const handleFieldsUpdated = (event) => {
      if (event.detail.entityType === entityType) {
        console.log(`🔄 Reloading fields for ${entityType} due to admin update`);
        loadFields();
      }
    };
    
    window.addEventListener('formFieldsUpdated', handleFieldsUpdated);
    
    return () => {
      window.removeEventListener('formFieldsUpdated', handleFieldsUpdated);
    };
  }, [loadFields, entityType]);

  /**
   * Separă câmpurile în categorii pentru organizarea în tabs
   */
  const getFieldsByCategory = () => {
    const categories = {
      basic: fields.filter(field => 
        ['text', 'email', 'url', 'number', 'date'].includes(field.field_type) &&
        !field.field_id.includes('description') &&
        !field.field_id.includes('biography')
      ),
      description: fields.filter(field => 
        field.field_type === 'textarea' ||
        field.field_id.includes('description') ||
        field.field_id.includes('biography')
      ),
      external: fields.filter(field => 
        field.field_type === 'url' ||
        field.field_id.includes('url') ||
        field.field_id.includes('link')
      ),
      other: fields.filter(field => 
        ['select', 'checkbox'].includes(field.field_type)
      )
    };

    return categories;
  };

  /**
   * Generează valorile inițiale pentru formData pe baza câmpurilor dinamice
   */
  const getInitialFormData = (existingData = {}) => {
    const dynamicData = {};
    
    fields.forEach(field => {
      const value = existingData[field.field_id];
      
      switch (field.field_type) {
        case 'checkbox':
          dynamicData[field.field_id] = value || false;
          break;
        case 'number':
          dynamicData[field.field_id] = value || 0;
          break;
        case 'select':
          dynamicData[field.field_id] = value || '';
          break;
        default:
          dynamicData[field.field_id] = value || '';
      }
    });

    return dynamicData;
  };  /**
   * Validează câmpurile dinamice conform regulilor definite
   */
  const validateFields = () => {
    const errors = {};
    let isValid = true;

    fields.forEach(field => {
      if (field.required) {
        const value = values[field.field_id];
        
        if (!value || (typeof value === 'string' && value.trim() === '')) {
          errors[field.field_id] = `${field.label} este obligatoriu`;
          isValid = false;
        }
      }

      // Validări specifice pentru tipurile de câmpuri
      const value = values[field.field_id];
      if (value && typeof value === 'string' && value.trim() !== '') {
        switch (field.field_type) {
          case 'email':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
              errors[field.field_id] = `${field.label} trebuie să fie o adresă de email validă`;
              isValid = false;
            }
            break;
          case 'url':
            try {
              new URL(value);
            } catch {
              errors[field.field_id] = `${field.label} trebuie să fie un URL valid`;
              isValid = false;
            }
            break;
          case 'number':
            if (isNaN(value)) {
              errors[field.field_id] = `${field.label} trebuie să fie un număr valid`;
              isValid = false;
            }
            break;
        }
      }
    });

    return { isValid, errors };
  };

  /**
   * Validează câmpurile dinamice pe baza unui obiect de date
   * Folosit în formData din componente
   */
  const validateDynamicFields = (formData) => {
    const errors = {};
    
    fields.forEach(field => {
      if (field.required) {
        const value = formData[field.field_id];
        
        if (!value || (typeof value === 'string' && value.trim() === '')) {
          errors[field.field_id] = `${field.label} este obligatoriu`;
        }
      }

      // Validări specifice pentru tipurile de câmpuri
      const value = formData[field.field_id];
      if (value && typeof value === 'string' && value.trim() !== '') {
        switch (field.field_type) {
          case 'email':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
              errors[field.field_id] = `${field.label} trebuie să fie o adresă de email validă`;
            }
            break;
          case 'url':
            try {
              new URL(value);
            } catch {
              errors[field.field_id] = `${field.label} trebuie să fie un URL valid`;
            }
            break;
          case 'number':
            if (isNaN(value)) {
              errors[field.field_id] = `${field.label} trebuie să fie un număr valid`;
            }
            break;
        }
      }
    });    return errors;
  };

  /**
   * Salvează valorile câmpurilor dinamice pentru o entitate
   */
  const saveFieldValues = async (entityType, entityId, fieldValues = values) => {
    return await dynamicFieldsService.saveFieldValues(entityType, entityId, fieldValues);
  };

  /**
   * Încarcă valorile câmpurilor dinamice pentru o entitate și le setează în state
   */
  const loadFieldValues = async (entityType, entityId) => {
    const result = await dynamicFieldsService.loadFieldValues(entityType, entityId);
    if (result.success) {
      setValues(result.values);
    }
    return result;
  };  return {
    fields,
    values,
    setValues,
    loading,
    error,
    loadFields,
    getFieldsByCategory,
    getInitialFormData,
    validateFields,
    validateDynamicFields,
    saveFieldValues,
    loadFieldValues
  };
};

export default useDynamicFields;
