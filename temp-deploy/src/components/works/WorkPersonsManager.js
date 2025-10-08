import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import StandardButton from '../common/StandardButton';
import PersonCreateModal from '../modals/PersonCreateModal';
import PersonDropdown from '../common/PersonDropdown';
import apiClient from '../../services/apiClient';

const WorkPersonsManager = ({ 
  workId,
  relatedPersons = [],
  onPersonsUpdated
}) => {  const [selectedPersons, setSelectedPersons] = useState([]);
  const [currentPersons, setCurrentPersons] = useState([]); // Saved persons from database
  const [availablePersons, setAvailablePersons] = useState([]); // All persons (saved + newly selected)
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);  // Initialize current persons from props
  useEffect(() => {
    console.log('🔍👥 WorkPersonsManager: useEffect triggered');
    console.log('🔍👥 WorkPersonsManager: Received props:', { 
      workId, 
      relatedPersonsCount: relatedPersons?.length, 
      relatedPersonsType: typeof relatedPersons,
      isArray: Array.isArray(relatedPersons),
      relatedPersons: relatedPersons?.slice(0, 3) // Show first 3 for debugging
    });
    
    if (!workId) {
      console.log('⚠️👥 WorkPersonsManager: No workId provided, skipping initialization');
      return;
    }

    const safeRelatedPersons = Array.isArray(relatedPersons) ? relatedPersons : [];
    console.log('✅👥 WorkPersonsManager: Initializing with related persons:', safeRelatedPersons.length, 'persons');
    console.log('🎯👥 WorkPersonsManager: Setting component state...');
    
    // Always set the current state based on the provided related persons
    setCurrentPersons(safeRelatedPersons);
    setSelectedPersons(safeRelatedPersons.map(person => person.id));
    setAvailablePersons(safeRelatedPersons); // Initialize available persons
    
    if (safeRelatedPersons.length > 0) {
      console.log('📋👥 WorkPersonsManager: Initialized with persons:', safeRelatedPersons.map(p => `${p.first_name} ${p.last_name} (${p.id})`));
    } else {
      console.log('📋👥 WorkPersonsManager: Initialized with empty persons list');
    }
    console.log('✅👥 WorkPersonsManager: State initialization complete');
  }, [workId, relatedPersons]);  const handleAddPerson = (person) => {
    const safeSelectedPersons = Array.isArray(selectedPersons) ? selectedPersons : [];
    if (!person || safeSelectedPersons.includes(person.id)) {
      console.log('Person already exists or is null:', person);
      return; // Person already exists
    }

    console.log('Adding person to selection:', person);

    // Update selectedPersons
    setSelectedPersons(prev => {
      const safePrev = Array.isArray(prev) ? prev : [];
      return [...safePrev, person.id];
    });

    // Add person to availablePersons if not already there, with isNewlyAdded flag
    setAvailablePersons(prev => {
      const safePrev = Array.isArray(prev) ? prev : [];
      if (safePrev.find(p => p.id === person.id)) {
        return safePrev; // Already exists
      }
      return [...safePrev, {
        ...person,
        isNewlyAdded: true // Flag to indicate this person was just added
      }];
    });
  };

  const handleSavePersons = async () => {
    if (!workId) return;

    setSaving(true);
    setMessage(null);    try {
      const safeCurrentPersons = Array.isArray(currentPersons) ? currentPersons : [];
      const safeSelectedPersons = Array.isArray(selectedPersons) ? selectedPersons : [];
      const currentPersonIds = safeCurrentPersons.map(person => person.id);
      const toAdd = safeSelectedPersons.filter(id => !currentPersonIds.includes(id));
      const toRemove = currentPersonIds.filter(id => !safeSelectedPersons.includes(id));// Remove persons that are no longer selected
      for (const personId of toRemove) {
        await apiClient.delete(`/persons/${personId}/works/${workId}`);
      }

      // Add new persons
      for (const personId of toAdd) {
        await apiClient.post(`/persons/${personId}/works`, {
          workId: workId
        });
      }

      setMessage({
        type: 'success',
        text: 'Persoanele asociate au fost actualizate cu succes!'
      });      // Update current persons state by fetching the updated persons
      try {
        const personsResponse = await apiClient.get(`/works/${workId}/persons`);
        let updatedPersons = [];
        
        if (personsResponse.data && Array.isArray(personsResponse.data)) {
          console.log('🔄👥 WorkPersonsManager: Updating state after save with direct array', personsResponse.data.length, 'persons');
          updatedPersons = personsResponse.data;
        } else if (personsResponse.data && personsResponse.data.success && Array.isArray(personsResponse.data.persons)) {
          console.log('🔄👥 WorkPersonsManager: Updating state after save with persons field', personsResponse.data.persons.length, 'persons');
          updatedPersons = personsResponse.data.persons;
        }
        
        if (updatedPersons.length >= 0) {
          // Clear isNewlyAdded flags after successful save
          const clearedPersons = updatedPersons.map(person => ({
            ...person,
            isNewlyAdded: false
          }));
          setCurrentPersons(clearedPersons);
          setAvailablePersons(clearedPersons); // Also update available persons
          setSelectedPersons(clearedPersons.map(person => person.id)); // Update selected persons
          
          if (onPersonsUpdated) {
            onPersonsUpdated(clearedPersons);
          }
        }
      } catch (fetchError) {
        console.warn('Could not fetch updated persons:', fetchError);
      }
    } catch (error) {
      console.error('Error saving persons:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || error.message || 'Eroare la salvarea persoanelor asociate'
      });
    } finally {
      setSaving(false);
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    }
  };  const handleRemovePerson = (personId) => {
    // Only update selectedPersons - currentPersons represents the saved state
    setSelectedPersons(prev => {
      const safePrev = Array.isArray(prev) ? prev : [];
      return safePrev.filter(id => id !== personId);
    });
  };  const hasChanges = () => {
    const safeCurrentPersons = Array.isArray(currentPersons) ? currentPersons : [];
    const safeSelectedPersons = Array.isArray(selectedPersons) ? selectedPersons : [];
    const safeAvailablePersons = Array.isArray(availablePersons) ? availablePersons : [];
    
    const currentPersonIds = safeCurrentPersons.map(person => person.id).sort();
    const selectedPersonIds = [...safeSelectedPersons].sort();
    
    // Show save button if there are newly added persons or if selection changed
    const hasNewlyAdded = safeAvailablePersons.some(person => person.isNewlyAdded);
    const selectionChanged = JSON.stringify(currentPersonIds) !== JSON.stringify(selectedPersonIds);
    
    return hasNewlyAdded || selectionChanged || safeSelectedPersons.length > 0;
  };return (
    <StandardCard>
      <div className="p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-center">
          <i className="fas fa-users text-indigo-500 mr-2"></i>
          Gestionează persoanele asociate
        </h3>
        {hasChanges() && (
          <StandardButton
            onClick={handleSavePersons}
            disabled={saving}
            variant="primary"
            size="sm"
            icon={saving ? "fas fa-spinner fa-spin" : "fas fa-save"}
          >
            {saving ? 'Salvez...' : 'Salvează modificările'}
          </StandardButton>
        )}
      </div>
      
      {/* Message display */}
      {message && (
        <div className={`mb-4 p-3 rounded-md text-sm ${
          message.type === 'success' 
            ? 'bg-green-100 text-green-700 border border-green-200' 
            : 'bg-red-100 text-red-700 border border-red-200'
        }`}>
          <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} mr-2`}></i>
          {message.text}
        </div>
      )}
        <div className="text-sm text-gray-600 mb-4">
        Selectează persoanele care sunt asociate cu această lucrare (autori, colaboratori etc.)
      </div>

      {/* Person Selection Dropdown */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Selectează persoane
        </label>
        <PersonDropdown
          name="persons"
          placeholder="Caută și selectează persoane..."
          onPersonSelect={handleAddPerson}
          showCreateButton={true}
          createButtonText="Adaugă persoană nouă"
          onCreateNew={() => setIsPersonModalOpen(true)}
          canCreateNew={true}
          compact={true}
          textSizeOverride="text-xs"
          labelSizeOverride="text-xs"
        />
        {selectedPersons && selectedPersons.length > 0 && (
          <div className="text-xs text-gray-500 mt-1">
            {selectedPersons.length} {selectedPersons.length === 1 ? 'persoană selectată' : 'persoane selectate'}
          </div>
        )}
      </div>

      {/* Currently Selected Persons */}
      {selectedPersons && selectedPersons.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Persoane selectate ({selectedPersons.length})
          </h4>
          <div className="space-y-2">            {availablePersons
              .filter(person => selectedPersons.includes(person.id))
              .map((person) => (
                <div
                  key={person.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex items-center flex-1 min-w-0">
                    <i className="fas fa-user text-indigo-500 w-5 mr-3"></i>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center">
                        <p className="font-medium text-gray-900 truncate">
                          {person.first_name} {person.last_name}
                        </p>
                        {person.isNewlyAdded && (
                          <span className="ml-2 px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full border border-green-200">
                            <i className="fas fa-plus mr-1"></i>
                            Nou adăugat
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 truncate">
                        {person.occupation || person.profession || 'Persoană'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    {person.isNewlyAdded && (
                      <div className="mr-2 text-green-600" title="Persoană nou adăugată">
                        <i className="fas fa-plus-circle text-sm"></i>
                      </div>
                    )}
                    <button
                      onClick={() => handleRemovePerson(person.id)}
                      className="ml-2 text-red-500 hover:text-red-700 focus:outline-none p-1"
                      title="Elimină persoana"
                    >
                      <i className="fas fa-times text-sm"></i>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-start">
            <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5"></i>
            <div className="text-sm text-blue-700">            
              <p className="font-medium mb-1">Cum să folosești gestionarea persoanelor:</p>
              <ul className="text-xs space-y-1">
                <li>• Poți selecta până la 20 de persoane pentru fiecare lucrare</li>
                <li>• Căutarea funcționează după nume și prenume</li>
                <li>• Poți crea o persoană nouă direct folosind butonul "Adaugă persoană nouă"</li>
                <li>• Modificările se salvează doar după apăsarea butonului "Salvează"</li>
                <li>• Poți elimina individual persoanele selectate</li>
              </ul>
            </div>
          </div>
        </div>
      
      {/* Person Create Modal */}
      <PersonCreateModal
        isOpen={isPersonModalOpen}
        onClose={() => setIsPersonModalOpen(false)}
        onPersonCreated={handleAddPerson}
      />
      </div>
    </StandardCard>
  );
};

export default WorkPersonsManager;
