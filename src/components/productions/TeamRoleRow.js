// Individual role row component with actor selector and free-text role name

import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';

const TeamRoleRow = ({
  role,
  index,
  onUpdate,
  onDelete,
  onOpenPersonModal,
  readOnly = false,
  textSizeOverride,
  labelSizeOverride
}) => {
  // State for autocomplete
  const [personSearch, setPersonSearch] = useState('');
  const [personOptions, setPersonOptions] = useState([]);
  const [showPersonDropdown, setShowPersonDropdown] = useState(false);

  // Search persons
  useEffect(() => {
    if (personSearch.length >= 2) {
      searchPersons(personSearch);
    } else {
      setPersonOptions([]);
    }
  }, [personSearch]);

  const searchPersons = async (query) => {
    try {
      const response = await axios.get(`${API_URL}/persons/search?q=${encodeURIComponent(query)}`);
      if (response.data.success) {
        setPersonOptions(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error searching persons:', error);
    }
  };

  // Handle person selection
  const handlePersonSelect = (person) => {
    onUpdate(role.id, { person_id: person.id });
    setShowPersonDropdown(false);
    setPersonSearch('');
  };

  // Handle role name change
  const handleRoleNameChange = (e) => {
    onUpdate(role.id, { role_name: e.target.value });
  };

  // Handle quick add person
  const handleQuickAddPerson = () => {
    onOpenPersonModal((newPerson) => {
      handlePersonSelect(newPerson);
    });
  };

  // Get display name for selected actor
  const getActorDisplayName = () => {
    if (role.person_id) {
      return `${role.first_name || ''} ${role.last_name || ''}`.trim() || '(selectați actor)';
    }
    return '(selectați actor)';
  };

  const textSize = textSizeOverride || 'text-sm';
  const labelSize = labelSizeOverride || 'text-xs';

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        
        {/* Drag handle (placeholder for future drag-and-drop) */}
        {!readOnly && (
          <div className="flex items-center text-gray-400 cursor-move mt-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-8a2 2 0 1 0-.001-4.001A2 2 0 0 0 13 6zm0 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 14z"/>
            </svg>
          </div>
        )}

        <div className="flex-1 grid grid-cols-2 gap-3">
          
          {/* Actor Selector */}
          <div className="relative">
            <label className={`block ${labelSize} font-medium text-gray-700 mb-1`}>
              Actor
            </label>
            
            {readOnly ? (
              <div className={`${textSize} text-gray-900 py-2 px-3 bg-gray-50 rounded border border-gray-200`}>
                {getActorDisplayName()}
              </div>
            ) : (
              <>
                <div className="flex gap-1">
                  <input
                    type="text"
                    className={`flex-1 ${textSize} px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    placeholder="Caută actor..."
                    value={personSearch}
                    onChange={(e) => {
                      setPersonSearch(e.target.value);
                      setShowPersonDropdown(true);
                    }}
                    onFocus={() => setShowPersonDropdown(true)}
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddPerson}
                    className="px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-xs"
                    title="Adaugă actor nou"
                  >
                    +
                  </button>
                </div>

                {/* Current selection display */}
                {role.person_id && (
                  <div className="mt-1 text-xs text-gray-600 bg-blue-50 px-2 py-1 rounded">
                    {getActorDisplayName()}
                    {role.birth_year && ` (n. ${role.birth_year})`}
                  </div>
                )}

                {/* Person Dropdown */}
                {showPersonDropdown && personOptions.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded shadow-lg max-h-48 overflow-y-auto">
                    {personOptions.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => handlePersonSelect(person)}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                      >
                        <div className="font-medium">
                          {person.first_name} {person.last_name}
                        </div>
                        {person.birth_year && (
                          <div className="text-xs text-gray-500">n. {person.birth_year}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Role Name (Free Text) */}
          <div>
            <label className={`block ${labelSize} font-medium text-gray-700 mb-1`}>
              Rol
            </label>
            
            {readOnly ? (
              <div className={`${textSize} text-gray-900 py-2 px-3 bg-gray-50 rounded border border-gray-200`}>
                {role.role_name || '(rol nespecificat)'}
              </div>
            ) : (
              <input
                type="text"
                className={`w-full ${textSize} px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500`}
                placeholder="Ex: Hamlet, Zoe, Trahanache..."
                value={role.role_name || ''}
                onChange={handleRoleNameChange}
              />
            )}
          </div>

        </div>

        {/* Delete Button */}
        {!readOnly && (
          <button
            type="button"
            onClick={() => onDelete(role.id)}
            className="text-red-500 hover:text-red-700 mt-2"
            title="Șterge rol"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </button>
        )}

      </div>
    </div>
  );
};

export default TeamRoleRow;
