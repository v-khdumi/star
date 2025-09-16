import React, { useState, useEffect, useCallback } from 'react';
import GalleryManager from './GalleryManager';
import EditableFooter from '../common/EditableFooter';
import { useAuth } from '../../context/AuthContext';

const EnhancedGalleryManager = ({ 
  entityType, 
  entityId, 
  gallery = [], 
  onGalleryUpdate = () => {},
  currentMainImage = null,
  onMainImageChange = () => {},
  showMainImageSelector = true,
  autoSave = true,
  className = ""
}) => {
  const { canManageContent } = useAuth();
  const [localGallery, setLocalGallery] = useState(gallery);
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(null);
  // Update local gallery when prop changes - only update if actually different
  useEffect(() => {
    if (JSON.stringify(gallery) !== JSON.stringify(localGallery)) {
      setLocalGallery(gallery);
      setHasChanges(false);
      setPendingChanges(null);
    }
  }, [gallery]); // Remove localGallery from dependencies to prevent loops

  // Handle gallery updates with change tracking
  const handleGalleryUpdate = useCallback((newGallery) => {
    setLocalGallery(newGallery);
    setHasChanges(true);
    setPendingChanges({ type: 'gallery', data: newGallery });
  }, []);

  // Handle main image changes with change tracking  
  const handleMainImageChange = useCallback((imageData) => {
    setHasChanges(true);
    setPendingChanges({ type: 'mainImage', data: imageData });
  }, []);

  // Save all pending changes
  const saveChanges = useCallback(async () => {
    if (!pendingChanges || saving) return;
    
    try {
      setSaving(true);
      
      if (pendingChanges.type === 'gallery') {
        await onGalleryUpdate(pendingChanges.data);
      } else if (pendingChanges.type === 'mainImage') {
        await onMainImageChange(pendingChanges.data);
      }
      
      setHasChanges(false);
      setPendingChanges(null);
    } catch (error) {
      console.error('Error saving gallery changes:', error);
      throw error;
    } finally {
      setSaving(false);
    }
  }, [pendingChanges, saving, onGalleryUpdate, onMainImageChange]);

  // Cancel changes
  const cancelChanges = useCallback(() => {
    setLocalGallery(gallery);
    setHasChanges(false);
    setPendingChanges(null);
  }, [gallery]);
  // Auto-save if enabled (optional feature for future) - Fixed dependencies
  useEffect(() => {
    if (autoSave && hasChanges && pendingChanges && !saving) {
      const autoSaveTimeout = setTimeout(() => {
        saveChanges();
      }, 3000);
      return () => clearTimeout(autoSaveTimeout);
    }
  }, [autoSave, hasChanges, pendingChanges, saving]); // Removed saveChanges to prevent loops

  if (!canManageContent()) {
    // For non-admin users, just show the gallery without editing capabilities
    return (
      <GalleryManager 
        entityType={entityType}
        entityId={entityId}
        gallery={gallery}
        onGalleryUpdate={() => {}}
        currentMainImage={currentMainImage}
        onMainImageChange={() => {}}
        showMainImageSelector={false}
        className={className}
      />
    );
  }

  return (
    <div className={`relative ${className}`}>
      <GalleryManager 
        entityType={entityType}
        entityId={entityId}
        gallery={localGallery}
        onGalleryUpdate={handleGalleryUpdate}
        currentMainImage={currentMainImage}
        onMainImageChange={handleMainImageChange}
        showMainImageSelector={showMainImageSelector}
      />
      
      <EditableFooter
        onSave={saveChanges}        onCancel={cancelChanges}
        saving={saving}
        hasChanges={hasChanges}
        saveButtonText="Salvează modificările"
        cancelButtonText="Anulează"
        autoSaveMessage="Modificările sunt salvate automat când faceți clic pe Salvează."
      />
    </div>
  );
};

export default EnhancedGalleryManager;
