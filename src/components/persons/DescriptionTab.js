import React from 'react';
import FormInput from '../form/FormInput';

const DescriptionTab = ({ 
  formData, 
  handleChange, 
  errors,
  textSizeOverride,
  labelSizeOverride
}) => {
  return (
    <div className="h-full">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        
        {/* Keep only essential description fields */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className={`font-semibold text-gray-700 mb-4 flex items-center ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-book-open mr-2 text-blue-600"></i>
            Biografie
          </h3>
          
          <FormInput
            label="Biografie"
            name="biography"
            type="textarea"
            value={formData.biography}
            onChange={handleChange}
            error={errors.biography}
            placeholder="Biografie detaliată a persoanei..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={8}
            maxRows={20}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className={`font-semibold text-gray-700 mb-4 flex items-center ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-graduation-cap mr-2 text-blue-600"></i>
            Educație
          </h3>
          
          <FormInput
            label="Educație și formare"
            name="education"
            type="textarea"
            value={formData.education}
            onChange={handleChange}
            error={errors.education}
            placeholder="ex: Absolvent al Conservatorului din București, Facultatea de Arte Dramatice..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={4}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className={`font-semibold text-gray-700 mb-4 flex items-center ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-award mr-2 text-blue-600"></i>
            Premii și distincții
          </h3>
          
          <FormInput
            label="Premii"
            name="awards"
            type="textarea"
            value={formData.awards}
            onChange={handleChange}
            error={errors.awards}
            placeholder="Premii și distincții importante..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            textareaRows={4}
            maxRows={12}
            autoResize={true}
            compact={true}
          />
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className={`font-semibold text-gray-700 mb-4 flex items-center ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-list mr-2 text-blue-600"></i>
            Bibliografie
          </h3>
          
          <FormInput
            label="Bibliografie și surse"
            name="bibliography"
            type="textarea"
            value={formData.bibliography}
            onChange={handleChange}
            error={errors.bibliography}
            placeholder="Bibliografie și surse de referință despre această persoană..."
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

export default DescriptionTab;
