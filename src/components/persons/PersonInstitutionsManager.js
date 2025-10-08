import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import InstitutionsDropdown from '../common/InstitutionsDropdown';
import StandardButton from '../common/StandardButton';
import InstitutionCreateModal from '../modals/InstitutionCreateModal';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const PersonInstitutionsManager = ({ 
  personId,
  relatedInstitutions = [],
  onInstitutionsUpdated
}) => {
  const [selectedInstitutions, setSelectedInstitutions] = useState([]);
  const [currentInstitutions, setCurrentInstitutions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [isInstitutionModalOpen, setIsInstitutionModalOpen] = useState(false);

  // Initialize current institutions from props
  useEffect(() => {
    if (relatedInstitutions && relatedInstitutions.length > 0) {
      setCurrentInstitutions(relatedInstitutions);
      setSelectedInstitutions(relatedInstitutions.map(institution => institution.id));
    }
  }, [relatedInstitutions]);

  const handleInstitutionsChange = (e) => {
    const newInstitutionIds = Array.isArray(e.target.value) ? e.target.value : [];
    setSelectedInstitutions(newInstitutionIds);
  };

  const handleAddInstitution = (institution) => {
    if (!institution || selectedInstitutions.includes(institution.id)) {
      console.log('Institution already exists or is null:', institution);
      return; // Institution already exists
    }

    console.log('Adding institution to selection:', institution);

    setSelectedInstitutions(prev => [...prev, institution.id]);
    setCurrentInstitutions(prev => {
      if (prev.find(i => i.id === institution.id)) {
        return prev; // Already exists
      }
      return [...prev, institution];
    });
  };
  const handleSaveInstitutions = async () => {
    if (!personId) return;

    setSaving(true);
    setMessage(null);

    try {
      const currentInstitutionIds = currentInstitutions.map(institution => institution.id);
      const toAdd = selectedInstitutions.filter(id => !currentInstitutionIds.includes(id));
      const toRemove = currentInstitutionIds.filter(id => !selectedInstitutions.includes(id));

      // Remove institutions that are no longer selected
      for (const institutionId of toRemove) {
        await apiClient.delete(`/persons/${personId}/institutions/${institutionId}`);
      }

      // Add new institutions
      for (const institutionId of toAdd) {
        await apiClient.post(`/persons/${personId}/institutions`, {
          institutionId: institutionId
        });
      }

      setMessage({
        type: 'success',
        text: 'Instituțiile asociate au fost actualizate cu succes!'
      });

      // Update current institutions state by fetching the updated institutions
      try {
        const institutionsResponse = await apiClient.get(`/persons/${personId}/institutions`);
        if (institutionsResponse.data && Array.isArray(institutionsResponse.data)) {
          setCurrentInstitutions(institutionsResponse.data);
          if (onInstitutionsUpdated) {
            onInstitutionsUpdated(institutionsResponse.data);
          }
        }
      } catch (fetchError) {
        console.warn('Could not fetch updated institutions:', fetchError);
      }
    } catch (error) {
      console.error('Error saving institutions:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || error.message || 'Eroare la salvarea instituțiilor asociate'
      });
    } finally {
      setSaving(false);
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    }
  };

  const handleRemoveInstitution = (institutionId) => {
    setSelectedInstitutions(prev => prev.filter(id => id !== institutionId));
  };

  const hasChanges = () => {
    const currentInstitutionIds = currentInstitutions.map(institution => institution.id).sort();
    const selectedInstitutionIds = [...selectedInstitutions].sort();
    
    return JSON.stringify(currentInstitutionIds) !== JSON.stringify(selectedInstitutionIds);
  };

  return (
    <StandardCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-center">
          <i className="fas fa-university text-indigo-500 mr-2"></i>
          Gestionează instituții asociate
        </h3>
        {hasChanges() && (
          <StandardButton
            onClick={handleSaveInstitutions}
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
        Selectează instituțiile cu care această persoană a colaborat (teatre, companii, școli, etc.)
      </div>

      {/* Institutions Selection Dropdown */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Selectează instituții
        </label>
        <InstitutionsDropdown
          name="institutions"
          value={selectedInstitutions}
          onChange={handleInstitutionsChange}
          onInstitutionSelect={(institution) => {
            handleAddInstitution(institution);
            // Clear the dropdown after adding
            if (window[`institutionsDropdownRefresh_institutions`]) {
              window[`institutionsDropdownRefresh_institutions`]();
            }
          }}
          placeholder="Caută și selectează instituții..."
          compact={true}
          maxSelections={10}
          showCreateButton={true}
          canCreateNew={true}
          createButtonText="Adaugă instituție nouă"
          onCreateNew={(institutionData) => {
            console.log('Create new institution requested:', institutionData);
            setIsInstitutionModalOpen(true);
          }}
          onRefreshOptions={() => {
            // Refresh the dropdown data after institution creation
            if (window[`institutionsDropdownRefresh_institutions`]) {
              window[`institutionsDropdownRefresh_institutions`]();
            }
          }}
        />
      </div>

      {/* Institution Create Modal */}
      <InstitutionCreateModal
        isOpen={isInstitutionModalOpen}
        onClose={() => setIsInstitutionModalOpen(false)}
        onInstitutionCreated={(newInstitution) => {
          console.log('Institution created:', newInstitution);
          // Add the new institution to the selection
          handleAddInstitution(newInstitution);
          // Close modal
          setIsInstitutionModalOpen(false);
          // Show success message
          setMessage({
            type: 'success',
            text: `Instituția "${newInstitution.name_ro || newInstitution.name}" a fost creată și adăugată la persoană!`
          });
          // Clear success message after 5 seconds
          setTimeout(() => {
            setMessage(null);
          }, 5000);
        }}
      />

      {/* Currently Selected Institutions */}
      {selectedInstitutions.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Instituții selectate ({selectedInstitutions.length})
          </h4>
          <div className="space-y-2">
            {currentInstitutions
              .filter(institution => selectedInstitutions.includes(institution.id))
              .map((institution) => (
                <div
                  key={institution.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex items-center flex-1 min-w-0">
                    <i className="fas fa-university text-indigo-500 w-5 mr-3"></i>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 truncate">
                        {cleanText(institution.name_ro || institution.name || '-')}
                      </p>
                      {institution.city && (
                        <p className="text-xs text-gray-500 truncate">
                          {cleanText(institution.city)}
                        </p>
                      )}
                      {institution.type && (
                        <p className="text-xs text-gray-400 truncate">
                          {cleanText(institution.type)}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveInstitution(institution.id)}
                    className="ml-2 text-red-500 hover:text-red-700 focus:outline-none p-1"
                    title="Elimină instituția"
                  >
                    <i className="fas fa-times text-sm"></i>
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Help text */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-start">
          <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5"></i>
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">Cum să folosești gestionarea instituțiilor:</p>
            <ul className="text-xs space-y-1">
              <li>• Poți selecta până la 10 instituții pentru fiecare persoană</li>
              <li>• Căutarea funcționează după nume, oraș și tip</li>
              <li>• Poți crea o nouă instituție direct folosind butonul "Adaugă instituție nouă"</li>
              <li>• Modificările se salvează doar după apăsarea butonului "Salvează"</li>
              <li>• Poți elimina individual instituțiile selectate</li>
            </ul>
          </div>
        </div>
      </div>
    </StandardCard>
  );
};

export default PersonInstitutionsManager;
