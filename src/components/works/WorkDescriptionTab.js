import React from 'react';
import FormInput from '../form/FormInput';

const WorkDescriptionTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-8 bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        {/* Main descriptions - full width */}
      <div className="w-full">        <FormInput
          label="Descriere scurtă"
          name="description"
          type="textarea"
          value={formData.description}
          onChange={handleChange}
          error={errors.description}
          placeholder="O scurtă descriere a operei"
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>
      
      <div className="w-full">        <FormInput
          label="Sinopsis"
          name="synopsis"
          type="textarea"
          value={formData.synopsis}
          onChange={handleChange}
          error={errors.synopsis}
          placeholder="Rezumatul detaliat al operei..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={4}
          maxRows={15}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Context istoric"
          name="historical_context"
          type="textarea"
          value={formData.historical_context}
          onChange={handleChange}
          error={errors.historical_context}
          placeholder="Contextul istoric în care a fost scrisă opera..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Analiză literară"
          name="literary_analysis"
          type="textarea"
          value={formData.literary_analysis}
          onChange={handleChange}
          error={errors.literary_analysis}
          placeholder="Analiză literară, stilistică și tematică..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={4}
          maxRows={15}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Impact și recepție"
          name="reception_impact"
          type="textarea"
          value={formData.reception_impact}
          onChange={handleChange}
          error={errors.reception_impact}
          placeholder="Impactul și recepția operei..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Premii și recunoașteri"
          name="awards"
          type="textarea"
          value={formData.awards}
          onChange={handleChange}
          error={errors.awards}
          placeholder="Premii și recunoașteri primite..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Adaptări și ecranizări"
          name="adaptations"
          type="textarea"
          value={formData.adaptations}
          onChange={handleChange}
          error={errors.adaptations}
          placeholder="Adaptări pentru teatru, film, TV..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Recenzii și critici"
          name="reviews"
          type="textarea"
          value={formData.reviews}
          onChange={handleChange}
          error={errors.reviews}
          placeholder="Recenzii și critici literare..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Citate notabile"
          name="notable_quotes"
          type="textarea"
          value={formData.notable_quotes}
          onChange={handleChange}
          error={errors.notable_quotes}
          placeholder="Citate memorabile din operă..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Bibliografie"
          name="bibliography"
          type="textarea"
          value={formData.bibliography}
          onChange={handleChange}
          error={errors.bibliography}
          placeholder="Bibliografie și surse de referință despre această operă..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}
        />
      </div>

      <div className="w-full">        <FormInput
          label="Note și observații"
          name="notes"
          type="textarea"
          value={formData.notes}
          onChange={handleChange}
          error={errors.notes}
          placeholder="Note suplimentare și observații..."
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          textareaRows={3}
          maxRows={12}
          autoResize={true}
          compact={true}        />
      </div>
      </div>
    </div>
  );
};

export default WorkDescriptionTab;