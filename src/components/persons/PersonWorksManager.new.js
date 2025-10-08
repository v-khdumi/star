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
}) => {
  const [selectedWorks, setSelectedWorks] = useState([]);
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
      const response = await apiClient.post(`/persons/${personId}/works`, {
        workIds: selectedWorks
      });

      if (response.success) {
        setMessage({ type: 'success', text: 'Lucrările au fost actualizate cu succes' });
        
        // Refresh works data if callback provided
        if (onWorksUpdated) {
          onWorksUpdated();
        }
      } else {
        throw new Error(response.error || 'Eroare la actualizarea lucrărilor');
      }
    } catch (error) {
      console.error('Error saving works:', error);
      setMessage({ type: 'error', text: error.message || 'Eroare la actualizarea lucrărilor' });
    } finally {
      setSaving(false);
    }
  };

  const handleWorkCreated = (newWork) => {
    console.log('New work created:', newWork);
    // Add the new work to current works and select it
    setCurrentWorks(prev => [...prev, newWork]);
    setSelectedWorks(prev => [...prev, newWork.id]);
    setIsWorkModalOpen(false);
  };

  const handleCreateWorkModal = (workData) => {
    console.log('Opening create work modal with data:', workData);
    setIsWorkModalOpen(true);
  };

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <StandardCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-center">
          <i className="fas fa-book text-indigo-500 mr-2"></i>
          Gestionează lucrările asociate
        </h3>
      </div>

      {message && (
        <div className={`p-3 rounded mb-4 ${
          message.type === 'success' 
            ? 'bg-green-100 border border-green-200 text-green-800' 
            : 'bg-red-100 border border-red-200 text-red-800'
        }`}>
          {message.text}
        </div>
      )}

      <div className="space-y-4">
        {/* Works Selection */}
        <WorksDropdown
          label="Lucrări"
          name="works"
          value={selectedWorks}
          onChange={handleWorksChange}
          placeholder="Caută și selectează lucrări..."
          compact={true}
          showCreateButton={true}
          canCreateNew={true}
          createButtonText="Adaugă lucrare nouă"
          onCreateNew={handleCreateWorkModal}
        />

        {/* Save Button */}
        <div className="flex justify-end">
          <StandardButton
            onClick={handleSaveWorks}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2"
          >
            {saving ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se salvează...
              </>
            ) : (
              'Salvează modificările'
            )}
          </StandardButton>
        </div>
      </div>

      {/* Work Creation Modal */}
      {isWorkModalOpen && (
        <WorkCreateModal
          isOpen={isWorkModalOpen}
          onClose={() => setIsWorkModalOpen(false)}
          onWorkCreated={handleWorkCreated}
        />
      )}
    </StandardCard>
  );
};

export default PersonWorksManager;
