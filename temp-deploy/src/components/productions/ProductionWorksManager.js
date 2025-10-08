import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import WorksDropdown from '../common/WorksDropdown';
import StandardButton from '../common/StandardButton';
import WorkCreateModal from '../modals/WorkCreateModal';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const ProductionWorksManager = ({ 
  productionId,
  relatedWorks = [],
  onWorksUpdated
}) => {  const [selectedWorks, setSelectedWorks] = useState([]);
  const [currentWorks, setCurrentWorks] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [isWorkModalOpen, setIsWorkModalOpen] = useState(false);
  // Initialize current works from props
  useEffect(() => {
    console.log('🔍📚 ProductionWorksManager: useEffect triggered');
    console.log('🔍📚 ProductionWorksManager: Received props:', { 
      productionId, 
      relatedWorksCount: relatedWorks?.length, 
      relatedWorksType: typeof relatedWorks,
      isArray: Array.isArray(relatedWorks),
      relatedWorks: relatedWorks?.slice(0, 3) // Show first 3 for debugging
    });
    
    if (!productionId) {
      console.log('⚠️📚 ProductionWorksManager: No productionId provided, skipping initialization');
      return;
    }

    const safeRelatedWorks = Array.isArray(relatedWorks) ? relatedWorks : [];
    console.log('✅📚 ProductionWorksManager: Initializing with related works:', safeRelatedWorks.length, 'works');
    console.log('🎯📚 ProductionWorksManager: Setting component state...');
    
    // Always set the current state based on the provided related works
    setCurrentWorks(safeRelatedWorks);
    setSelectedWorks(safeRelatedWorks.map(work => work.id));
    
    if (safeRelatedWorks.length > 0) {
      console.log('📋📚 ProductionWorksManager: Initialized with works:', safeRelatedWorks.map(w => `${w.name_ro || w.title || w.name} (${w.id})`));
    } else {
      console.log('📋📚 ProductionWorksManager: Initialized with empty works list');
    }
    console.log('✅📚 ProductionWorksManager: State initialization complete');
  }, [productionId, relatedWorks]);
  const handleWorksChange = (e) => {
    const newWorkIds = Array.isArray(e.target.value) ? e.target.value : [];
    setSelectedWorks(newWorkIds);
  };
  const handleAddWork = (work) => {
    const safeSelectedWorks = Array.isArray(selectedWorks) ? selectedWorks : [];
    if (!work || safeSelectedWorks.includes(work.id)) {
      console.log('Work already exists or is null:', work);
      return; // Work already exists
    }

    console.log('Adding work to selection:', work);

    // Update selectedWorks
    setSelectedWorks(prev => {
      const safePrev = Array.isArray(prev) ? prev : [];
      return [...safePrev, work.id];
    });

    // Add work to currentWorks if not already there
    setCurrentWorks(prev => {
      const safePrev = Array.isArray(prev) ? prev : [];
      if (safePrev.find(w => w.id === work.id)) {
        return safePrev; // Already exists
      }
      return [...safePrev, work];
    });
  };

  const handleSaveWorks = async () => {
    if (!productionId) return;

    setSaving(true);
    setMessage(null);

    try {
      // Send the updated works to the backend
      const response = await apiClient.post(`/productions/${productionId}/works`, {
        workIds: selectedWorks
      });

      if (response.data.success) {
        setMessage({
          type: 'success',
          text: 'Lucrările asociate au fost actualizate cu succes!'
        });        // Update current works state by fetching the updated works
        try {
          const worksResponse = await apiClient.get(`/productions/${productionId}/works`);
          if (worksResponse.data && Array.isArray(worksResponse.data)) {
            console.log('🔄📚 ProductionWorksManager: Updating state after save with', worksResponse.data.length, 'works');
            setCurrentWorks(worksResponse.data);
            setSelectedWorks(worksResponse.data.map(work => work.id)); // Update selected works
            
            if (onWorksUpdated) {
              onWorksUpdated(worksResponse.data);
            }
          }
        } catch (fetchError) {
          console.warn('Could not fetch updated works:', fetchError);
        }
      } else {
        throw new Error(response.data.message || 'Eroare la salvarea lucrărilor');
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
    // Only update selectedWorks - currentWorks represents the saved state
    setSelectedWorks(prev => {
      const safePrev = Array.isArray(prev) ? prev : [];
      return safePrev.filter(id => id !== workId);
    });
  };
  const hasChanges = () => {
    const safeCurrentWorks = Array.isArray(currentWorks) ? currentWorks : [];
    const safeSelectedWorks = Array.isArray(selectedWorks) ? selectedWorks : [];
    const currentWorkIds = safeCurrentWorks.map(work => work.id).sort();
    const selectedWorkIds = [...safeSelectedWorks].sort();
    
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
        Selectează lucrările care sunt asociate cu acest spectacol (adaptări, piese originale, etc.)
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
            text: `Lucrarea "${newWork.title || newWork.name_ro}" a fost creată și adăugată la spectacol!`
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
              <li>• Poți selecta până la 10 lucrări pentru fiecare spectacol</li>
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

export default ProductionWorksManager;
