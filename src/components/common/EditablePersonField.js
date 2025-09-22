import React, { useState, useEffect } from 'react';
import PersonDropdown from './PersonDropdown';
import { useAuth } from '../../context/AuthContext';

/**
 * EditablePersonField - Component for displaying and editing person fields inline
 * Similar to EditableTextSection but specialized for person selection
 */
const EditablePersonField = ({
  title,
  icon = "fas fa-user",
  content = '', // Current person name/id
  fieldName,
  onContentUpdate = () => {},
  placeholder = "Nu este înregistrat.",
  compact = false,
  disabled = false,
  className = ''
}) => {
  const { canManageContent } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [displayName, setDisplayName] = useState(content || '');

  useEffect(() => {
    setDisplayName(content || '');
  }, [content]);

  const handlePersonSelect = (person) => {
    if (person) {
      const personName = `${person.firstName || person.first_name} ${person.lastName || person.last_name}`.trim();
      setDisplayName(personName);
      setSelectedPersonId(person.id);
      
      // Update the field with the person's name
      onContentUpdate(fieldName, personName);
      setIsEditing(false);
    }
  };

  const handleClear = () => {
    setDisplayName('');
    setSelectedPersonId('');
    onContentUpdate(fieldName, '');
    setIsEditing(false);
  };

  const handleEdit = () => {
    if (canManageContent && !disabled) {
      setIsEditing(true);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setDisplayName(content || '');
  };

  if (!canManageContent()) {
    // Read-only mode for non-editors
    return (
      <div className={`flex items-start ${compact ? 'text-xs' : 'text-sm'} ${className}`}>
        <div className="text-gray-500 w-28 flex-shrink-0 flex items-center">
          <i className={`${icon} mr-1`}></i>
          {title}:
        </div>
        <div className="text-gray-900 font-medium flex-1">
          {displayName || placeholder}
        </div>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className={`${compact ? 'text-xs' : 'text-sm'} ${className}`}>
        <div className="flex items-center mb-2">
          <i className={`${icon} text-indigo-500 mr-2`}></i>
          <span className="font-medium text-gray-700">{title}</span>
        </div>
        
        <div className="ml-6">
          <PersonDropdown
            name={fieldName}
            value={selectedPersonId}
            onPersonSelect={handlePersonSelect}
            placeholder={`Selectează ${title.toLowerCase()}...`}
            compact={true}
            showCreateButton={true}
            canCreateNew={true}
            createButtonText="Adaugă persoană nouă"
          />
          
          <div className="flex items-center space-x-2 mt-2">
            <button
              onClick={handleCancel}
              className="px-3 py-1 text-xs text-gray-600 hover:text-gray-800 border border-gray-300 rounded transition-colors"
            >
              <i className="fas fa-times mr-1"></i>
              Anulează
            </button>
            
            {displayName && (
              <button
                onClick={handleClear}
                className="px-3 py-1 text-xs text-red-600 hover:text-red-800 border border-red-300 rounded transition-colors"
              >
                <i className="fas fa-trash mr-1"></i>
                Șterge
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Display mode with edit capability
  return (
    <div className={`flex items-start ${compact ? 'text-xs' : 'text-sm'} ${className}`}>
      <div className="text-gray-500 w-28 flex-shrink-0 flex items-center">
        <i className={`${icon} mr-1`}></i>
        {title}:
      </div>
      <div 
        className="text-gray-900 font-medium flex-1 cursor-pointer hover:text-indigo-600 transition-colors"
        onClick={handleEdit}
        title="Click pentru a edita"
      >
        {displayName || (
          <span className="text-gray-400 italic">{placeholder}</span>
        )}
        {canManageContent && !disabled && (
          <i className="fas fa-edit text-gray-400 hover:text-indigo-500 ml-2 opacity-0 group-hover:opacity-100 transition-opacity"></i>
        )}
      </div>
    </div>
  );
};

export default EditablePersonField;
