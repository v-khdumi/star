import React from 'react';
import FormInput from '../form/FormInput';

const DescriptionTab = ({ 
  formData, 
  handleChange, 
  errors,
  textSizeOverride,
  labelSizeOverride
}) => {  return (
    <div className="h-full">
      <div className="space-y-8 bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div className="w-full">          
          <FormInput
            label="Descriere scurtă"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={handleChange}
            error={errors.description}
            placeholder="O scurtă descriere a persoanei (1-2 propoziții)"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="w-full">          <FormInput
            label="Biografie detaliată"
            name="biography"
            type="textarea"
            value={formData.biography}
            onChange={handleChange}
            error={errors.biography}
            placeholder="Biografie detaliată a persoanei..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={4}
            maxRows={15}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="w-full">          <FormInput
            label="Educație"
            name="education"
            type="textarea"
            value={formData.education}
            onChange={handleChange}
            error={errors.education}
            placeholder="ex: Absolvent al Conservatorului din București, Facultatea de Arte Dramatice..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>        <div className="w-full">          <FormInput
            label="Premii și distincții"
            name="awards"
            type="textarea"
            value={formData.awards}
            onChange={handleChange}
            error={errors.awards}
            placeholder="Premii și distincții importante..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="w-full">          <FormInput
            label="Realizări"
            name="achievements"
            type="textarea"
            value={formData.achievements}
            onChange={handleChange}
            error={errors.achievements}
            placeholder="Alte realizări importante ale persoanei..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="w-full">          <FormInput
            label="Realizări importante"
            name="career_highlights"
            type="textarea"
            value={formData.career_highlights}
            onChange={handleChange}
            error={errors.career_highlights}
            placeholder="Roluri importante, spectacole memorabile, colaborări semnificative..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="w-full">          <FormInput
            label="Bibliografie"
            name="bibliography"
            type="textarea"
            value={formData.bibliography}
            onChange={handleChange}
            error={errors.bibliography}
            placeholder="Bibliografie și surse de referință despre această persoană..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={3}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>
      </div>
    </div>
  );
};

export default DescriptionTab;
