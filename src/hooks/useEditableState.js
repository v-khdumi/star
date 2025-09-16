import { useState, useCallback, useRef } from 'react';

export const useEditableState = (initialData = {}, onSave = null, onCancel = null) => {
  const [data, setData] = useState(initialData);
  const [originalData, setOriginalData] = useState(initialData);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const timeoutRef = useRef(null);

  // Update data and check for changes
  const updateData = useCallback((newData) => {
    setData(newData);
    
    // Check if there are changes
    const changed = JSON.stringify(newData) !== JSON.stringify(originalData);
    setHasChanges(changed);
  }, [originalData]);

  // Update single field
  const updateField = useCallback((fieldName, value) => {
    setData(prev => {
      const newData = { ...prev, [fieldName]: value };
      
      // Check if there are changes
      const changed = JSON.stringify(newData) !== JSON.stringify(originalData);
      setHasChanges(changed);
      
      return newData;
    });
  }, [originalData]);

  // Save changes
  const saveChanges = useCallback(async () => {
    if (!onSave || saving || !hasChanges) return;
    
    try {
      setSaving(true);
      await onSave(data);
      setOriginalData(data);
      setHasChanges(false);
    } catch (error) {
      console.error('Error saving changes:', error);
      throw error;
    } finally {
      setSaving(false);
    }
  }, [data, onSave, saving, hasChanges]);

  // Cancel changes
  const cancelChanges = useCallback(() => {
    setData(originalData);
    setHasChanges(false);
    
    if (onCancel) {
      onCancel();
    }
  }, [originalData, onCancel]);

  // Reset with new initial data
  const resetData = useCallback((newInitialData) => {
    setData(newInitialData);
    setOriginalData(newInitialData);
    setHasChanges(false);
  }, []);

  // Auto-save after delay (optional)
  const scheduleAutoSave = useCallback((delay = 5000) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    if (hasChanges) {
      timeoutRef.current = setTimeout(saveChanges, delay);
    }
  }, [hasChanges, saveChanges]);

  return {
    data,
    originalData,
    hasChanges,
    saving,
    updateData,
    updateField,
    saveChanges,
    cancelChanges,
    resetData,
    scheduleAutoSave
  };
};

export default useEditableState;
