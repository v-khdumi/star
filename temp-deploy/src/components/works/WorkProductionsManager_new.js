import React, { useState, useEffect } from 'react';
import ProductionsDropdown from '../common/ProductionsDropdown';
import StandardButton from '../common/StandardButton';
import ProductionCreateModal from '../modals/ProductionCreateModal';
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
  const [isProductionModalOpen, setIsProductionModalOpen] = useState(false);

  // Initialize current productions from props
  useEffect(() => {
    if (relatedProductions && relatedProductions.length > 0) {
      setCurrentProductions(relatedProductions);
      setSelectedProductions(relatedProductions.map(production => production.id));
    }
  }, [relatedProductions]);

  const handleProductionsChange = (e) => {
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
  };

  const handleSaveProductions = async () => {
    if (!workId) return;

    setSaving(true);
    setMessage(null);

    try {
      const currentProductionIds = currentProductions.map(production => production.id);
      const toAdd = selectedProductions.filter(id => !currentProductionIds.includes(id));
      const toRemove = currentProductionIds.filter(id => !selectedProductions.includes(id));

      // Remove productions that are no longer selected
      for (const productionId of toRemove) {
        await apiClient.delete(`/works/${workId}/productions/${productionId}`);
      }

      // Add new productions
      for (const productionId of toAdd) {
        await apiClient.post(`/works/${workId}/productions`, {
          productionId: productionId
        });
      }

      setMessage({
        type: 'success',
        text: 'Spectacolele asociate au fost actualizate cu succes!'
      });

      // Update current productions state by fetching the updated productions
      try {
        const productionsResponse = await apiClient.get(`/works/${workId}/productions`);
        if (productionsResponse.data && Array.isArray(productionsResponse.data)) {
          setCurrentProductions(productionsResponse.data);
          if (onProductionsUpdated) {
            onProductionsUpdated(productionsResponse.data);
          }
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
  };

  const handleRemoveProduction = (productionId) => {
    setSelectedProductions(prev => prev.filter(id => id !== productionId));
  };

  const hasChanges = () => {
    const currentProductionIds = currentProductions.map(production => production.id).sort();
    const selectedProductionIds = [...selectedProductions].sort();
    
    return JSON.stringify(currentProductionIds) !== JSON.stringify(selectedProductionIds);
  };

  return (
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
        Selectează spectacolele care sunt asociate cu această lucrare
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Selectează spectacole
        </label>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Spectacole</label>      
          <div className="relative">
            <div className="relative">
              <input 
                type="text" 
                name="productions" 
                placeholder="Caută și selectează spectacole..." 
                className="
                  w-full border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent transition-colors
                  py-1.5 px-2 text-xs
                  pr-16
                " 
                value=""
                readOnly
              />
              <div className="absolute inset-y-0 right-0 flex items-center">
                <button 
                  type="button" 
                  className="text-blue-600 hover:text-blue-800 focus:outline-none mr-2 p-1" 
                  title="Adaugă spectacol nou"
                  onClick={() => setIsProductionModalOpen(true)}
                >
                  <i className="fas fa-plus-circle text-xs"></i>
                </button>
                <div className="pointer-events-none mr-2">
                  <i className="fas fa-chevron-down text-gray-400 text-xs transform transition-transform"></i>
                </div>
              </div>
            </div>
            <ProductionsDropdown
              name="productions"
              value={selectedProductions}
              onChange={handleProductionsChange}
              onAddNew={() => setIsProductionModalOpen(true)}
              onSelect={handleAddProduction}
              size="sm"
              multiple
            />
          </div>
        </div>      
      </div>

      {/* Selected Productions List */}
      {selectedProductions.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">Spectacole selectate ({selectedProductions.length}):</h4>
          <div className="space-y-1">
            {currentProductions
              .filter(production => selectedProductions.includes(production.id))
              .map(production => (
                <div key={production.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-md text-sm">
                  <div className="flex items-center">
                    <i className="fas fa-theater-masks text-gray-400 mr-2 text-xs"></i>
                    <span className="font-medium">
                      {production.title}
                    </span>
                    {production.year && (
                      <span className="text-gray-500 ml-2">({production.year})</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleRemoveProduction(production.id)}
                    className="text-red-500 hover:text-red-700 focus:outline-none ml-2"
                    title="Elimină spectacolul"
                  >
                    <i className="fas fa-times text-xs"></i>
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-start">
          <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5"></i>
          <div className="text-sm text-blue-700">            
            <p className="font-medium mb-1">Cum să folosești gestionarea spectacolelor:</p>
            <ul className="text-xs space-y-1">
              <li>• Poți selecta până la 20 de spectacole pentru fiecare lucrare</li>
              <li>• Căutarea funcționează după titlu și an</li>
              <li>• Poți crea un spectacol nou direct folosind butonul "Adaugă spectacol nou"</li>
              <li>• Modificările se salvează doar după apăsarea butonului "Salvează"</li>
              <li>• Poți elimina individual spectacolele selectate</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Production Create Modal */}
      <ProductionCreateModal
        isOpen={isProductionModalOpen}
        onClose={() => setIsProductionModalOpen(false)}
        onProductionCreated={handleAddProduction}
      />
    </div>
  );
};

export default WorkProductionsManager;
