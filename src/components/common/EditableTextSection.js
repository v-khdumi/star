import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import RichTextEditor from './RichTextEditor';
import '../../styles/rich-text-content.css';

/**
 * Editable text section that shows rich text editor for admins and editors
 * and static display for other users
 */
const EditableTextSection = ({
  title,
  icon,
  content,
  placeholder = 'Acest câmp este gol.',
  type, // person, institution, production, work
  entityId,
  fieldName, // biography, description, etc.
  onContentUpdate,
  className = "bg-gray-50 rounded-lg p-3"
}) => {
  const { isAdmin, isEditor } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Check if user can edit (admin or editor)
  const canEdit = () => isAdmin() || isEditor();

  // Handle saving the content to the database
  const handleSave = async (newContent) => {
    setSaving(true);
    try {
      console.log('🔄 Saving content:', { 
        type, 
        entityId, 
        fieldName, 
        contentLength: newContent?.length || 0 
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
          content: newContent || ''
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
            content: newContent || ''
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
          onContentUpdate(fieldName, newContent);
        }
        setIsEditing(false);
        console.log('Content saved successfully');
      } else {
        throw new Error(result.message || 'Failed to save content');
      }
    } catch (error) {
      console.error('Error saving content:', error);
      alert(`Eroare la salvarea conținutului: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleEdit = () => {
    if (canEdit()) {
      setIsEditing(true);
    }
  };const handleClear = async () => {
    if (window.confirm('Sigur doriți să ștergeți conținutul? Această acțiune nu poate fi anulată.')) {
      try {
        setSaving(true);
        await handleSave('');
        // Update parent component that content was cleared
        if (onContentUpdate) {
          onContentUpdate(fieldName, '');
        }
      } catch (error) {
        console.error('Error clearing content:', error);
        alert('Eroare la ștergerea conținutului');
      } finally {
        setSaving(false);
      }
    }
  };  // Always show the section if user is admin/editor, or if there's content to display
  // This ensures admins/editors can always add content even if it doesn't exist
  if (!content && !canEdit()) {
    return null;
  }

  return (
    <div className={className}>
      {isEditing ? (
        <RichTextEditor
          value={content || ''}
          label={title}
          placeholder={placeholder}
          isEditing={true}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      ) : (
        <>          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-start justify-between group">
            <span className="flex items-center">
              {icon && <i className={`${icon} text-indigo-500 mr-2`}></i>}
              {title}
              {saving && (
                <span className="ml-2 text-xs text-gray-500 flex items-center">
                  <i className="fas fa-spinner fa-spin mr-1"></i>
                  Se salvează...
                </span>
              )}            </span>

            {canEdit() && content && (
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
                <button
                  onClick={handleClear}
                  disabled={saving}
                  className={`opacity-75 hover:opacity-100 transition-opacity duration-200 text-xs text-red-600 hover:text-red-800 flex items-center bg-red-50 hover:bg-red-100 px-2 py-1 rounded ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title="Șterge conținutul"
                >
                  <i className="fas fa-trash mr-1"></i>
                  Șterge
                </button>
              </div>
            )}
          </h3>

          {content ? (
            <div 
              className="text-gray-700 text-sm leading-relaxed rich-text-content"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          ) : (
            <div className="text-gray-500 text-xs italic">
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

export default EditableTextSection;
