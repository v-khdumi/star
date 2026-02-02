import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

/**
 * Editable dropdown section for fields like qualification, profession, sex, etc.
 * Shows dropdown for admins and editors, and static display for other users
 */
const EditableDropdownSection = ({
  title,
  icon,
  content,
  options = [], // Array of {value, label} objects
  placeholder = 'Selectați o opțiune...',
  type, // person, institution, production, work
  entityId,
  fieldName,
  onContentUpdate,
  className = "bg-gray-50 rounded-lg p-3"
}) => {
  const { isAdmin, isEditor } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedValue, setSelectedValue] = useState(
    typeof content === 'boolean' ? content : (content || '')
  );

  // Check if user can edit (admin or editor)
  const canEdit = () => isAdmin() || isEditor();

  // Handle saving the content to the database
  const handleSave = async () => {
    setSaving(true);
    try {
      console.log('🔄 Saving dropdown content:', { 
        type, 
        entityId, 
        fieldName, 
        newValue: selectedValue 
      });
      
      // Try editor endpoint first (works for both editors and admins)
      // Then fall back to admin endpoint if editor endpoint fails with 403
      let response = await fetch(`/api/editor/${type}/${entityId}/content`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(localStorage.getItem('userData') || '{}').token}`
        },
        body: JSON.stringify({
          field: fieldName,
          content: selectedValue || ''
        })
      });

      // If editor endpoint returns 403, try admin endpoint
      if (response.status === 403) {
        console.log('🔄 Editor endpoint returned 403, trying admin endpoint...');
        response = await fetch(`/api/admin/${type}/${entityId}/content`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${JSON.parse(localStorage.getItem('userData') || '{}').token}`
          },
          body: JSON.stringify({
            field: fieldName,
            content: selectedValue || ''
          })
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save content');
      }

      const result = await response.json();
      
      if (result.success) {
        // Update the parent component's state
        if (onContentUpdate) {
          onContentUpdate(fieldName, selectedValue);
        }
        setIsEditing(false);
        console.log('Dropdown content saved successfully');
      } else {
        throw new Error(result.message || 'Failed to save content');
      }
    } catch (error) {
      console.error('Error saving dropdown content:', error);
      alert(`Eroare la salvarea conținutului: ${error.message}`);
      // Revert to original value on error
      setSelectedValue(content || '');
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = () => {
    const resetValue = typeof content === 'boolean' ? content : (content || '');
    setSelectedValue(resetValue);
    setIsEditing(false);
  };
  const handleEdit = () => {
    if (canEdit()) {
      // Initialize selectedValue with proper conversion for booleans
      const initialValue = typeof content === 'boolean' ? content : (content || '');
      setSelectedValue(initialValue);
      setIsEditing(true);
    }
  };

  const handleClear = async () => {
    if (window.confirm('Sigur doriți să ștergeți conținutul? Această acțiune nu poate fi anulată.')) {
      try {
        setSaving(true);
        setSelectedValue('');
        
        // Try editor endpoint first, then admin endpoint
        let response = await fetch(`/api/editor/${type}/${entityId}/content`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${JSON.parse(localStorage.getItem('userData') || '{}').token}`
          },
          body: JSON.stringify({
            field: fieldName,
            content: ''
          })
        });

        if (response.status === 403) {
          response = await fetch(`/api/admin/${type}/${entityId}/content`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${JSON.parse(localStorage.getItem('userData') || '{}').token}`
            },
            body: JSON.stringify({
              field: fieldName,
              content: ''
            })
          });
        }

        if (!response.ok) {
          throw new Error('Failed to clear content');
        }

        const result = await response.json();
        if (result.success && onContentUpdate) {
          onContentUpdate(fieldName, '');
        }
      } catch (error) {
        console.error('Error clearing content:', error);
        alert('Eroare la ștergerea conținutului');
        setSelectedValue(content || ''); // Revert on error
      } finally {
        setSaving(false);
      }
    }
  };

  // Always show the section if user is admin/editor, or if there's content to display
  if (!content && !canEdit()) {
    return null;
  }// Get display label for current value
  const getDisplayValue = (value) => {
    if (value === null || value === undefined) return null;
    
    // Handle boolean values
    if (typeof value === 'boolean') {
      const option = options.find(opt => opt.value === value);
      return option ? option.label : (value ? 'Da' : 'Nu');
    }
    
    // Handle other values with flexible matching
    const option = options.find(opt => 
      opt.value === value || 
      opt.value === Number(value) || // Convert to number if possible
      String(opt.value) === String(value)
    );
    return option ? option.label : value;
  };

  return (
    <div className={className}>
      {isEditing ? (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-start">
            {icon && <i className={`${icon} text-indigo-500 mr-2`}></i>}
            {title}
          </h3>
            <select
            value={selectedValue === true ? 'true' : selectedValue === false ? 'false' : selectedValue}
            onChange={(e) => {
              let value = e.target.value;
              // Convert string values back to appropriate types
              if (value === 'true') value = true;
              else if (value === 'false') value = false;
              else if (!isNaN(value) && value !== '') value = Number(value);
              setSelectedValue(value);
            }}
            className="w-full py-2 px-3 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm hover:border-gray-400 transition-colors text-sm mb-3"
            disabled={saving}
          >
            <option value="">{placeholder}</option>
            {options.map((option, index) => (
              <option 
                key={index} 
                value={typeof option.value === 'boolean' ? String(option.value) : option.value}
              >
                {option.label}
              </option>
            ))}
          </select>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className={`px-3 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-700 flex items-center ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {saving ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-1"></i>
                  Se salvează...
                </>
              ) : (
                <>
                  <i className="fas fa-save mr-1"></i>
                  Salvează
                </>
              )}
            </button>
            <button
              onClick={handleCancel}
              disabled={saving}
              className="px-3 py-1.5 bg-gray-600 text-white text-xs rounded hover:bg-gray-700"
            >
              <i className="fas fa-times mr-1"></i>
              Anulează
            </button>
          </div>
        </div>
      ) : (
        <>
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start justify-between group">
            <span className="flex items-center">
              {icon && <i className={`${icon} text-indigo-500 mr-2`}></i>}
              {title}
              {saving && (
                <span className="ml-2 text-xs text-gray-500 flex items-center">
                  <i className="fas fa-spinner fa-spin mr-1"></i>
                  Se salvează...
                </span>
              )}
            </span>
            
            {canEdit() && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleEdit}
                  disabled={saving}
                  className={`opacity-75 hover:opacity-100 transition-opacity duration-200 text-xs text-indigo-600 hover:text-indigo-800 flex items-center bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title="Editează conținutul"
                >
                  <i className="fas fa-edit mr-1"></i>
                  Editează
                </button>
                {content && (
                  <button
                    onClick={handleClear}
                    disabled={saving}
                    className={`opacity-75 hover:opacity-100 transition-opacity duration-200 text-xs text-red-600 hover:text-red-800 flex items-center bg-red-50 hover:bg-red-100 px-2 py-1 rounded ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="Șterge conținutul"
                  >
                    <i className="fas fa-trash mr-1"></i>
                    Șterge
                  </button>
                )}
              </div>
            )}
          </h3>
          
          {content ? (
            <div className="text-gray-700 text-sm">
              {getDisplayValue(content)}
            </div>          ) : (
            <div className="text-gray-500 text-xs italic">
              {canEdit() ? (
                <button
                  onClick={handleEdit}
                  className="text-indigo-600 hover:text-indigo-800 not-italic text-xs"
                >
                  Nu este selectată nicio opțiune. Faceți clic pentru a selecta.
                </button>
              ) : (
                'Nu este selectată nicio opțiune.'
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EditableDropdownSection;
