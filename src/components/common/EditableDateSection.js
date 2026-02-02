import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

/**
 * Editable date section that shows date input for admins and editors
 * and static display for other users
 */
const EditableDateSection = ({
  title,
  icon,
  content,
  placeholder = 'Această dată nu este specificată.',
  type, // person, institution, production, work
  entityId,
  fieldName, // birth_date, death_date, etc.
  onContentUpdate,
  className = "bg-gray-50 rounded-lg p-3",
  compact = false
}) => {
  const { isAdmin, isEditor } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tempValue, setTempValue] = useState('');

  // Check if user can edit (admin or editor)
  const canEdit = () => isAdmin() || isEditor();

  // Format date for display
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ro-RO', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (e) {
      return dateString;
    }
  };

  // Format date for input (YYYY-MM-DD)
  const formatDateForInput = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (e) {
      return dateString;
    }
  };
  // Handle saving the date to the database
  const handleSave = async (newValue) => {
    setSaving(true);
    try {
      console.log('🔄 Saving date:', { 
        type, 
        entityId, 
        fieldName, 
        value: newValue 
      });
      
      const token = JSON.parse(localStorage.getItem('userData') || '{}').token;
      const requestBody = JSON.stringify({
        field: fieldName,
        content: newValue || null
      });
      
      // Try editor endpoint first, then fallback to admin
      let response = await fetch(`/api/editor/${type}/${entityId}/content`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: requestBody
      });

      // If editor endpoint returns 403, try admin endpoint
      if (response.status === 403) {
        console.log('Editor endpoint returned 403, trying admin endpoint...');
        response = await fetch(`/api/admin/${type}/${entityId}/content`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: requestBody
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save date');
      }

      const result = await response.json();
      console.log('✅ Date saved successfully:', result);
      
      // Update parent component state
      if (onContentUpdate) {
        onContentUpdate(fieldName, newValue);
      }
      
      setIsEditing(false);
      setTempValue('');
    } catch (error) {
      console.error('❌ Error saving date:', error);
      alert('Eroare la salvarea datei: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = () => {
    setTempValue(formatDateForInput(content));
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setTempValue('');
  };

  const handleSaveClick = () => {
    handleSave(tempValue);
  };
  const handleClear = async () => {
    if (window.confirm('Sigur doriți să ștergeți această dată?')) {
      await handleSave('');
    }
  };

  const displayValue = formatDateForDisplay(content);

  if (compact) {
    return (
      <div className="flex flex-col">
        <div className="text-gray-500 text-xs mb-1 flex items-center">
          {icon && <i className={`${icon} mr-2`}></i>}
          {title}:
        </div>
        <div className="text-gray-900 font-medium text-sm">          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                disabled={saving}
                placeholder="ex: 2023, Martie 2023, 15 martie 2023"
                className="px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={handleSaveClick}
                disabled={saving}
                className="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 disabled:opacity-50"
              >
                {saving ? '...' : '✓'}
              </button>
              <button
                onClick={handleCancel}
                disabled={saving}
                className="px-2 py-1 bg-gray-500 text-white text-xs rounded hover:bg-gray-600 disabled:opacity-50"
              >
                ✗
              </button>
            </div>
          ) : (
            <span className="flex items-center justify-between group">              {displayValue || (
                <span className="text-gray-500 italic text-xs">
                  {canEdit() ? (
                    <button onClick={handleEdit} className="text-indigo-600 hover:text-indigo-800 text-xs">
                      {placeholder}
                    </button>
                  ) : (
                    placeholder
                  )}
                </span>
              )}
              {canEdit() && displayValue && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={handleEdit}
                    className="text-xs text-indigo-600 hover:text-indigo-800 px-1"
                    title="Editează data"
                  >
                    <i className="fas fa-edit"></i>
                  </button>
                  <button
                    onClick={handleClear}
                    className="text-xs text-red-600 hover:text-red-800 px-1"
                    title="Șterge data"
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              )}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {isEditing ? (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start">
            {icon && <i className={`${icon} text-indigo-500 mr-2`}></i>}
            {title}
            {saving && (
              <span className="ml-2 text-xs text-gray-500 flex items-center">
                <i className="fas fa-spinner fa-spin mr-1"></i>
                Se salvează...
              </span>
            )}
          </h3>          <div className="space-y-3">
            <input
              type="text"
              value={tempValue}
              onChange={(e) => setTempValue(e.target.value)}
              disabled={saving}
              placeholder="ex: 2023, Martie 2023, 15 martie 2023"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveClick}
                disabled={saving}
                className={`px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {saving ? 'Se salvează...' : 'Salvează'}
              </button>
              <button
                onClick={handleCancel}
                disabled={saving}
                className={`px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Anulează
              </button>
            </div>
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
            {canEdit() && displayValue && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleEdit}
                  disabled={saving}
                  className={`opacity-75 hover:opacity-100 transition-opacity duration-200 text-xs text-indigo-600 hover:text-indigo-800 flex items-center bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title="Editează data"
                >
                  <i className="fas fa-edit mr-1"></i>
                  Editează
                </button>
                <button
                  onClick={handleClear}
                  disabled={saving}
                  className={`opacity-75 hover:opacity-100 transition-opacity duration-200 text-xs text-red-600 hover:text-red-800 flex items-center bg-red-50 hover:bg-red-100 px-2 py-1 rounded ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title="Șterge data"
                >
                  <i className="fas fa-trash mr-1"></i>
                  Șterge
                </button>
              </div>
            )}
          </h3>
          
          {displayValue ? (
            <div className="text-gray-700 text-sm leading-relaxed">
              {displayValue}
            </div>
          ) : (            <div className="text-gray-500 text-xs italic">
              {canEdit() ? (
                <button
                  onClick={handleEdit}
                  className="text-indigo-600 hover:text-indigo-800 not-italic text-xs"
                >
                  {placeholder}
                </button>
              ) : (
                placeholder
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EditableDateSection;
