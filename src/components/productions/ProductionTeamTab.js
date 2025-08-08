import React, { useState } from 'react';
import FormInput from '../form/FormInput';
import PersonDropdown from '../common/PersonDropdown';
import Modal from '../Modal';
import PersonForm from '../persons/PersonForm.new';
import apiAdapter from '../../services/apiAdapter';

const ProductionTeamTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {
  // State for multi-person selections
  const [selectedCast, setSelectedCast] = useState([]);
  const [selectedCrew, setSelectedCrew] = useState([]);

  // Modal state for creating new persons
  const [showPersonModal, setShowPersonModal] = useState(false);
  const [personModalData, setPersonModalData] = useState(null);
  const [personModalCallback, setPersonModalCallback] = useState(null);

  // Handle director selection
  const handleDirectorSelect = (person) => {
    if (person) {
      const fullName = `${person.firstName || person.first_name} ${person.lastName || person.last_name}`.trim();
      handleChange({ target: { name: 'director', value: fullName } });
    } else {
      handleChange({ target: { name: 'director', value: '' } });
    }
  };

  // Handle writer selection
  const handleWriterSelect = (person) => {
    if (person) {
      const fullName = `${person.firstName || person.first_name} ${person.lastName || person.last_name}`.trim();
      handleChange({ target: { name: 'writer', value: fullName } });
    } else {
      handleChange({ target: { name: 'writer', value: '' } });
    }
  };

  // Handle cast member selection
  const handleCastSelect = (person) => {
    if (person && !selectedCast.find(p => p.id === person.id)) {
      const newCast = [...selectedCast, person];
      setSelectedCast(newCast);
      
      // Update form data with concatenated names
      const castNames = newCast.map(p => 
        `${p.firstName || p.first_name} ${p.lastName || p.last_name}`.trim()
      ).join('\n');
      handleChange({ target: { name: 'cast', value: castNames } });
    }
  };

  // Handle crew member selection
  const handleCrewSelect = (person) => {
    if (person && !selectedCrew.find(p => p.id === person.id)) {
      const newCrew = [...selectedCrew, person];
      setSelectedCrew(newCrew);
      
      // Update form data with concatenated names
      const crewNames = newCrew.map(p => 
        `${p.firstName || p.first_name} ${p.lastName || p.last_name}`.trim()
      ).join('\n');
      handleChange({ target: { name: 'crew', value: crewNames } });
    }
  };

  // Remove cast member
  const removeCastMember = (personId) => {
    const newCast = selectedCast.filter(p => p.id !== personId);
    setSelectedCast(newCast);
    
    const castNames = newCast.map(p => 
      `${p.firstName || p.first_name} ${p.lastName || p.last_name}`.trim()
    ).join('\n');
    handleChange({ target: { name: 'cast', value: castNames } });
  };

  // Remove crew member
  const removeCrewMember = (personId) => {
    const newCrew = selectedCrew.filter(p => p.id !== personId);
    setSelectedCrew(newCrew);
    
    const crewNames = newCrew.map(p => 
      `${p.firstName || p.first_name} ${p.lastName || p.last_name}`.trim()
    ).join('\n');
    handleChange({ target: { name: 'crew', value: crewNames } });
  };

  // Handle create new person request from dropdown
  const handleCreateNewPerson = (initialData, callback) => {
    console.log('🆕 Opening person modal with data:', initialData);
    console.log('🆕 Callback function:', callback);
    
    setPersonModalData({
      firstName: initialData.firstName || '',
      lastName: initialData.lastName || '',
      profession: initialData.profession || 'Actor' // Use profession from initialData
    });
    
    // Store callback to know which dropdown to refresh
    setPersonModalCallback(() => callback);
    setShowPersonModal(true);
    
    console.log('🆕 Modal should now be open:', true);
    
    // Signal to parent that a secondary modal is open
    // This could be used to blur the main production modal
    if (window.productionFormRef) {
      window.productionFormRef.setSecondaryModalOpen?.(true);
    }
  };

  // Handle person form submission
  const handlePersonFormSubmit = async (personData) => {
    try {
      console.log('👤 Person form submitted:', personData);
      
      // Folosește apiAdapter pentru a crea persoana
      const result = await apiAdapter.createPerson(personData);
      
      console.log('✅ Person created successfully:', result);
      
      // Închide modal-ul
      setShowPersonModal(false);
      setPersonModalData(null);
      
      // Call the callback if provided to refresh the specific dropdown
      if (personModalCallback) {
        setTimeout(() => {
          personModalCallback();
          setPersonModalCallback(null);
        }, 500); // Give some time for the person to be created
      }
      
      // Also trigger a global refresh of all person dropdowns in this form
      setTimeout(() => {
        // Refresh all dropdown instances
        const refreshEvents = ['director', 'writer', 'cast_search', 'crew_search'];
        refreshEvents.forEach(name => {
          if (window[`personDropdownRefresh_${name}`]) {
            window[`personDropdownRefresh_${name}`]();
          }
        });
      }, 1000);
      
      // Opțional: Selectează automat persoana nou creata în dropdown-ul care a inițiat acțiunea
      if (result && result.data && result.data.id) {
        const newPerson = result.data;
        console.log('🎯 Auto-selecting newly created person:', newPerson);
        
        // Determină care dropdown să selecteze persoana nouă pe baza profession-ului
        const profession = personModalData?.profession?.toLowerCase();
        if (profession === 'regizor') {
          handleDirectorSelect(newPerson);
        } else if (profession === 'dramaturg') {
          handleWriterSelect(newPerson);
        } else if (profession === 'actor') {
          handleCastSelect(newPerson);
        } else if (profession === 'tehnician') {
          handleCrewSelect(newPerson);
        }
      }
      
    } catch (error) {
      console.error('❌ Error in person form submission:', error);
      
      // Arată eroarea utilizatorului (poți adăuga un state pentru error handling)
      alert('Eroare la crearea persoanei: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle modal close
  const handlePersonModalClose = () => {
    setShowPersonModal(false);
    setPersonModalData(null);
    setPersonModalCallback(null);
    
    // Signal to parent that secondary modal is closed
    if (window.productionFormRef) {
      window.productionFormRef.setSecondaryModalOpen?.(false);
    }
  };

  // Refresh functions for each dropdown
  const handleRefreshDirector = () => {
    console.log('🔄 Refreshing director dropdown');
    // This will be handled by the PersonDropdown internal refresh
  };

  const handleRefreshWriter = () => {
    console.log('🔄 Refreshing writer dropdown');
    // This will be handled by the PersonDropdown internal refresh
  };

  const handleRefreshCast = () => {
    console.log('🔄 Refreshing cast dropdown');
    // This will be handled by the PersonDropdown internal refresh
  };

  const handleRefreshCrew = () => {
    console.log('🔄 Refreshing crew dropdown');
    // This will be handled by the PersonDropdown internal refresh
  };

  return (
    <>
      <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
        <div className="space-y-4 bg-gray-50 rounded-lg p-4">
          {/* Main team roles - 2 columns with person dropdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <PersonDropdown
              label="Regizor"
              name="director"
              value={formData.director}
              onChange={handleChange}
              onPersonSelect={handleDirectorSelect}
              placeholder="Caută regizor..."
              error={errors.director}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
              showCreateButton={true}
              createButtonText="Adaugă regizor nou"
              onCreateNew={(initialData) => handleCreateNewPerson(
                { ...initialData, profession: 'Regizor' },
                handleRefreshDirector
              )}
              onRefreshOptions={handleRefreshDirector}
              canCreateNew={true}
            />
            
            <PersonDropdown
              label="Dramaturg/Scenarist"
              name="writer"
              value={formData.writer}
              onChange={handleChange}
              onPersonSelect={handleWriterSelect}
              placeholder="Caută autor/scenarist..."
              error={errors.writer}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
              showCreateButton={true}
              createButtonText="Adaugă autor nou"
              onCreateNew={(initialData) => handleCreateNewPerson(
                { ...initialData, profession: 'Dramaturg' },
                handleRefreshWriter
              )}
              onRefreshOptions={handleRefreshWriter}
              canCreateNew={true}
            />
          </div>

          {/* Distribution and crew with multi-person selection */}
          <div className="space-y-4">
            {/* Cast/Distribution */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-700">
                Distribuție (Actori)
                {errors.cast && <span className="text-red-500 ml-1">*</span>}
              </label>
              <PersonDropdown
                name="cast_search"
                value=""
                onPersonSelect={handleCastSelect}
                placeholder="Caută și adaugă actori..."
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
                showCreateButton={true}
                createButtonText="Adaugă actor nou"
                allowClear={false}
                onCreateNew={(initialData) => handleCreateNewPerson(
                  { ...initialData, profession: 'Actor' },
                  handleRefreshCast
                )}
                onRefreshOptions={handleRefreshCast}
                canCreateNew={true}
              />
              
              {/* Selected cast members */}
              {selectedCast.length > 0 && (
                <div className="bg-gray-50 rounded-md p-2 space-y-1">
                  {selectedCast.map((person) => (
                    <div key={person.id} className="flex items-center justify-between bg-white rounded px-2 py-1 text-xs">
                      <span className="font-medium">
                        {person.firstName || person.first_name} {person.lastName || person.last_name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCastMember(person.id)}
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Manual cast input as fallback */}
              <FormInput
                label="Distribuție (manual)"
                name="cast"
                type="textarea"
                value={formData.cast || ''}
                onChange={handleChange}
                placeholder="Nume actor 1&#10;Nume actor 2&#10;..."
                error={errors.cast}
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                rows={3}
              />
            </div>

            {/* Crew */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-700">
                Echipa tehnică
                {errors.crew && <span className="text-red-500 ml-1">*</span>}
              </label>
              <PersonDropdown
                name="crew_search"
                value=""
                onPersonSelect={handleCrewSelect}
                placeholder="Caută și adaugă membri echipă..."
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
                showCreateButton={true}
                createButtonText="Adaugă membru echipă nou"
                allowClear={false}
                onCreateNew={(initialData) => handleCreateNewPerson(
                  { ...initialData, profession: 'Tehnician' },
                  handleRefreshCrew
                )}
                onRefreshOptions={handleRefreshCrew}
                canCreateNew={true}
              />
              
              {/* Selected crew members */}
              {selectedCrew.length > 0 && (
                <div className="bg-gray-50 rounded-md p-2 space-y-1">
                  {selectedCrew.map((person) => (
                    <div key={person.id} className="flex items-center justify-between bg-white rounded px-2 py-1 text-xs">
                      <span className="font-medium">
                        {person.firstName || person.first_name} {person.lastName || person.last_name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCrewMember(person.id)}
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Manual crew input as fallback */}
              <FormInput
                label="Echipa tehnică (manual)"
                name="crew"
                type="textarea"
                value={formData.crew || ''}
                onChange={handleChange}
                placeholder="Nume membru 1&#10;Nume membru 2&#10;..."
                error={errors.crew}
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                rows={3}
              />
            </div>

            {/* Team members (additional) */}
            <FormInput
              label="Alți membri ai echipei"
              name="team_members"
              type="textarea"
              value={formData.team_members || ''}
              onChange={handleChange}
              placeholder="Alți membri importanți ai echipei..."
              error={errors.team_members}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              rows={2}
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
