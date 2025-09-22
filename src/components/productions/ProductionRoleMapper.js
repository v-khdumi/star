import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import PersonDropdown from '../common/PersonDropdown';
import StandardButton from '../common/StandardButton';
import PersonCreateModal from '../modals/PersonCreateModal';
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

  // Common role options for theater productions
  const commonRoles = [
    'Protagonist',
    'Antagonist',
    'Personajul principal',
    'Personaj secundar',
    'Narator',
    'Corul',
    'Figurant',
    'Danser',
    'Solist',
    'Acompaniator',
    'Costumier',
    'Machiator',
    'Sufleur',
    'Operator lumini',
    'Operator sunet',
    'Regizor asistent',
    'Scenarist',
    'Dramaturg',
    'Traducător'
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
  };
  useEffect(() => {
    if (relatedPersons && relatedPersons.length > 0) {
      // Initialize roles array with existing persons
      const initialRoles = relatedPersons.map(person => ({
        personId: person.id,
        personName: `${person.first_name} ${person.last_name}`,
        currentRole: getDisplayRole(person),
        newRole: getDisplayRole(person),
        profession: person.profession || person.qualifier || ''
      }));
      setRoles(initialRoles);
    }
  }, [relatedPersons]);

  const handleRoleChange = (personId, newRole) => {
    setRoles(prevRoles => 
      prevRoles.map(role => 
        role.personId === personId 
          ? { ...role, newRole }
          : role
      )
    );
  };
  const handleAddPerson = (person) => {
    if (!person || roles.find(r => r.personId === person.id)) {
      console.log('Person already exists or is null:', person);
      return; // Person already exists
    }

    console.log('Adding person to roles:', person);

    const newRole = {
      personId: person.id,
      personName: `${person.firstName || person.first_name} ${person.lastName || person.last_name}`,
      currentRole: '',
      newRole: '',
      profession: person.profession || person.qualifier || ''
    };
    
    setRoles(prevRoles => {
      const updatedRoles = [...prevRoles, newRole];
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
        setMessage({ type: 'success', text: 'Rolurile au fost actualizate cu succes!' });
        
        // Update current roles to match new roles
        setRoles(prevRoles => 
          prevRoles.map(role => ({ ...role, currentRole: role.newRole }))
        );

        // Notify parent component
        if (onRolesUpdated) {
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
  };

  const hasChanges = roles.some(role => role.currentRole !== role.newRole);

  return (
    <StandardCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-center">
          <i className="fas fa-users-cog text-indigo-500 mr-2"></i>
          Mapare roluri specifice producției
        </h3>
        {hasChanges && (
          <StandardButton
            onClick={handleSaveRoles}
            disabled={saving}
            variant="primary"
            size="sm"
            icon={saving ? "fas fa-spinner fa-spin" : "fas fa-save"}
          >
            {saving ? 'Salvez...' : 'Salvează rolurile'}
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
          value=""
          onPersonSelect={(person) => {
            handleAddPerson(person);
            // Clear the dropdown after adding
            if (window[`personDropdownRefresh_add_person`]) {
              window[`personDropdownRefresh_add_person`]();
            }
          }}
          placeholder="Caută și adaugă o persoană..."
          compact={true}
          showCreateButton={true}
          canCreateNew={true}
          createButtonText="Adaugă persoană nouă"          onCreateNew={(personData) => {
            console.log('Create new person requested:', personData);
            setIsPersonModalOpen(true);
          }}
          onRefreshOptions={() => {
            // Refresh the dropdown data after person creation
            if (window[`personDropdownRefresh_add_person`]) {
              window[`personDropdownRefresh_add_person`]();
            }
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
      />

      {/* Roles mapping */}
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
                </div>
                <button
                  onClick={() => handleRemovePerson(role.personId)}
                  className="text-red-500 hover:text-red-700 ml-2 p-1"
                  title="Elimină din spectacol"
                >
                  <i className="fas fa-trash-alt text-sm"></i>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Rol actual în spectacol
                  </label>
                  <div className="text-sm text-gray-600 p-2 bg-gray-50 rounded border">
                    {role.currentRole || 'Niciun rol specific'}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Rol nou în spectacol
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={role.newRole}
                      onChange={(e) => handleRoleChange(role.personId, e.target.value)}
                      placeholder="Ex: Hamlet, Ofelia, Corul, etc."
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    
                    {/* Dropdown with common roles */}
                    <div className="absolute right-0 top-0 h-full">
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            handleRoleChange(role.personId, e.target.value);
                            e.target.value = ''; // Reset select
                          }
                        }}
                        className="h-full px-2 border-l border-gray-300 bg-gray-50 text-gray-600 text-xs rounded-r-md focus:outline-none cursor-pointer"
                        title="Selectează un rol comun"
                      >
                        <option value="">Roluri comune</option>
                        {commonRoles.map(commonRole => (
                          <option key={commonRole} value={commonRole}>
                            {commonRole}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {role.currentRole !== role.newRole && role.newRole && (
                    <p className="text-xs text-blue-600 mt-1">
                      <i className="fas fa-edit mr-1"></i>
                      Modificat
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
      )}

      {/* Help text */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-start">
          <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5"></i>
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">Cum să folosești maparea rolurilor:</p>
            <ul className="text-xs space-y-1">
              <li>• Specifică rolul exact pe care îl joacă fiecare persoană în acest spectacol</li>
              <li>• Poți folosi roluri precum "Hamlet", "Regina", "Corul", "Narator", etc.</li>
              <li>• Aceste roluri vor fi afișate în loc de profesiile generale</li>
              <li>• Modificările se salvează doar după apăsarea butonului "Salvează rolurile"</li>
            </ul>
          </div>
        </div>
      </div>
    </StandardCard>
  );
};

export default ProductionRoleMapper;
