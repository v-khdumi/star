import React from 'react';
import FormInput from '../form/FormInput';

const ProductionTeamTab = ({ formData = {}, handleChange = () => {}, errors = {} }) => {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
          <i className="fas fa-users text-gray-500"></i>
          Echipa de producție
        </h3>
        
        {/* Main team roles - 2 columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-2">
          <FormInput
            label="Regizor"
            name="director"
            value={formData.director}
            onChange={handleChange}
            error={errors.director}
            placeholder="Numele regizorului"
            compact={true}
          />
          
          <FormInput
            label="Dramaturg/Scenarist"
            name="writer"
            value={formData.writer}
            onChange={handleChange}
            error={errors.writer}
            placeholder="Numele autorului/scenaristului"
            compact={true}
          />
        </div>

        {/* Full width text areas for complex information */}
        <div className="space-y-3">
          <FormInput
            label="Distribuție"
            name="cast"
            type="textarea"
            value={formData.cast}
            onChange={handleChange}
            error={errors.cast}
            placeholder="Lista actorilor și rolurile lor (unul pe linie)..."
            textareaRows={6}
            autoResize={true}
            compact={true}
          />

          <FormInput
            label="Echipa creativă și tehnică"
            name="crew"
            type="textarea"
            value={formData.crew}
            onChange={handleChange}
            error={errors.crew}
            placeholder="Scenografie, costume, lumini, sunet, etc. (unul pe linie)..."
            textareaRows={6}
            autoResize={true}
            compact={true}
          />

          <FormInput
            label="Membri echipă (detaliat)"
            name="team_members"
            type="textarea"
            value={formData.team_members}
            onChange={handleChange}
            error={errors.team_members}
            placeholder="Toți membrii echipei cu rolurile lor detaliate..."
            textareaRows={4}
            autoResize={true}
            compact={true}
          />
        </div>
      </div>
    </div>
  );
};

export default ProductionTeamTab;
