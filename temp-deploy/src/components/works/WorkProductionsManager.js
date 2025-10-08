import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import StandardButton from '../common/StandardButton';
import ProductionCreateModal from '../modals/ProductionCreateModal';
import ProductionsDropdown from '../common/ProductionsDropdown';
import apiClient from '../../services/apiClient';

const WorkProductionsManager = ({ 
  workId,
  relatedProductions = [],
  onProductionsUpdated
}) => {
  const [selectedProductions, setSelectedProductions] = useState([]);
  const [currentProductions, setCurrentProductions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [isProductionModalOpen, setIsProductionModalOpen] = useState(false);// Initialize current productions from props
  useEffect(() => {
    if (relatedProductions && relatedProductions.length > 0) {
      setCurrentProductions(relatedProductions);
      setSelectedProductions(relatedProductions.map(production => production.id));
    }
  }, [relatedProductions]);  const handleProductionsChange = (e) => {
    const newProductionIds = Array.isArray(e.target.value) ? e.target.value : [];
    setSelectedProductions(newProductionIds);
  };

  const handleAddProduction = (production) => {
    if (!production || selectedProductions.includes(production.id)) {
      console.log('Production already exists or is null:', production);
      return; // Production already exists
    }

    console.log('Adding production to selection:', production);

    setSelectedProductions(prev => [...prev, production.id]);
    setCurrentProductions(prev => {
      if (prev.find(p => p.id === production.id)) {
        return prev; // Already exists
      }
      return [...prev, production];
    });
  };  const handleSaveProductions = async () => {
    if (!workId) return;

    setSaving(true);
    setMessage(null);

    try {
      const currentProductionIds = currentProductions.map(production => production.id);
      const selectedProductionIds = selectedProductions;
      const toAdd = selectedProductionIds.filter(id => !currentProductionIds.includes(id));
      const toRemove = currentProductionIds.filter(id => !selectedProductionIds.includes(id));

      // For each production to add, associate this work with it
      for (const productionId of toAdd) {
        await apiClient.post(`/productions/${productionId}/works`, {
          workIds: [workId]
        });
      }

      // For productions to remove, we need to set their work_id to null
      // This requires updating each production individually
      for (const productionId of toRemove) {
        await apiClient.post(`/productions/${productionId}/works`, {
          workIds: [] // Empty array to remove association
        });
      }

      setMessage({
        type: 'success',
        text: 'Spectacolele asociate au fost actualizate cu succes!'
      });

      // Update current productions state by fetching the updated productions
      try {
        const productionsResponse = await apiClient.get(`/works/${workId}/productions`);
        let updatedProductions = [];
        
        if (productionsResponse.data && Array.isArray(productionsResponse.data.productions)) {
          updatedProductions = productionsResponse.data.productions;
        } else if (Array.isArray(productionsResponse.data)) {
          updatedProductions = productionsResponse.data;
        }

        setCurrentProductions(updatedProductions);
        setSelectedProductions(updatedProductions.map(production => production.id));
        
        if (onProductionsUpdated) {
          onProductionsUpdated(updatedProductions);
        }
      } catch (fetchError) {
        console.warn('Could not fetch updated productions:', fetchError);
      }
    } catch (error) {
      console.error('Error saving productions:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || error.message || 'Eroare la salvarea spectacolelor asociate'
      });
    } finally {
      setSaving(false);
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    }
  };  const handleRemoveProduction = (productionId) => {
    setSelectedProductions(prev => prev.filter(id => id !== productionId));
  };

  const handleCreateProduction = (newProduction) => {
    console.log('New production created:', newProduction);
    if (newProduction && newProduction.id) {
      handleAddProduction(newProduction);
      setIsProductionModalOpen(false);
    }
  };

  const hasChanges = () => {
    const currentIds = currentProductions.map(production => production.id).sort();
    const selectedIds = [...selectedProductions].sort();
    return JSON.stringify(currentIds) !== JSON.stringify(selectedIds);
  };return (
    <StandardCard>
      <div className="p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700 flex items-center">
            <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
            Gestionează spectacolele asociate
          </h3>
          {hasChanges() && (
            <StandardButton
              onClick={handleSaveProductions}
              disabled={saving}
              variant="primary"
              size="sm"
              icon={saving ? "fas fa-spinner fa-spin" : "fas fa-save"}
            >
              {saving ? 'Salvez...' : 'Salvează modificările'}
            </StandardButton>
          )}
        </div>
          {/* Message Display */}
        {message && (
          <div className={`mb-4 p-3 rounded-md text-sm ${
            message.type === 'success' 
              ? 'bg-green-100 text-green-700 border border-green-200' 
              : 'bg-red-100 text-red-700 border border-red-200'
          }`}>
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} mr-2`}></i>
            {message.text}
          </div>        )}

        <div className="text-sm text-gray-600 mb-4">
          Selectează spectacolele în care această lucrare a fost adaptată sau reprezentată
        </div>

        {/* Selected Productions Display */}
        {selectedProductions && selectedProductions.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">
              Spectacole selectate ({selectedProductions.length})
            </h4>
            <div className="space-y-2">
              {currentProductions.filter(production => selectedProductions.includes(production.id)).map((production) => (
                <div key={production.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <i className="fas fa-theater-masks text-indigo-500"></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {production.title}
                      </p>
                      {(production.institution || production.premiere_date) && (
                        <p className="text-xs text-gray-500 truncate">
                          {production.institution && (
                            <span>
                              <i className="fas fa-building mr-1"></i>
                              {production.institution}
                            </span>
                          )}
                          {production.institution && production.premiere_date && ' • '}
                          {production.premiere_date && (
                            <span>
                              <i className="fas fa-calendar mr-1"></i>
                              {new Date(production.premiere_date).getFullYear()}
                            </span>
                          )}
                        </p>
                      )}
                    </div>                  </div>
                  <button
                    onClick={() => handleRemoveProduction(production.id)}
                    className="ml-2 text-red-500 hover:text-red-700 focus:outline-none p-1"
                    title="Elimină persoana"
                  >
                    <i className="fas fa-times text-sm"></i>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mb-6">
          <ProductionsDropdown
            label="Selectează spectacole"
            name="productions"
            placeholder="Caută și selectează spectacole..."
            value={selectedProductions}
            onChange={(e) => {
              // ProductionsDropdown sends: { target: { name: 'productions', value: [id1, id2, ...] } }
              const newProductionIds = Array.isArray(e.target.value) ? e.target.value : [];
              console.log('ProductionsDropdown onChange called with:', newProductionIds);
              setSelectedProductions(newProductionIds);
            }}
            onProductionSelect={handleAddProduction}
            showCreateButton={true}
            createButtonText="Adaugă spectacol nou"
            onCreateNew={() => setIsProductionModalOpen(true)}
            canCreateNew={true}
            compact={true}
            maxSelections={10}
          />
          {selectedProductions && selectedProductions.length > 0 && (
            <div className="text-xs text-gray-500 mt-1">
              {selectedProductions.length} {selectedProductions.length === 1 ? 'spectacol selectat' : 'spectacole selectate'}
            </div>
          )}
        </div>
        
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-start">
            <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5"></i>
            <div className="text-sm text-blue-700">              <p className="font-medium mb-1">Cum să folosești gestionarea spectacolelor:</p>
              <ul className="text-xs space-y-1">
                <li>• Poți selecta până la 10 spectacole pentru fiecare lucrare</li>
                <li>• Căutarea funcționează după titlu, instituție și an</li>
                <li>• Poți crea un nou spectacol direct folosind butonul "Adaugă spectacol nou"</li>
                <li>• Modificările se salvează doar după apăsarea butonului "Salvează"</li>
                <li>• Poți elimina individual spectacolele selectate</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Production Creation Modal */}
      {isProductionModalOpen && (
        <ProductionCreateModal
          isOpen={isProductionModalOpen}
          onClose={() => setIsProductionModalOpen(false)}
          onProductionCreated={handleCreateProduction}
        />
      )}
    </StandardCard>
  );
};

export default WorkProductionsManager;
