import React from 'react';
import FormInput from '../form/FormInput';

const ProductionDescriptionTab = ({ formData = {}, handleChange = () => {}, errors = {} }) => {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
          <i className="fas fa-file-alt text-gray-500"></i>
          Descrieri și note
        </h3>
        
        <div className="space-y-3">
          <FormInput
            label="Sinopsis"
            name="synopsis"
            type="textarea"
            value={formData.synopsis}
            onChange={handleChange}
            error={errors.synopsis}
            placeholder="Descrierea pe scurt a spectacolului..."
            textareaRows={6}
            autoResize={true}
            compact={true}
          />
          
          <FormInput
            label="Sinopsis în engleză"
            name="synopsis_en"
            type="textarea"
            value={formData.synopsis_en}
            onChange={handleChange}
            error={errors.synopsis_en}
            placeholder="Synopsis in English..."
            textareaRows={6}
            autoResize={true}
            compact={true}
          />
          
          <FormInput
            label="Note de program"
            name="program_notes"
            type="textarea"
            value={formData.program_notes}
            onChange={handleChange}
            error={errors.program_notes}
            placeholder="Note pentru caietul program..."
            textareaRows={4}
            autoResize={true}
            compact={true}
          />
          
          <FormInput
            label="Note interne"
            name="internal_notes"
            type="textarea"
            value={formData.internal_notes}
            onChange={handleChange}
            error={errors.internal_notes}
            placeholder="Note interne, nu vor fi publicate..."
            textareaRows={3}
            autoResize={true}
            compact={true}
          />
          
          <FormInput
            label="Premii și distincții"
            name="awards"
            type="textarea"
            value={formData.awards}
            onChange={handleChange}
            error={errors.awards}
            placeholder="Premii primite de această producție..."
            textareaRows={3}
            autoResize={true}
            compact={true}
          />
        </div>
      </div>
    </div>  );
};

export default ProductionDescriptionTab;
