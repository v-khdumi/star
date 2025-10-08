// PersonDropdownMultiple.js - Pentru gestionarea dropdown-urilor multiple cu persoane
import React, { useState, useEffect } from 'react';
import PersonDropdown from './PersonDropdown';

/**
 * PersonDropdownMultiple - Component pentru gestionarea unei liste de persoane
 * cu dropdown-uri pentru adăugare/selectare
 */
const PersonDropdownMultiple = ({
  label = "Persoane",
  name,
  value = [], // Array of person objects or IDs
  onChange,
  placeholder = "Caută persoane...",
  error,
  compact = false,
  className = '',
  showCreateButton = true,
  createButtonText = "Adaugă persoană nouă",
  maxItems = 10,
  allowDuplicates = false,
  showRoles = false, // Whether to allow role assignment
  roles = [], // Array of available roles
  required = false
}) => {
  const [selectedPersons, setSelectedPersons] = useState([]);
  const [newPersonInput, setNewPersonInput] = useState('');
  const [newPersonRole, setNewPersonRole] = useState('');

  // Initialize selected persons from value prop
  useEffect(() => {
    if (Array.isArray(value)) {
      setSelectedPersons(value);
    }
  }, [value]);

  // Handle person selection from dropdown
  const handlePersonSelect = (person) => {
    if (!person) return;

    // Check for duplicates if not allowed
    if (!allowDuplicates && selectedPersons.some(p => p.id === person.id)) {
      return;
    }

    // Check max items limit
    if (selectedPersons.length >= maxItems) {
      return;
    }

    const newPerson = {
      id: person.id,
      firstName: person.firstName || person.first_name,
      lastName: person.lastName || person.last_name,
      profession: person.profession || '',
      role: showRoles ? newPersonRole : undefined
    };

    const updatedPersons = [...selectedPersons, newPerson];
    setSelectedPersons(updatedPersons);
    setNewPersonInput('');
    setNewPersonRole('');

    // Notify parent component
    if (onChange) {
      onChange({ target: { name, value: updatedPersons } });
    }
  };

  // Handle person removal
  const handlePersonRemove = (personId) => {
    const updatedPersons = selectedPersons.filter(p => p.id !== personId);
    setSelectedPersons(updatedPersons);

    // Notify parent component
    if (onChange) {
      onChange({ target: { name, value: updatedPersons } });
    }
  };

  // Handle role change for existing person
  const handleRoleChange = (personId, newRole) => {
    const updatedPersons = selectedPersons.map(p => 
      p.id === personId ? { ...p, role: newRole } : p
    );
    setSelectedPersons(updatedPersons);

    // Notify parent component
    if (onChange) {
      onChange({ target: { name, value: updatedPersons } });
    }
  };

  return (
    <div className={`person-dropdown-multiple ${className}`}>
      {/* Label */}
      {label && (
        <label className={`block font-medium text-gray-700 mb-1 ${compact ? 'text-xs' : 'text-sm'}`}>
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Selected persons list */}
      {selectedPersons.length > 0 && (
        <div className={`mb-3 space-y-2 ${compact ? 'text-xs' : 'text-sm'}`}>
          {selectedPersons.map((person) => (
            <div
              key={person.id}
              className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-md p-2"
            >
              <div className="flex items-center space-x-2 flex-1 min-w-0">
                {/* Person info */}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-blue-900 truncate">
                    {person.firstName} {person.lastName}
                  </div>
                  {person.profession && (
                    <div className="text-blue-600 text-xs truncate">
                      {person.profession}
                    </div>
                  )}
                </div>

                {/* Role selector if enabled */}
                {showRoles && roles.length > 0 && (
                  <select
                    value={person.role || ''}
                    onChange={(e) => handleRoleChange(person.id, e.target.value)}
                    className={`border border-blue-300 bg-white rounded text-blue-700 ${compact ? 'text-xs py-1 px-2' : 'text-sm py-1 px-2'}`}
                  >
                    <option value="">Fără rol</option>
                    {roles.map((role, index) => (
                      <option key={index} value={role}>{role}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Remove button */}
              <button
                type="button"
                onClick={() => handlePersonRemove(person.id)}
                className="ml-2 text-blue-600 hover:text-blue-800 focus:outline-none"
                title="Elimină persoana"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add new person section */}
      {selectedPersons.length < maxItems && (
        <div className="space-y-2">
          {/* Role selector if enabled */}
          {showRoles && roles.length > 0 && (
            <select
              value={newPersonRole}
              onChange={(e) => setNewPersonRole(e.target.value)}
              className={`w-full border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 ${compact ? 'text-xs py-1 px-2' : 'text-sm py-2 px-3'}`}
            >
              <option value="">Selectează rol (opțional)</option>
              {roles.map((role, index) => (
                <option key={index} value={role}>{role}</option>
              ))}
            </select>
          )}

          {/* Person dropdown */}
          <PersonDropdown
            name={`${name}_new`}
            value={newPersonInput}
            onChange={(e) => setNewPersonInput(e.target.value)}
            onPersonSelect={handlePersonSelect}
            placeholder={placeholder}
            compact={compact}
            showCreateButton={showCreateButton}
            createButtonText={createButtonText}
            allowClear={true}
          />
        </div>
      )}

      {/* Info text */}
      <div className={`mt-1 text-gray-500 ${compact ? 'text-xs' : 'text-sm'}`}>
        {selectedPersons.length}/{maxItems} persoane selectate
        {!allowDuplicates && ' (fără duplicate)'}
      </div>

      {/* Error message */}
      {error && (
        <p className={`mt-1 text-red-600 ${compact ? 'text-xs' : 'text-sm'}`}>
          {error}
        </p>
      )}
    </div>
  );
};

export default PersonDropdownMultiple;
