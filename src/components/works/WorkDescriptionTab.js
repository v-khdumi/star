import React from 'react';
import FormInput from '../form/FormInput';

/**
 * WorkDescriptionTab - Simplified as per requirements
 * Only keeps: Sinopsis and Scurtă descriere
 * Removed: Context istoric, Analiză literară, Impact și recepție, etc.
 */
const WorkDescriptionTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        {/* Sinopsis - primary field */}
        <div className="w-full">
          <FormInput
            label="Sinopsis"
            name="synopsis"
            type="textarea"
            value={formData.synopsis || ''}
            onChange={handleChange}
            error={errors.synopsis}
            placeholder="Rezumatul detaliat al operei, intriga principală, desfășurarea acțiunii..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={8}
            maxRows={25}
            autoResize={true}
            compact={true}
          />
        </div>
        
        {/* Scurtă descriere */}
        <div className="w-full">
          <FormInput
            label="Scurtă descriere"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={handleChange}
            error={errors.description}
            placeholder="O descriere succintă a operei pentru afișare în liste..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={4}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>
      </div>
    </div>
  );
};

export default WorkDescriptionTab;