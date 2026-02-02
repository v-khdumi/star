// PersonNameVariantsTab - New component for managing person name variants
import React, { useState } from 'react';
import FormInput from '../form/FormInput';
import SearchableSelect from '../common/SearchableSelect';

const PersonNameVariantsTab = ({ 
  personVariants = [],
  setPersonVariants = () => {},
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {
  const [newVariant, setNewVariant] = useState({
    firstName: '',
    lastName: '',
    variantType: 'alias'
  });
  
  const [localError, setLocalError] = useState('');
  
  const variantTypeOptions = [
    { value: 'alias', label: 'Alias / Pseudonim' },
    { value: 'birth_name', label: 'Nume la naștere' },
    { value: 'stage_name', label: 'Nume de scenă' },
    { value: 'married_name', label: 'Nume după căsătorie' },
    { value: 'other', label: 'Altele' }
  ];
  
  const handleVariantChange = (e) => {
    const { name, value } = e.target;
    setNewVariant(prev => ({ ...prev, [name]: value }));
    setLocalError('');
  };
  
  const handleAddVariant = () => {
    if (!newVariant.firstName.trim() && !newVariant.lastName.trim()) {
      setLocalError('Introduceți cel puțin prenumele sau numele');
      return;
    }
    
    // Check for duplicates
    const isDuplicate = personVariants.some(v => 
      v.firstName === newVariant.firstName && v.lastName === newVariant.lastName
    );
    
    if (isDuplicate) {
      setLocalError('Această variantă există deja');
      return;
    }
    
    setPersonVariants(prev => [...prev, { ...newVariant, id: Date.now() }]);
    setNewVariant({ firstName: '', lastName: '', variantType: 'alias' });
    setLocalError('');
  };
  
  const handleRemoveVariant = (id) => {
    setPersonVariants(prev => prev.filter(variant => variant.id !== id));
  };
  
  const getVariantTypeLabel = (type) => {
    const option = variantTypeOptions.find(opt => opt.value === type);
    return option ? option.label : type;
  };
  return (
    <div className="h-full">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        
        {/* Explanation */}
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
          <div className="flex items-start">
            <i className="fas fa-info-circle text-blue-600 mt-0.5 mr-2"></i>
            <div>
              <h4 className={`font-medium text-blue-800 mb-1 ${labelSizeOverride || 'text-sm'}`}>
                Despre variantele de nume
              </h4>
              <p className={`text-blue-700 ${textSizeOverride || 'text-xs'}`}>
                Adăugați toate variantele de nume sub care persoana este cunoscută: pseudonime, 
                nume de scenă, nume la naștere, nume după căsătorie, etc. Acestea vor fi folosite 
                în căutare pentru a găsi persoana mai ușor.
              </p>
            </div>
          </div>
        </div>
        
        {/* Existing Variants */}
        {personVariants.length > 0 && (
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h3 className={`font-semibold text-gray-700 mb-3 flex items-center ${labelSizeOverride || 'text-sm'}`}>
              <i className="fas fa-list mr-2 text-blue-600"></i>
              Variante existente ({personVariants.length})
            </h3>
            
            <div className="space-y-2">
              {personVariants.map((variant, index) => (
                <div 
                  key={variant.id || index} 
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-md border border-gray-200 hover:border-blue-300 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium text-gray-900 ${textSizeOverride || 'text-sm'}`}>
                        {variant.lastName}, {variant.firstName}
                      </span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs">
                        {getVariantTypeLabel(variant.variantType)}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(variant.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    title="Elimină varianta"
                  >
                    <i className="fas fa-trash-alt text-sm"></i>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Add New Variant Form */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className={`font-semibold text-gray-700 mb-4 flex items-center ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-plus-circle mr-2 text-green-600"></i>
            Adaugă variantă nouă
          </h3>
          
          <div className="space-y-3">
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-5">
                <FormInput
                  label="Prenume"
                  name="firstName"
                  value={newVariant.firstName}
                  onChange={handleVariantChange}
                  placeholder="Prenume alternativ"
                  textSizeOverride={textSizeOverride}
                  labelSizeOverride={labelSizeOverride}
                  compact={true}
                />
              </div>
              
              <div className="col-span-5">
                <FormInput
                  label="Nume"
                  name="lastName"
                  value={newVariant.lastName}
                  onChange={handleVariantChange}
                  placeholder="Nume alternativ"
                  textSizeOverride={textSizeOverride}
                  labelSizeOverride={labelSizeOverride}
                  compact={true}
                />
              </div>
              
              <div className="col-span-2 flex items-end">
                <button
                  type="button"
                  onClick={handleAddVariant}
                  disabled={!newVariant.firstName.trim() && !newVariant.lastName.trim()}
                  className="w-full px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center justify-center transition-colors"
                  title="Adaugă varianta"
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
            </div>
            
            <div>
              <SearchableSelect
                label="Tip variantă"
                name="variantType"
                value={newVariant.variantType}
                onChange={handleVariantChange}
                options={variantTypeOptions}
                placeholder="Selectează tipul..."
                emptyMessage="Niciun tip disponibil"
                className={textSizeOverride || 'text-xs'}
                icon="fa-tag"
              />
            </div>
            
            {(localError || errors.variant) && (
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-xs flex items-center">
                <i className="fas fa-exclamation-circle mr-2"></i>
                {localError || errors.variant}
              </div>
            )}
          </div>
          
          {/* Tips */}
          <div className="mt-4 p-3 bg-gray-50 rounded text-xs text-gray-600">
            <i className="fas fa-lightbulb text-yellow-500 mr-1"></i>
            <strong>Sfat:</strong> Formatul "Nume, Prenume" va fi folosit automat în interfață pentru o căutare mai ușoară.
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonNameVariantsTab;
