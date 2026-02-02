import React, { useState, useEffect } from 'react';
import FormInput from '../form/FormInput';
import PersonDropdown from '../common/PersonDropdown';
import Modal from '../Modal';
import PersonForm from '../persons/PersonForm';
import apiAdapter from '../../services/apiAdapter';
import apiClient from '../../services/apiClient';

// Mapping of field names to performance type codes (Romanian terms)
const FIELD_TO_PERFORMANCE_TYPE = {
  director: 'Regie',
  assistant_director: 'Asistent regie',
  scenographer: 'Scenografie',
  costume_designer: 'Costume',
  lighting_designer: 'Lumini',
  music_composer: 'Muzica',
  sound_designer: 'Sunet',
  choreographer: 'Coregrafie',
  dramaturg: 'Dramaturgie',
  video_designer: 'Video',
  producer: 'Producator',
  executive_producer: 'Producator executiv'
};

const ProductionTeamTab = ({ 
  productionId,
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride,
  readOnlyMode = false
}) => {
  // State for multi-person selections - each role can have multiple persons
  const [selectedPersons, setSelectedPersons] = useState({
    director: [],
    assistant_director: [],
    scenographer: [],
    costume_designer: [],
    lighting_designer: [],
    music_composer: [],
    sound_designer: [],
    choreographer: [],
    dramaturg: [],
    video_designer: [],
    producer: [],
    executive_producer: [],
    cast: []
  });

  // Modal state for creating new persons
  const [showPersonModal, setShowPersonModal] = useState(false);
  const [personModalData, setPersonModalData] = useState(null);
  const [personModalCallback, setPersonModalCallback] = useState(null);

  // Reverse mapping from performance type to field name
  const PERFORMANCE_TYPE_TO_FIELD = Object.fromEntries(
    Object.entries(FIELD_TO_PERFORMANCE_TYPE).map(([field, type]) => [type.toLowerCase(), field])
  );

  // Initialize selected persons from formData on mount
  useEffect(() => {
    const initializeFromFormData = () => {
      const newSelectedPersons = { ...selectedPersons };
      
      Object.keys(newSelectedPersons).forEach(field => {
        const value = formData[field];
        if (value && typeof value === 'string' && value.trim()) {
          // Parse existing names (separated by newlines or commas)
          const names = value.split(/[\n,]/).map(n => n.trim()).filter(n => n);
          newSelectedPersons[field] = names.map((name, index) => ({
            id: `existing-${field}-${index}`,
            displayName: name,
            isExisting: true
          }));
        }
      });
      
      setSelectedPersons(newSelectedPersons);
    };

    initializeFromFormData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // Load existing relationships from backend for existing productions
  useEffect(() => {
    const loadExistingRelationships = async () => {
      if (!productionId) return;
      
      try {
        console.log(`🔄 Loading existing team relationships for production ${productionId}`);
        const response = await apiClient.get(`/productions/${productionId}/persons`);
        
        if (response.data.success && Array.isArray(response.data.persons)) {
          const newSelectedPersons = { ...selectedPersons };
          
          response.data.persons.forEach(person => {
            const fullName = `${person.first_name || ''} ${person.last_name || ''}`.trim();
            const sourceType = person.source_type;
            
            if (sourceType === 'cast') {
              // Add to cast array
              const isAlreadyAdded = newSelectedPersons.cast?.some(p => p.id === person.id);
              if (!isAlreadyAdded) {
                newSelectedPersons.cast = [...(newSelectedPersons.cast || []), {
                  id: person.id,
                  displayName: fullName,
                  isFromBackend: true
                }];
              }
            } else if (sourceType === 'performance') {
              // Map role to field name
              const role = (person.role || '').toLowerCase();
              const fieldName = PERFORMANCE_TYPE_TO_FIELD[role];
              
              if (fieldName) {
                const isAlreadyAdded = newSelectedPersons[fieldName]?.some(p => p.id === person.id);
                if (!isAlreadyAdded) {
                  newSelectedPersons[fieldName] = [...(newSelectedPersons[fieldName] || []), {
                    id: person.id,
                    displayName: fullName,
                    isFromBackend: true
                  }];
                }
              }
            }
          });
          
          setSelectedPersons(newSelectedPersons);
          console.log(`✅ Loaded existing team relationships`);
        }
      } catch (error) {
        console.error('❌ Error loading existing relationships:', error);
      }
    };

    loadExistingRelationships();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productionId]); // Load when productionId changes

  // Generic handler for adding a person to a role
  const handlePersonSelect = (fieldName) => async (person) => {
    if (!person) return;
    
    const fullName = `${person.firstName || person.first_name} ${person.lastName || person.last_name}`.trim();
    
    // Check if already added
    const isAlreadyAdded = selectedPersons[fieldName]?.some(p => 
      p.id === person.id || p.displayName === fullName
    );
    
    if (isAlreadyAdded) return;
    
    const newPerson = {
      id: person.id,
      displayName: fullName,
      firstName: person.firstName || person.first_name,
      lastName: person.lastName || person.last_name
    };
    
    const updatedList = [...(selectedPersons[fieldName] || []), newPerson];
    
    setSelectedPersons(prev => ({
      ...prev,
      [fieldName]: updatedList
    }));
    
    // Update form data with concatenated names
    const namesString = updatedList.map(p => p.displayName).join('\n');
    handleChange({ target: { name: fieldName, value: namesString } });

    // For existing productions, also save to __performance or __cast table
    if (productionId && person.id && !String(person.id).startsWith('existing-')) {
      try {
        const performanceType = FIELD_TO_PERFORMANCE_TYPE[fieldName];
        
        if (fieldName === 'cast') {
          // Save to __cast table (actors)
          console.log(`🎭 Saving cast member to production ${productionId}:`, person.id);
          await apiClient.post(`/productions/${productionId}/add-cast`, {
            performer_id: person.id,
            character: '' // Can be updated later via ProductionRoleMapper
          });
        } else if (performanceType) {
          // Save to __performance table (creative team)
          console.log(`🎬 Saving performance to production ${productionId}:`, performanceType, person.id);
          await apiClient.post(`/productions/${productionId}/add-performance`, {
            performer_id: person.id,
            performance_type: performanceType
          });
        }
      } catch (error) {
        console.error('❌ Error saving person relationship:', error);
        // Don't show error to user - the text field update still works
      }
    }
  };

  // Remove person from a role
  const handleRemovePerson = async (fieldName, personId) => {
    const updatedList = selectedPersons[fieldName].filter(p => p.id !== personId);
    
    setSelectedPersons(prev => ({
      ...prev,
      [fieldName]: updatedList
    }));
    
    // Update form data
    const namesString = updatedList.map(p => p.displayName).join('\n');
    handleChange({ target: { name: fieldName, value: namesString } });

    // For existing productions, also remove from __performance or __cast table
    if (productionId && personId && !String(personId).startsWith('existing-')) {
      try {
        const performanceType = FIELD_TO_PERFORMANCE_TYPE[fieldName];
        
        if (fieldName === 'cast') {
          // Remove from __cast table
          console.log(`🎭 Removing cast member from production ${productionId}:`, personId);
          await apiClient.delete(`/productions/${productionId}/remove-cast/${personId}`);
        } else if (performanceType) {
          // Remove from __performance table
          console.log(`🎬 Removing performance from production ${productionId}:`, performanceType, personId);
          await apiClient.delete(`/productions/${productionId}/remove-performance/${personId}?type=${encodeURIComponent(performanceType)}`);
        }
      } catch (error) {
        console.error('❌ Error removing person relationship:', error);
        // Don't show error to user - the text field update still works
      }
    }
  };

  // Handle create new person request from dropdown
  const handleCreateNewPerson = (initialData, callback, fieldName) => {
    console.log('🆕 Opening person modal with data:', initialData);
    
    setPersonModalData({
      firstName: initialData.firstName || '',
      lastName: initialData.lastName || '',
      profession: initialData.profession || 'Artist',
      targetField: fieldName
    });
    
    setPersonModalCallback(() => callback);
    setShowPersonModal(true);
  };

  // Handle person form submission
  const handlePersonFormSubmit = async (personData) => {
    try {
      console.log('👤 Person form submitted:', personData);
      
      const result = await apiAdapter.createPerson(personData);
      
      console.log('✅ Person created successfully:', result);
      
      // Auto-add the newly created person to the target field
      if (result && result.data && personModalData?.targetField) {
        const newPerson = result.data;
        handlePersonSelect(personModalData.targetField)(newPerson);
      }
      
      setShowPersonModal(false);
      setPersonModalData(null);
      
      if (personModalCallback) {
        setTimeout(() => {
          personModalCallback();
          setPersonModalCallback(null);
        }, 500);
      }
      
    } catch (error) {
      console.error('❌ Error in person form submission:', error);
      alert('Eroare la crearea persoanei: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle modal close
  const handlePersonModalClose = () => {
    setShowPersonModal(false);
    setPersonModalData(null);
    setPersonModalCallback(null);
  };

  // Generic refresh handler
  const handleRefresh = () => {
    console.log('🔄 Refreshing dropdown');
  };

  // Component for displaying selected persons with remove button
  const SelectedPersonsList = ({ fieldName, label }) => {
    const persons = selectedPersons[fieldName] || [];
    if (persons.length === 0) return null;
    
    return (
      <div className="mt-1 flex flex-wrap gap-1">
        {persons.map((person) => (
          <span 
            key={person.id} 
            className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full"
          >
            <span className="max-w-[150px] truncate">{person.displayName}</span>
            <button
              type="button"
              onClick={() => handleRemovePerson(fieldName, person.id)}
              className="text-blue-600 hover:text-blue-900 font-bold ml-0.5"
              title="Elimină"
            >
              ×
            </button>
          </span>
        ))}
      </div>
    );
  };

  // Reusable multi-select person field component
  const MultiPersonField = ({ fieldName, label, placeholder, profession, error }) => (
    <div className="relative">
      <PersonDropdown
        label={label}
        name={`${fieldName}_search`}
        value=""
        onPersonSelect={handlePersonSelect(fieldName)}
        placeholder={placeholder}
        error={error}
        textSizeOverride={textSizeOverride}
        labelSizeOverride={labelSizeOverride}
        compact={true}
        showCreateButton={true}
        createButtonText={`Adaugă ${label.toLowerCase()} nou`}
        allowClear={false}
        onCreateNew={(initialData) => handleCreateNewPerson(
          { ...initialData, profession },
          handleRefresh,
          fieldName
        )}
        onRefreshOptions={handleRefresh}
        canCreateNew={true}
      />
      <SelectedPersonsList fieldName={fieldName} label={label} />
    </div>
  );

  return (
    <>
      <div className="h-full overflow-visible custom-scrollbar">
        <div className="space-y-4 bg-gray-50 rounded-lg p-4">
          
          {/* Info banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
            <i className="fas fa-info-circle mr-2"></i>
            Poți adăuga <strong>mai multe persoane</strong> pentru fiecare rol. Caută și selectează din lista existentă sau creează persoane noi.
          </div>
          
          {/* Main Creative Team - Regizor & Regizor Asistent */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 relative">
            <MultiPersonField
              fieldName="director"
              label="Regizor"
              placeholder="Caută și adaugă regizori..."
              profession="Regizor"
              error={errors.director}
            />

            <MultiPersonField
              fieldName="assistant_director"
              label="Regizor asistent"
              placeholder="Caută și adaugă regizori asistenți..."
              profession="Regizor asistent"
              error={errors.assistant_director}
            />
          </div>

          {/* Design & Visual Team - 3 columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative">
            <MultiPersonField
              fieldName="scenographer"
              label="Scenograf"
              placeholder="Caută scenografi..."
              profession="Scenograf"
              error={errors.scenographer}
            />

            <MultiPersonField
              fieldName="costume_designer"
              label="Costumier"
              placeholder="Caută costumieri..."
              profession="Costumier"
              error={errors.costume_designer}
            />

            <MultiPersonField
              fieldName="lighting_designer"
              label="Designer lumini"
              placeholder="Caută designeri lumini..."
              profession="Designer lumini"
              error={errors.lighting_designer}
            />
          </div>

          {/* Music & Sound Team - 3 columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative">
            <MultiPersonField
              fieldName="music_composer"
              label="Compozitor"
              placeholder="Caută compozitori..."
              profession="Compozitor"
              error={errors.music_composer}
            />

            <MultiPersonField
              fieldName="sound_designer"
              label="Designer sunet"
              placeholder="Caută designeri sunet..."
              profession="Designer sunet"
              error={errors.sound_designer}
            />

            <MultiPersonField
              fieldName="choreographer"
              label="Coregraf"
              placeholder="Caută coregrafi..."
              profession="Coregraf"
              error={errors.choreographer}
            />
          </div>

          {/* Additional Creative Roles - 3 columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative">
            <MultiPersonField
              fieldName="dramaturg"
              label="Dramaturg"
              placeholder="Caută dramaturgi..."
              profession="Dramaturg"
              error={errors.dramaturg}
            />

            <MultiPersonField
              fieldName="video_designer"
              label="Designer video"
              placeholder="Caută designeri video..."
              profession="Designer video"
              error={errors.video_designer}
            />

            <MultiPersonField
              fieldName="producer"
              label="Producător"
              placeholder="Caută producători..."
              profession="Producător"
              error={errors.producer}
            />
          </div>

          {/* Executive Production */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 relative">
            <MultiPersonField
              fieldName="executive_producer"
              label="Producător executiv"
              placeholder="Caută producători executivi..."
              profession="Producător executiv"
              error={errors.executive_producer}
            />

            <FormInput
              label="Alți membri ai echipei"
              name="team_members"
              value={formData.team_members || ''}
              onChange={handleChange}
              placeholder="Alți membri importanți (text liber)..."
              error={errors.team_members}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>

          {/* Cast/Distribution Section */}
          <div className="space-y-2 relative border-t border-gray-200 pt-4 mt-4">
            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <i className="fas fa-users text-indigo-500"></i>
              Distribuție (Actori)
            </h4>
            
            <MultiPersonField
              fieldName="cast"
              label=""
              placeholder="Caută și adaugă actori..."
              profession="Actor"
              error={errors.cast}
            />
            
            {/* Manual cast input as fallback */}
            <FormInput
              label="Distribuție (introducere manuală)"
              name="cast_manual"
              type="textarea"
              value={formData.cast || ''}
              onChange={handleChange}
              placeholder="Poți adăuga și manual numele actorilor, câte unul pe linie..."
              error={errors.cast}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              textareaRows={3}
              compact={true}
            />
          </div>

        </div>
      </div>

      {/* Person creation modal */}
      {showPersonModal && (
        <Modal
          open={showPersonModal}
          onClose={handlePersonModalClose}
          title="Adaugă persoană nouă"
          maxWidth="max-w-4xl"
          zIndex="z-[60]"
          isSecondary={true}
        >
          <PersonForm
            initialData={personModalData}
            onSubmit={handlePersonFormSubmit}
            onCancel={handlePersonModalClose}
            buttonText="Creează persoana"
            showSuccessMessage={false}
          />
        </Modal>
      )}
    </>
  );
};

export default ProductionTeamTab;
