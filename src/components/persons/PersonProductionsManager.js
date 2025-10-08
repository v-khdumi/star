import React, { useState, useEffect } from 'react';
import StandardCard from '../common/StandardCard';
import ProductionsDropdown from '../common/ProductionsDropdown';
import StandardButton from '../common/StandardButton';
import ProductionCreateModal from '../modals/ProductionCreateModal';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const PersonProductionsManager = ({ 
  personId,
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
  };  const handleSaveProductions = async () => {
    if (!personId) return;

    setSaving(true);
    setMessage(null);    try {
      console.log(`🔄 Saving productions for person ${personId}`);
      console.log(`📊 Current productions:`, currentProductions.map(p => ({ id: p.id, title: p.title })));
      console.log(`📊 Selected productions:`, selectedProductions);
      
      const currentProductionIds = currentProductions.map(production => production.id);
      const toAdd = selectedProductions.filter(id => !currentProductionIds.includes(id));
      const toRemove = currentProductionIds.filter(id => !selectedProductions.includes(id));
      
      console.log(`➕ Productions to add:`, toAdd);
      console.log(`➖ Productions to remove:`, toRemove);

      // Remove productions that are no longer selected
      for (const productionId of toRemove) {
        await apiClient.delete(`/persons/${personId}/productions/${productionId}`);
      }      // Add new productions
      for (const productionId of toAdd) {
        console.log(`🔄 Adding production ${productionId} to person ${personId}`);
        console.log(`📤 Request data:`, { productionId: productionId });
        
        try {
          await apiClient.post(`/persons/${personId}/productions`, {
            productionId: productionId
          });
          console.log(`✅ Successfully added production ${productionId}`);
        } catch (addError) {
          console.error(`❌ Failed to add production ${productionId}:`, addError);
          console.error(`❌ Error response:`, addError.response?.data);
          throw addError; // Re-throw to be caught by outer try-catch
        }
      }

      setMessage({
        type: 'success',
        text: 'Spectacolele asociate au fost actualizate cu succes!'
      });

      // Update current productions state by fetching the updated productions
      try {
        const productionsResponse = await apiClient.get(`/persons/${personId}/productions`);
        if (productionsResponse.data && Array.isArray(productionsResponse.data)) {
          setCurrentProductions(productionsResponse.data);
          if (onProductionsUpdated) {
            onProductionsUpdated(productionsResponse.data);
          }
        }
      } catch (fetchError) {
        console.warn('Could not fetch updated productions:', fetchError);
      }    } catch (error) {
      console.error('❌ Error saving productions:', error);
      console.error('❌ Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          data: error.config?.data
        }
      });
      
      let errorMessage = 'Eroare la salvarea spectacolelor asociate';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({
        type: 'error',
        text: errorMessage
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
    <StandardCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-center">
          <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
          Gestionează spectacole asociate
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
        Selectează spectacolele în care a fost implicată această persoană (regizor, actor, scenograf, etc.)
      </div>

      {/* Productions Selection Dropdown */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Selectează spectacole
        </label>
        <ProductionsDropdown
          name="productions"
          value={selectedProductions}
          onChange={handleProductionsChange}
          onProductionSelect={(production) => {
            handleAddProduction(production);
            // Clear the dropdown after adding
            if (window[`productionsDropdownRefresh_productions`]) {
              window[`productionsDropdownRefresh_productions`]();
            }
          }}
          placeholder="Caută și selectează spectacole..."
          compact={true}
          maxSelections={10}
          showCreateButton={true}
          canCreateNew={true}
          createButtonText="Adaugă spectacol nou"
          onCreateNew={(productionData) => {
            console.log('Create new production requested:', productionData);
            setIsProductionModalOpen(true);
          }}
          onRefreshOptions={() => {
            // Refresh the dropdown data after production creation
            if (window[`productionsDropdownRefresh_productions`]) {
              window[`productionsDropdownRefresh_productions`]();
            }
          }}
        />
      </div>

      {/* Production Create Modal */}
      <ProductionCreateModal
        isOpen={isProductionModalOpen}
        onClose={() => setIsProductionModalOpen(false)}
        onProductionCreated={(newProduction) => {
          console.log('Production created:', newProduction);
          // Add the new production to the selection
          handleAddProduction(newProduction);
          // Close modal
          setIsProductionModalOpen(false);
          // Show success message
          setMessage({
            type: 'success',
            text: `Spectacolul "${newProduction.name_ro || newProduction.title || newProduction.name}" a fost creat și adăugat la persoană!`
          });
          // Clear success message after 5 seconds
          setTimeout(() => {
            setMessage(null);
          }, 5000);
        }}
      />

      {/* Currently Selected Productions */}
      {selectedProductions.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Spectacole selectate ({selectedProductions.length})
          </h4>
          <div className="space-y-2">
            {currentProductions
              .filter(production => selectedProductions.includes(production.id))
              .map((production) => (
                <div
                  key={production.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex items-center flex-1 min-w-0">
                    <i className="fas fa-theater-masks text-indigo-500 w-5 mr-3"></i>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 truncate">
                        {cleanText(production.name_ro || production.title || production.name || '-')}
                      </p>
                      {production.institution_name && (
                        <p className="text-xs text-gray-500 truncate">
                          {cleanText(production.institution_name)}
                        </p>
                      )}
                      {production.year_premiere && (
                        <p className="text-xs text-gray-400 truncate">
                          Premiera: {production.year_premiere}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveProduction(production.id)}
                    className="ml-2 text-red-500 hover:text-red-700 focus:outline-none p-1"
                    title="Elimină spectacolul"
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
            <p className="font-medium mb-1">Cum să folosești gestionarea spectacolelor:</p>
            <ul className="text-xs space-y-1">
              <li>• Poți selecta până la 10 spectacole pentru fiecare persoană</li>
              <li>• Căutarea funcționează după titlu, instituție și an</li>
              <li>• Poți crea un nou spectacol direct folosind butonul "Adaugă spectacol nou"</li>
              <li>• Modificările se salvează doar după apăsarea butonului "Salvează"</li>
              <li>• Poți elimina individual spectacolele selectate</li>
            </ul>
          </div>
        </div>
      </div>
    </StandardCard>
  );
};

export default PersonProductionsManager;
