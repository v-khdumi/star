import React from 'react';
import FormInput from '../form/FormInput';

const ProductionExternalLinksTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {  return (
    <div className="h-full">
      <div className="space-y-6 bg-gray-50 rounded-lg p-4">
        
        {/* Secțiune prioritară: Trailer și Caiet de spectacol */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center">
            <i className="fas fa-star text-blue-600 mr-2"></i>
            Resurse principale
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormInput
              label="Trailer (YouTube)"
              name="trailer_url"
              value={formData.trailer_url}
              onChange={handleChange}
              error={errors.trailer_url}
              placeholder="https://www.youtube.com/watch?v=..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />

            <FormInput
              label="Caiet de spectacol (Bibliotecă Digitală)"
              name="digital_library_url"
              value={formData.digital_library_url}
              onChange={handleChange}
              error={errors.digital_library_url}
              placeholder="https://biblioteca-digitala.ro/..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
        </div>

        {/* YouTube și alte resurse video */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">YouTube și resurse video</h3>
          <FormInput
            label="Canal YouTube"
            name="youtube"
            value={formData.youtube || formData.youtube_url}
            onChange={handleChange}
            error={errors.youtube}
            placeholder="https://www.youtube.com/..."
            type="url"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* Alte linkuri */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Alte linkuri externe</h3>
          <div className="space-y-3">
            <FormInput
              label="Website oficial"
              name="website"
              value={formData.website}
              onChange={handleChange}
              error={errors.website}
              placeholder="https://www.teatru.ro/spectacol"
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />

            <FormInput
              label="Alte resurse (separați prin virgulă)"
              name="other_urls"
              value={formData.other_urls}
              onChange={handleChange}
              error={errors.other_urls}
              placeholder="https://link1.com, https://link2.com, ..."
              type="textarea"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              rows={2}
            />
          </div>
        </div>

        {/* Informație pentru utilizator */}
        <div className="text-xs text-gray-500 bg-gray-100 p-3 rounded border border-gray-200">
          <i className="fas fa-info-circle mr-2"></i>
          <strong>Notă:</strong> Trailer-ul și Caietul de spectacol vor fi afișate prominent în vizualizarea producției.
        </div>

      </div>
    </div>
  );
};

export default ProductionExternalLinksTab;
