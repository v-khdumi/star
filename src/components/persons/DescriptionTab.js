import React from 'react';
import FormInput from '../form/FormInput';

const DescriptionTab = ({ formData, handleChange, errors }) => {
  return (
    <div className="max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
          <i className="fas fa-book-open text-gray-500"></i>
          Informații biografice
        </h3>
        <div className="w-full">
          <FormInput
            label="Descriere scurtă"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={handleChange}
            error={errors.description}
            placeholder="O scurtă descriere a persoanei (1-2 propoziții)"
            className="w-full"
            textareaRows={2}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="w-full">
          <FormInput
            label="Biografie detaliată"
            name="biography"
            type="textarea"
            value={formData.biography}
            onChange={handleChange}
            error={errors.biography}
            placeholder="Biografie detaliată a persoanei..."
            className="w-full"
            textareaRows={4}
            autoResize={true}
            compact={true}
          />
        </div>{/* Educational background field */}
        <div className="w-full">
          <FormInput
            label="Educație"
            name="education"
            type="textarea"
            value={formData.education}
            onChange={handleChange}
            error={errors.education}
            placeholder="ex: Absolvent al Conservatorului din București, Facultatea de Arte Dramatice..."
            className="w-full"
            textareaRows={3}
            autoResize={true}
            compact={true}
          />
        </div><div className="w-full">
          <FormInput
            label="Premii și distincții"
            name="awards"
            type="textarea"
            value={formData.awards}
            onChange={handleChange}
            error={errors.awards}
            placeholder="Premii și distincții importante..."
            className="w-full"
            textareaRows={2}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="w-full">
          <FormInput
            label="Realizări importante"
            name="careerHighlights"
            type="textarea"
            value={formData.careerHighlights}
            onChange={handleChange}
            error={errors.careerHighlights}
            placeholder="Roluri importante, spectacole memorabile, colaborări semnificative..."
            className="w-full"
            textareaRows={2}
            autoResize={true}
            compact={true}
          />
        </div>
      </div>
    </div>
  );
};

export default DescriptionTab;
