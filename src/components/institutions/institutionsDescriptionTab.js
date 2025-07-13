import React from 'react';

const DescriptionTab = ({ 
  formData, 
  handleChange, 
  errors,
  aiSuggestions,
  handleAiSuggestionApply
}) => {
  return (
    <div className="max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        {/* Descriere instituție - main description field */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            <i className="fas fa-file-alt text-indigo-500 mr-1 text-xs"></i>
            Descrierea instituției
          </label>
          <textarea
            name="description"
            value={formData.description || ''}
            onChange={handleChange}
            rows={8}
            className="w-full py-2 px-3 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs resize-y min-h-[150px]"
            placeholder="Descrieți istoricul, misiunea și activitățile instituției..."
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description}</p>
          )}
        </div>

        {/* Descriere în engleză */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            <i className="fas fa-language text-indigo-500 mr-1 text-xs"></i>
            Descriere în engleză (opțional)
          </label>
          <textarea
            name="description_en"
            value={formData.description_en || ''}
            onChange={handleChange}
            rows={6}
            className="w-full py-2 px-3 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs resize-y min-h-[120px]"
            placeholder="Description in English..."
          />
          {errors.description_en && (
            <p className="mt-1 text-xs text-red-600">{errors.description_en}</p>
          )}
        </div>

        {/* Additional fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Misiune */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              <i className="fas fa-bullseye text-indigo-500 mr-1 text-xs"></i>
              Misiune
            </label>
            <textarea
              name="mission"
              value={formData.mission || ''}
              onChange={handleChange}
              rows={4}
              className="w-full py-2 px-3 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs resize-y"
              placeholder="Misiunea instituției..."
            />
          </div>

          {/* Viziune */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              <i className="fas fa-eye text-indigo-500 mr-1 text-xs"></i>
              Viziune
            </label>
            <textarea
              name="vision"
              value={formData.vision || ''}
              onChange={handleChange}
              rows={4}
              className="w-full py-2 px-3 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs resize-y"
              placeholder="Viziunea instituției..."
            />
          </div>
        </div>

        {/* Istoric */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            <i className="fas fa-history text-indigo-500 mr-1 text-xs"></i>
            Istoric
          </label>
          <textarea
            name="history"
            value={formData.history || ''}
            onChange={handleChange}
            rows={5}
            className="w-full py-2 px-3 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs resize-y"
            placeholder="Istoricul instituției..."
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
          </div>
        )}
      </div>
    </div>
  );
};

export default DescriptionTab;
