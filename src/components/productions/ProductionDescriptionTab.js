import React from 'react';
import FormInput from '../form/FormInput';

const ProductionDescriptionTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {  // No forced re-renders needed - React will handle updates naturally
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">      <div className="space-y-8 bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <div className="space-y-8"><FormInput
            label="Sinopsis"
            name="synopsis"
            type="textarea"
            value={formData.synopsis || ''}
            onChange={handleChange}
            error={errors.synopsis}
            placeholder="Descrierea pe scurt a spectacolului..."
            textareaRows={4}
            maxRows={15}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />            <FormInput
            label="Sinopsis în engleză"
            name="synopsis_en"
            type="textarea"
            value={formData.synopsis_en || ''}
            onChange={handleChange}
            error={errors.synopsis_en}
            placeholder="Synopsis in English..."
            textareaRows={4}
            maxRows={15}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
            <FormInput
            label="Note de program"
            name="program_notes"
            type="textarea"
            value={formData.program_notes || ''}
            onChange={handleChange}
            error={errors.program_notes}
            placeholder="Note pentru caietul program..."
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
            <FormInput
            label="Note interne"
            name="internal_notes"
            type="textarea"
            value={formData.internal_notes || ''}
            onChange={handleChange}
            error={errors.internal_notes}
            placeholder="Note interne, nu vor fi publicate..."            textareaRows={3}
            maxRows={10}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />            <FormInput
            label="Premii și distincții"
            name="awards"
            type="textarea"
            value={formData.awards || ''}
            onChange={handleChange}
            error={errors.awards}
            placeholder="Premii primite de această producție..."
            textareaRows={3}
            maxRows={10}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
            <FormInput
            label="Bibliografie"
            name="bibliography"
            type="textarea"
            value={formData.bibliography || ''}
            onChange={handleChange}
            error={errors.bibliography}
            placeholder="Surse bibliografice, referințe și materiale de documentare..."
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>
      </div>
    </div>  );
};

export default ProductionDescriptionTab;
