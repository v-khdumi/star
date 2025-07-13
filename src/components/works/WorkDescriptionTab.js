import React from 'react';
import FormInput from '../form/FormInput';

const WorkDescriptionTab = ({ formData = {}, handleChange = () => {}, errors = {} }) => {
  return (
    <div className="space-y-4 bg-gray-50 rounded-lg p-4">
      <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
        <i className="fas fa-book-open text-gray-500"></i>
        Informații detaliate
      </h3>
        {/* Main descriptions - full width */}
      <div className="w-full">
        <FormInput
          label="Descriere scurtă"
          name="description"
          type="textarea"
          value={formData.description}
          onChange={handleChange}
          error={errors.description}
          placeholder="O scurtă descriere a operei"
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}
        />
      </div>
      
      <div className="w-full">
        <FormInput
          label="Sinopsis"
          name="synopsis"
          type="textarea"
          value={formData.synopsis}
          onChange={handleChange}
          error={errors.synopsis}
          placeholder="Rezumatul detaliat al operei..."
          className="w-full"
          textareaRows={4}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Context istoric"
          name="historical_context"
          type="textarea"
          value={formData.historical_context}
          onChange={handleChange}
          error={errors.historical_context}
          placeholder="Contextul istoric în care a fost scrisă opera..."
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Analiză literară"
          name="literary_analysis"
          type="textarea"
          value={formData.literary_analysis}
          onChange={handleChange}
          error={errors.literary_analysis}
          placeholder="Analiză literară, stilistică și tematică..."
          className="w-full"
          textareaRows={4}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Impact și recepție"
          name="reception_impact"
          type="textarea"
          value={formData.reception_impact}
          onChange={handleChange}
          error={errors.reception_impact}
          placeholder="Impactul și recepția operei..."
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Premii și recunoașteri"
          name="awards"
          type="textarea"
          value={formData.awards}
          onChange={handleChange}
          error={errors.awards}
          placeholder="Premii și recunoașteri primite..."
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Adaptări și ecranizări"
          name="adaptations"
          type="textarea"
          value={formData.adaptations}
          onChange={handleChange}
          error={errors.adaptations}
          placeholder="Adaptări pentru teatru, film, TV..."
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Recenzii și critici"
          name="reviews"
          type="textarea"
          value={formData.reviews}
          onChange={handleChange}
          error={errors.reviews}
          placeholder="Recenzii și critici literare..."
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Citate notabile"
          name="notable_quotes"
          type="textarea"
          value={formData.notable_quotes}
          onChange={handleChange}
          error={errors.notable_quotes}
          placeholder="Citate memorabile din operă..."
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">
        <FormInput
          label="Note și observații"
          name="notes"
          type="textarea"
          value={formData.notes}
          onChange={handleChange}
          error={errors.notes}
          placeholder="Note suplimentare și observații..."
          className="w-full"
          textareaRows={2}
          autoResize={true}
          compact={true}
        />
      </div>
    </div>
  );
};

export default WorkDescriptionTab;