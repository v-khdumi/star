import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import WorksDropdown from '../common/WorksDropdown';
import StandardButton from '../common/StandardButton';
import WorkCreateModal from '../modals/WorkCreateModal';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const PersonWorksManager = ({ 
  personId,
  relatedWorks = [],
  onWorksUpdated
}) => {  const [selectedWorks, setSelectedWorks] = useState([]);
  const [currentWorks, setCurrentWorks] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [isWorkModalOpen, setIsWorkModalOpen] = useState(false);

  // Initialize current works from props
  useEffect(() => {
    if (relatedWorks && relatedWorks.length > 0) {
      setCurrentWorks(relatedWorks);
      setSelectedWorks(relatedWorks.map(work => work.id));
    }
  }, [relatedWorks]);
  const handleWorksChange = (e) => {
    const newWorkIds = Array.isArray(e.target.value) ? e.target.value : [];
    setSelectedWorks(newWorkIds);
  };

  const handleAddWork = (work) => {
    if (!work || selectedWorks.includes(work.id)) {
      console.log('Work already exists or is null:', work);
      return; // Work already exists
    }

    console.log('Adding work to selection:', work);

    setSelectedWorks(prev => [...prev, work.id]);
    setCurrentWorks(prev => {
      if (prev.find(w => w.id === work.id)) {
        return prev; // Already exists
      }
      return [...prev, work];
    });
  };
  const handleSaveWorks = async () => {
    if (!personId) return;

    setSaving(true);
    setMessage(null);

    try {
      const currentWorkIds = currentWorks.map(work => work.id);
      const toAdd = selectedWorks.filter(id => !currentWorkIds.includes(id));
      const toRemove = currentWorkIds.filter(id => !selectedWorks.includes(id));

      // Remove works that are no longer selected
      for (const workId of toRemove) {
        await apiClient.delete(`/persons/${personId}/works/${workId}`);
      }

      // Add new works
      for (const workId of toAdd) {
        await apiClient.post(`/persons/${personId}/works`, {
          workId: workId
        });
      }

      setMessage({
        type: 'success',
        text: 'Lucrările asociate au fost actualizate cu succes!'
      });

      // Update current works state by fetching the updated works
      try {
        const worksResponse = await apiClient.get(`/persons/${personId}/works`);
        if (worksResponse.data && Array.isArray(worksResponse.data)) {
          setCurrentWorks(worksResponse.data);
          if (onWorksUpdated) {
            onWorksUpdated(worksResponse.data);
          }
        }
      } catch (fetchError) {
        console.warn('Could not fetch updated works:', fetchError);
      }
    } catch (error) {
      console.error('Error saving works:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || error.message || 'Eroare la salvarea lucrărilor asociate'
      });
    } finally {
      setSaving(false);
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    }
  };

  const handleRemoveWork = (workId) => {
    setSelectedWorks(prev => prev.filter(id => id !== workId));
  };

  const hasChanges = () => {
    const currentWorkIds = currentWorks.map(work => work.id).sort();
    const selectedWorkIds = [...selectedWorks].sort();
    
    return JSON.stringify(currentWorkIds) !== JSON.stringify(selectedWorkIds);
  };

  return (
    <StandardCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-center">
          <i className="fas fa-book text-indigo-500 mr-2"></i>
          Gestionează lucrările asociate
        </h3>
        {hasChanges() && (
          <StandardButton
            onClick={handleSaveWorks}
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
        Selectează lucrările care sunt asociate cu această persoană (autorul operelor, colaborări etc.)
      </div>      {/* Works Selection Dropdown */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Selectează lucrări
        </label>
        <WorksDropdown
          name="works"
          value={selectedWorks}
          onChange={handleWorksChange}
          onWorkSelect={(work) => {
            handleAddWork(work);
            // Clear the dropdown after adding
            if (window[`worksDropdownRefresh_works`]) {
              window[`worksDropdownRefresh_works`]();
            }
          }}
          placeholder="Caută și selectează lucrări..."
          compact={true}
          maxSelections={10}
          showCreateButton={true}
          canCreateNew={true}
          createButtonText="Adaugă lucrare nouă"
          onCreateNew={(workData) => {
            console.log('Create new work requested:', workData);
            setIsWorkModalOpen(true);
          }}
          onRefreshOptions={() => {
            // Refresh the dropdown data after work creation
            if (window[`worksDropdownRefresh_works`]) {
              window[`worksDropdownRefresh_works`]();
            }
          }}        />
      </div>

      {/* Work Create Modal */}
      <WorkCreateModal
        isOpen={isWorkModalOpen}
        onClose={() => setIsWorkModalOpen(false)}
        onWorkCreated={(newWork) => {
          console.log('Work created:', newWork);
          // Add the new work to the selection
          handleAddWork(newWork);
          // Close modal
          setIsWorkModalOpen(false);
          // Show success message
          setMessage({
            type: 'success',
            text: `Lucrarea "${newWork.title || newWork.name_ro}" a fost creată și adăugată la persoană!`
          });
          // Clear success message after 5 seconds
          setTimeout(() => {
            setMessage(null);
          }, 5000);
        }}
      />

      {/* Currently Selected Works */}
      {selectedWorks.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Lucrări selectate ({selectedWorks.length})
          </h4>
          <div className="space-y-2">
            {currentWorks
              .filter(work => selectedWorks.includes(work.id))
              .map((work) => (
                <div
                  key={work.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex items-center flex-1 min-w-0">
                    <i className="fas fa-book text-indigo-500 w-5 mr-3"></i>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 truncate">
                        {cleanText(work.name_ro || work.title || work.name || work.name_original || '-')}
                      </p>
                      {(work.author || work.authors_names) && (
                        <p className="text-xs text-gray-500 truncate">
                          {cleanText(work.author || work.authors_names)}
                        </p>
                      )}
                      {work.category_name && (
                        <p className="text-xs text-gray-400 truncate">
                          {cleanText(work.category_name)}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveWork(work.id)}
                    className="ml-2 text-red-500 hover:text-red-700 focus:outline-none p-1"
                    title="Elimină lucrarea"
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
          <div className="text-sm text-blue-700">            <p className="font-medium mb-1">Cum să folosești gestionarea lucrărilor:</p>
            <ul className="text-xs space-y-1">
              <li>• Poți selecta până la 10 lucrări pentru fiecare persoană</li>
              <li>• Căutarea funcționează după titlu, autor și categorie</li>
              <li>• Poți crea o nouă lucrare direct folosind butonul "Adaugă lucrare nouă"</li>
              <li>• Modificările se salvează doar după apăsarea butonului "Salvează"</li>
              <li>• Poți elimina individual lucrările selectate</li>
            </ul>
          </div>
        </div>
      </div>
    </StandardCard>
  );
};

export default PersonWorksManager;
