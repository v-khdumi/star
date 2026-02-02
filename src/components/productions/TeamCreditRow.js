// Individual credit row component with person/institution selector and credit type

import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';

const TeamCreditRow = ({
  credit,
  index,
  onUpdate,
  onDelete,
  onOpenPersonModal,
  onOpenInstitutionModal,
  readOnly = false,
  textSizeOverride,
  labelSizeOverride
}) => {
  // State for entity type toggle (person or institution)
  const [entityType, setEntityType] = useState(
    credit.person_id ? 'person' : credit.institution_id ? 'institution' : 'person'
  );

  // State for autocomplete
  const [personSearch, setPersonSearch] = useState('');
  const [institutionSearch, setInstitutionSearch] = useState('');
  const [personOptions, setPersonOptions] = useState([]);
  const [institutionOptions, setInstitutionOptions] = useState([]);
  const [creditTypeOptions, setCreditTypeOptions] = useState([]);
  
  // State for showing dropdowns
  const [showPersonDropdown, setShowPersonDropdown] = useState(false);
  const [showInstitutionDropdown, setShowInstitutionDropdown] = useState(false);
  const [showCreditTypeDropdown, setShowCreditTypeDropdown] = useState(false);

  // Load credit types on mount
  useEffect(() => {
    loadCreditTypes();
  }, []);

  const loadCreditTypes = async () => {
    try {
      const response = await axios.get(`${API_URL}/credit-types`);
      if (response.data.success) {
        setCreditTypeOptions(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error loading credit types:', error);
    }
  };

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

  // Search institutions
  useEffect(() => {
    if (institutionSearch.length >= 2) {
      searchInstitutions(institutionSearch);
    } else {
      setInstitutionOptions([]);
    }
  }, [institutionSearch]);

  const searchInstitutions = async (query) => {
    try {
      const response = await axios.get(`${API_URL}/institutions/search?q=${encodeURIComponent(query)}`);
      if (response.data.success) {
        setInstitutionOptions(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error searching institutions:', error);
    }
  };

  // Handle entity type switch
  const handleEntityTypeChange = (newType) => {
    setEntityType(newType);
    if (newType === 'person') {
      onUpdate(credit.id, { person_id: null, institution_id: null });
    } else {
      onUpdate(credit.id, { person_id: null, institution_id: null });
    }
  };

  // Handle person selection
  const handlePersonSelect = (person) => {
    onUpdate(credit.id, { person_id: person.id, institution_id: null });
    setShowPersonDropdown(false);
    setPersonSearch('');
  };

  // Handle institution selection
  const handleInstitutionSelect = (institution) => {
    onUpdate(credit.id, { person_id: null, institution_id: institution.id });
    setShowInstitutionDropdown(false);
    setInstitutionSearch('');
  };

  // Handle credit type selection
  const handleCreditTypeSelect = (creditType) => {
    onUpdate(credit.id, { credit_type: creditType });
    setShowCreditTypeDropdown(false);
  };

  // Handle credit type manual input
  const handleCreditTypeChange = (e) => {
    onUpdate(credit.id, { credit_type: e.target.value });
  };

  // Handle quick add person
  const handleQuickAddPerson = () => {
    onOpenPersonModal((newPerson) => {
      handlePersonSelect(newPerson);
    });
  };

  // Handle quick add institution
  const handleQuickAddInstitution = () => {
    onOpenInstitutionModal((newInstitution) => {
      handleInstitutionSelect(newInstitution);
    });
  };

  // Get display name for selected entity
  const getEntityDisplayName = () => {
    if (credit.person_id) {
      return `${credit.first_name || ''} ${credit.last_name || ''}`.trim() || '(selectați persoană)';
    }
    if (credit.institution_id) {
      return credit.institution_name || '(selectați instituție)';
    }
    return entityType === 'person' ? '(selectați persoană)' : '(selectați instituție)';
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

        <div className="flex-1 space-y-2">
          
          {/* Entity Type Toggle */}
          {!readOnly && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleEntityTypeChange('person')}
                className={`px-3 py-1 rounded text-xs font-medium ${
                  entityType === 'person'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Persoană
              </button>
              <button
                type="button"
                onClick={() => handleEntityTypeChange('institution')}
                className={`px-3 py-1 rounded text-xs font-medium ${
                  entityType === 'institution'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Instituție/Companie
              </button>
            </div>
          )}

          {/* Entity Selection */}
          <div className="grid grid-cols-2 gap-2">
            
            {/* Person/Institution Selector */}
            <div className="relative">
              <label className={`block ${labelSize} font-medium text-gray-700 mb-1`}>
                {entityType === 'person' ? 'Persoană' : 'Instituție/Companie'}
              </label>
              
              {readOnly ? (
                <div className={`${textSize} text-gray-900 py-2 px-3 bg-gray-50 rounded border border-gray-200`}>
                  {getEntityDisplayName()}
                </div>
              ) : (
                <>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      className={`flex-1 ${textSize} px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      placeholder={entityType === 'person' ? 'Caută persoană...' : 'Caută instituție...'}
                      value={entityType === 'person' ? personSearch : institutionSearch}
                      onChange={(e) => {
                        if (entityType === 'person') {
                          setPersonSearch(e.target.value);
                          setShowPersonDropdown(true);
                        } else {
                          setInstitutionSearch(e.target.value);
                          setShowInstitutionDropdown(true);
                        }
                      }}
                      onFocus={() => {
                        if (entityType === 'person') {
                          setShowPersonDropdown(true);
                        } else {
                          setShowInstitutionDropdown(true);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={entityType === 'person' ? handleQuickAddPerson : handleQuickAddInstitution}
                      className="px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-xs"
                      title={`Adaugă ${entityType === 'person' ? 'persoană' : 'instituție'} nouă`}
                    >
                      +
                    </button>
                  </div>

                  {/* Current selection display */}
                  {(credit.person_id || credit.institution_id) && (
                    <div className="mt-1 text-xs text-gray-600 bg-blue-50 px-2 py-1 rounded">
                      {getEntityDisplayName()}
                    </div>
                  )}

                  {/* Person Dropdown */}
                  {entityType === 'person' && showPersonDropdown && personOptions.length > 0 && (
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

                  {/* Institution Dropdown */}
                  {entityType === 'institution' && showInstitutionDropdown && institutionOptions.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded shadow-lg max-h-48 overflow-y-auto">
                      {institutionOptions.map((institution) => (
                        <button
                          key={institution.id}
                          type="button"
                          onClick={() => handleInstitutionSelect(institution)}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                        >
                          <div className="font-medium">{institution.name}</div>
                          {(institution.type || institution.city) && (
                            <div className="text-xs text-gray-500">
                              {[institution.type, institution.city].filter(Boolean).join(', ')}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Credit Type Selector */}
            <div className="relative">
              <label className={`block ${labelSize} font-medium text-gray-700 mb-1`}>
                Tip credit
              </label>
              
              {readOnly ? (
                <div className={`${textSize} text-gray-900 py-2 px-3 bg-gray-50 rounded border border-gray-200`}>
                  {credit.credit_type || '(selectați tip)'}
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    className={`w-full ${textSize} px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    placeholder="Ex: Regizor, Scenograf..."
                    value={credit.credit_type || ''}
                    onChange={handleCreditTypeChange}
                    onFocus={() => setShowCreditTypeDropdown(true)}
                  />

                  {/* Credit Type Dropdown */}
                  {showCreditTypeDropdown && creditTypeOptions.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded shadow-lg max-h-48 overflow-y-auto">
                      {creditTypeOptions
                        .filter(type => 
                          !credit.credit_type || 
                          type.toLowerCase().includes(credit.credit_type.toLowerCase())
                        )
                        .map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => handleCreditTypeSelect(type)}
                            className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                          >
                            {type}
                          </button>
                        ))}
                    </div>
                  )}
                </>
              )}
            </div>

          </div>
        </div>

        {/* Delete Button */}
        {!readOnly && (
          <button
            type="button"
            onClick={() => onDelete(credit.id)}
            className="text-red-500 hover:text-red-700 mt-2"
            title="Șterge credit"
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

export default TeamCreditRow;
