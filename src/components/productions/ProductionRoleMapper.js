import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import PersonDropdown from '../common/PersonDropdown';
import StandardButton from '../common/StandardButton';
import PersonCreateModal from '../modals/PersonCreateModal';
import SearchableSelect from '../common/SearchableSelect';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const ProductionRoleMapper = ({ 
  productionId,
  relatedPersons,
  onRolesUpdated
}) => {  const [roles, setRoles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
    // State for performance types from database
  const [performanceTypes, setPerformanceTypes] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(true); // eslint-disable-line no-unused-vars

  // Load performance types from database
  useEffect(() => {
    const loadPerformanceTypes = async () => {
      try {
        setLoadingTypes(true);
        const response = await apiClient.get('/lookup/performance_type');
        if (response.data?.success && response.data?.data) {
          setPerformanceTypes(response.data.data);
          console.log('✅ Loaded performance types:', response.data.data.length);
        }
      } catch (error) {
        console.error('❌ Error loading performance types:', error);
        // Fallback to empty - will use inline text input
      } finally {
        setLoadingTypes(false);
      }
    };
    
    loadPerformanceTypes();
  }, []);

  // Get role options from database performance types
  const commonRoles = performanceTypes.length > 0
    ? performanceTypes.map(pt => pt.name)
    : [
        // Fallback to basic roles if API fails
        'Regie',
        'Asistent regie',
        'Decoruri',
        'Costume',
        'Lumini',
        'Muzică de scenă',
        'Mișcare scenică',
        'Actor',
        'Dirijor',
        'Solist vocal',
        'Dansator'
      ];
  // Function to get display role for a person, filtering out invalid values
  const getDisplayRole = (person) => {
    // Filter out invalid or empty values
    const invalidValues = ['M', 'None', 'null', '', null, undefined];
    
    // Priority: cast_role (production-specific) > role > profession
    let role = person.cast_role || person.role || person.profession || person.qualifier;
    
    // If role is invalid, use profession/qualifier or default
    if (!role || invalidValues.includes(role)) {
      role = person.profession || person.qualifier || 'Colaborator';
    }
    
    return role;
  };  useEffect(() => {
    console.log('🔍👥🎭 ProductionRoleMapper: useEffect triggered');
    console.log('🔍👥🎭 ProductionRoleMapper: Received props:', { 
      productionId, 
      relatedPersonsCount: relatedPersons?.length, 
      relatedPersonsType: typeof relatedPersons,
      isArray: Array.isArray(relatedPersons),
      relatedPersons: relatedPersons?.slice(0, 3) // Show first 3 for debugging
    });
    
    // More detailed logging of relatedPersons
    if (relatedPersons && Array.isArray(relatedPersons)) {
      console.log('🔍👥🎭 ProductionRoleMapper: Full relatedPersons data:', relatedPersons);
      relatedPersons.forEach((person, index) => {
        console.log(`🔍👥🎭 Person ${index + 1}:`, {
          id: person.id,
          first_name: person.first_name,
          last_name: person.last_name,
          role: person.role,
          cast_role: person.cast_role,
          profession: person.profession,
          qualifier: person.qualifier,
          displayRole: getDisplayRole(person)
        });
      });
    }
    
    if (!productionId) {
      console.log('⚠️👥🎭 ProductionRoleMapper: No productionId provided, skipping initialization');
      return;
    }

    const safeRelatedPersons = Array.isArray(relatedPersons) ? relatedPersons : [];
    console.log('✅👥🎭 ProductionRoleMapper: Initializing with related persons:', safeRelatedPersons.length, 'persons');
    
    if (safeRelatedPersons.length > 0) {
      // Initialize roles array with existing persons
      const initialRoles = safeRelatedPersons.map(person => ({
        personId: person.id,
        personName: `${person.first_name} ${person.last_name}`,
        currentRole: getDisplayRole(person),
        newRole: getDisplayRole(person),
        profession: person.profession || person.qualifier || ''
      }));
      console.log('📋👥🎭 ProductionRoleMapper: Initialized with roles:', initialRoles.map(r => `${r.personName} - ${r.currentRole}`));
      setRoles(initialRoles);
    } else {
      console.log('📋👥🎭 ProductionRoleMapper: Initialized with empty roles list');
      setRoles([]);
    }
    console.log('✅👥🎭 ProductionRoleMapper: State initialization complete');
  }, [productionId, relatedPersons]);

  const handleRoleChange = (personId, newRole) => {
    setRoles(prevRoles => 
      prevRoles.map(role => 
        role.personId === personId 
          ? { ...role, newRole }
          : role
      )
    );
  };  const handleAddPerson = (person) => {
    const safeRoles = Array.isArray(roles) ? roles : [];
    if (!person || safeRoles.find(r => r.personId === person.id)) {
      console.log('Person already exists or is null:', person);
      return; // Person already exists
    }

    console.log('Adding person to roles:', person);    const newRole = {
      personId: person.id,
      personName: `${person.firstName || person.first_name} ${person.lastName || person.last_name}`,
      currentRole: '', // Empty for new persons - they don't have a role in this production yet
      newRole: getDisplayRole(person), // Initialize with their general profession/role
      profession: person.profession || person.qualifier || '',
      isNewlyAdded: true // Flag to indicate this person was just added
    };
    
    setRoles(prevRoles => {
      const safePrevRoles = Array.isArray(prevRoles) ? prevRoles : [];
      const updatedRoles = [...safePrevRoles, newRole];
      console.log('Updated roles:', updatedRoles);
      return updatedRoles;
    });
  };

  const handleRemovePerson = (personId) => {
    setRoles(prevRoles => prevRoles.filter(role => role.personId !== personId));
  };

  const handleSaveRoles = async () => {
    if (!productionId) return;

    setSaving(true);
    setMessage(null);

    try {
      // Prepare cast data for backend
      const castData = roles.map(role => ({
        performer_id: role.personId,
        production_id: productionId,
        code: role.newRole || null // Store specific role in 'code' field
      }));

      // Send update to backend
      const response = await apiClient.put(`/productions/${productionId}/cast`, {
        cast: castData
      });

      if (response.data.success) {
        setMessage({ type: 'success', text: 'Rolurile au fost actualizate cu succes!' });        // Update current roles to match new roles and remove newly added flag
        console.log('🔄👥🎭 ProductionRoleMapper: Updating roles after save');
        setRoles(prevRoles => 
          prevRoles.map(role => ({ 
            ...role, 
            currentRole: role.newRole,
            isNewlyAdded: false // Clear the newly added flag after save
          }))
        );

        // Notify parent component
        if (onRolesUpdated) {
          console.log('✅👥🎭 ProductionRoleMapper: Notifying parent of role updates');
          onRolesUpdated();
        }

        // Clear message after 5 seconds
        setTimeout(() => {
          setMessage(null);
        }, 5000);
      }
    } catch (error) {
      console.error('Error updating roles:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Eroare la actualizarea rolurilor.' 
      });

      // Clear error message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } finally {
      setSaving(false);
    }
  };  const hasChanges = () => {
    const safeRoles = Array.isArray(roles) ? roles : [];
    
    // Show save button if there are roles (including newly added persons) or if there are role changes
    return safeRoles.length > 0 || safeRoles.some(role => role.currentRole !== role.newRole);
  };

  // Debug logging before render
  console.log('🔍👥🎭 ProductionRoleMapper RENDER: Current state:', {
    roles: roles,
    rolesLength: roles?.length,
    isArray: Array.isArray(roles),
    relatedPersonsLength: relatedPersons?.length,
    productionId: productionId
  });

  return (
    <StandardCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-start">
          <i className="fas fa-users-cog text-indigo-500 mr-2"></i>
          Mapare roluri specifice producției
        </h3>        {/* Debug info */}
        <div className="text-xs text-gray-500">
          Debug: {relatedPersons?.length || 0} persons, {roles?.length || 0} roles
          {relatedPersons?.length > 0 && roles?.length === 0 && (
            <span className="text-red-500 ml-2">⚠️ Persons not converted to roles!</span>
          )}
        </div>
        {hasChanges() && (
          <StandardButton
            onClick={handleSaveRoles}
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
        Aici puteți specifica rolurile exacte pe care fiecare persoană le are în acest spectacol, diferit de profesiile lor generale.
      </div>      {/* Add new person */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Adaugă persoană nouă în spectacol
        </label>
        <PersonDropdown
          name="add_person"
          value=""          onPersonSelect={(person) => {
            handleAddPerson(person);
            // Don't call refresh here - let the dropdown handle its own state
          }}
          placeholder="Caută și adaugă o persoană..."
          compact={true}
          showCreateButton={true}
          canCreateNew={true}
          createButtonText="Adaugă persoană nouă"          onCreateNew={(personData) => {
            console.log('Create new person requested:', personData);
            setIsPersonModalOpen(true);
          }}          onRefreshOptions={() => {
            // Don't call the refresh function here to avoid infinite loops
            // The dropdown will refresh itself when needed
          }}
        />
      </div>

      {/* Person Create Modal */}
      <PersonCreateModal
        isOpen={isPersonModalOpen}
        onClose={() => setIsPersonModalOpen(false)}
        onPersonCreated={(newPerson) => {
          console.log('Person created:', newPerson);
          // Add the new person to the roles list
          handleAddPerson(newPerson);
          // Close modal
          setIsPersonModalOpen(false);
          // Show success message
          setMessage({
            type: 'success',
            text: `Persoana ${newPerson.first_name} ${newPerson.last_name} a fost creată și adăugată la spectacol!`
          });
          // Clear success message after 5 seconds
          setTimeout(() => {
            setMessage(null);
          }, 5000);
        }}
      />      {/* Roles mapping */}
      {roles.length > 0 ? (
        <div className="space-y-4">
          {roles.map((role, index) => (
            <div key={role.personId} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-gray-900 truncate">
                    {cleanText(role.personName)}
                  </h4>
                  {role.profession && (
                    <p className="text-xs text-gray-500 mt-1">
                      Profesie: {cleanText(role.profession)}
                    </p>
                  )}
                </div>                <div className="flex items-center gap-2">
                  {role.isNewlyAdded && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                      Nou adăugat
                    </span>
                  )}
                  <button
                    onClick={() => handleRemovePerson(role.personId)}
                    className="text-red-500 hover:text-red-700 p-1"
                    title="Elimină din spectacol"
                  >
                    <i className="fas fa-trash-alt text-sm"></i>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Rol actual în spectacol
                  </label>                  <div className="text-sm text-gray-600 p-2 bg-gray-50 rounded border">
                    {role.isNewlyAdded 
                      ? 'Persoană nou adăugată (fără rol încă)' 
                      : (role.currentRole || 'Niciun rol specific')
                    }
                  </div>
                </div>                <div>                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Rol / Personaj în spectacol
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={role.newRole}
                      onChange={(e) => handleRoleChange(role.personId, e.target.value)}
                      placeholder="Ex: Hamlet, Ofelia, Regizor, etc."
                      className="block w-full px-3 py-2 pr-32 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    
                    {/* Dropdown with common roles/prestații */}
                    <div className="absolute right-0 top-0 h-full">
                      <SearchableSelect
                        name={`role-suggestions-${role.personId}`}
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            handleRoleChange(role.personId, e.target.value);
                          }
                        }}
                        options={commonRoles.map(commonRole => ({
                          value: commonRole,
                          label: commonRole
                        }))}
                        placeholder="Prestații"
                        emptyMessage="Niciun rol disponibil"
                        className="text-xs"
                        icon="fa-theater-masks"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    <i className="fas fa-info-circle mr-1"></i>
                    Scrieți numele personajului (ex: "Căpitan Shotover") sau selectați un tip de prestație din dropdown
                  </p>{((role.currentRole !== role.newRole && role.newRole) || role.isNewlyAdded) && (
                    <p className="text-xs text-blue-600 mt-1">
                      <i className={`fas ${role.isNewlyAdded ? 'fa-plus' : 'fa-edit'} mr-1`}></i>
                      {role.isNewlyAdded ? 'Nou adăugat' : 'Modificat'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <i className="fas fa-users text-2xl text-gray-300 mb-2"></i>
          <p>Nu sunt persoane asociate cu acest spectacol.</p>
          <p className="text-sm mt-1">Adaugă persoane folosind câmpul de mai sus.</p>
        </div>
      )}      {/* Help text */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-start">
          <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5"></i>
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">Cum să folosești maparea rolurilor:</p>
            <ul className="text-xs space-y-1">
              <li>• <strong>Pentru actori:</strong> scrieți numele personajului în câmpul text (ex: "Hamlet", "Căpitan Shotover", "Nora")</li>
              <li>• <strong>Pentru echipa creativă:</strong> selectați din dropdown tipul de prestație (Regie, Costume, Decoruri, etc.)</li>
              <li>• Dacă selectați o prestație din dropdown (ex: "Actor", "Regie"), persoana va fi salvată în echipa creativă</li>
              <li>• Dacă scrieți un nume de personaj (ex: "Hamlet"), persoana va fi salvată ca actor în distribuție</li>
              <li>• Modificările se salvează doar după apăsarea butonului "Salvează modificările"</li>
            </ul>
          </div>
        </div>
      </div>
    </StandardCard>
  );
};

export default ProductionRoleMapper;
