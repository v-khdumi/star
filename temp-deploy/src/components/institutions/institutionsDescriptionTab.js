import React from 'react';
import FormInput from '../form/FormInput';

const DescriptionTab = ({ 
  formData, 
  handleChange, 
  errors,
  aiSuggestions,
  handleAiSuggestionApply,
  textSizeOverride,
  labelSizeOverride
}) => {  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">{/* Descriere instituție - main description field */}
        <div>          <FormInput
            label="Descrierea instituției"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={handleChange}
            error={errors.description}
            placeholder="Descrieți istoricul, misiunea și activitățile instituției..."
            textareaRows={4}
            maxRows={12}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>        {/* Descriere în engleză */}
        <div>          <FormInput
            label="Descriere în engleză (opțional)"
            name="description_en"
            type="textarea"
            value={formData.description_en}
            onChange={handleChange}
            error={errors.description_en}
            placeholder="Description in English..."
            textareaRows={4}
            maxRows={10}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>        {/* Additional fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Misiune */}
          <div>            <FormInput
              label="Misiune"
              name="mission"
              type="textarea"
              value={formData.mission}
              onChange={handleChange}
              placeholder="Misiunea instituției..."
              textareaRows={3}
              maxRows={8}
              autoResize={true}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>

          {/* Viziune */}
          <div>            <FormInput
              label="Viziune"
              name="vision"
              type="textarea"
              value={formData.vision}
              onChange={handleChange}
              placeholder="Viziunea instituției..."
              textareaRows={3}
              maxRows={8}
              autoResize={true}
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
        </div>        {/* Istoric */}
        <div>          <FormInput
            label="Istoric"
            name="history"
            type="textarea"
            value={formData.history}
            onChange={handleChange}
            placeholder="Istoricul instituției..."
            textareaRows={4}
            maxRows={10}
            autoResize={true}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* AI Suggestions - show only if available */}
        {aiSuggestions && aiSuggestions.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <h4 className="text-xs font-medium text-blue-800 mb-2 flex items-center">
              <i className="fas fa-lightbulb text-blue-600 mr-1 text-xs"></i>
              Sugestii AI pentru descriere
            </h4>
            <div className="space-y-2">
              {aiSuggestions.map((suggestion, index) => (
                <div key={index} className="flex items-start justify-between bg-white p-2 rounded border">
                  <p className="text-xs text-gray-700 flex-1">{suggestion}</p>
                  <button
                    type="button"
                    onClick={() => handleAiSuggestionApply(suggestion)}
                    className="ml-2 px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded hover:bg-blue-200 transition-colors"
                  >
                    Aplică
                  </button>
                </div>
              ))}
            </div>
          </div>        )}
      </div>
    </div>
  );
};

export default DescriptionTab;
