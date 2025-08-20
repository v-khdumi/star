import React, { useEffect, useState } from 'react';
import FormInput from '../form/FormInput';

const ProductionDescriptionTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {
  // Add local state to force re-render when AI data is received
  const [renderKey, setRenderKey] = useState(0);
  // Debug effect to track formData changes and force re-render when AI data is present
  useEffect(() => {
    console.log('📝 ProductionDescriptionTab - Form data received:', {
      synopsis: formData.synopsis ? `YES (${formData.synopsis.length} chars)` : 'NO',
      synopsis_value: formData.synopsis ? formData.synopsis.substring(0, 100) + '...' : 'EMPTY',
      synopsis_en: formData.synopsis_en ? `YES (${formData.synopsis_en.length} chars)` : 'NO',
      program_notes: formData.program_notes ? `YES (${formData.program_notes.length} chars)` : 'NO',
      internal_notes: formData.internal_notes ? `YES (${formData.internal_notes.length} chars)` : 'NO',
      awards: formData.awards ? `YES (${formData.awards.length} chars)` : 'NO',
      bibliography: formData.bibliography ? `YES (${formData.bibliography.length} chars)` : 'NO',
      timestamp: new Date().toLocaleTimeString(),
      allKeys: Object.keys(formData).filter(k => formData[k])
    });
    
    // Force re-render if we have AI data
    if (formData.synopsis || formData.program_notes || formData.awards) {
      console.log('📝 ProductionDescriptionTab - Detected AI data, forcing re-render');
      setRenderKey(prev => prev + 1);
    }
  }, [formData]);

  return (
    <div key={renderKey} className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
          <div className="space-y-6">          <FormInput
            key={`synopsis-${renderKey}`}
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
            key={`synopsis_en-${renderKey}`}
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
            key={`program_notes-${renderKey}`}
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
            key={`internal_notes-${renderKey}`}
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
          />
            <FormInput
            key={`awards-${renderKey}`}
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
            key={`bibliography-${renderKey}`}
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
