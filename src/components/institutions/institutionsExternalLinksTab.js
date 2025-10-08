import React from 'react';
import FormInput from '../form/FormInput';

const ExternalLinksTab = ({ 
  formData, 
  handleChange, 
  errors,
  textSizeOverride,
  labelSizeOverride
}) => {  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">      <div className="space-y-8 bg-white rounded-xl shadow-sm border border-gray-200 p-8">        {/* Two-column layout for external links */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">          <div className="space-y-6"><FormInput
              label="Website oficial"
              name="website"
              value={formData.website || ''}
              onChange={handleChange}
              error={errors.website}
              placeholder="https://www.teatru.ro"
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />            <FormInput
              label="Facebook"
              name="facebook"
              value={formData.facebook || ''}
              onChange={handleChange}
              error={errors.facebook}
              placeholder="https://www.facebook.com/..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />            <FormInput
              label="Instagram"
              name="instagram"
              value={formData.instagram || ''}
              onChange={handleChange}
              error={errors.instagram}
              placeholder="https://www.instagram.com/..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />          </div>
          
          <div className="space-y-6"><FormInput
              label="X (Twitter)"
              name="twitter"
              value={formData.twitter || ''}
              onChange={handleChange}
              error={errors.twitter}
              placeholder="https://x.com/..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />            <FormInput
              label="YouTube"
              name="youtube"
              value={formData.youtube || ''}
              onChange={handleChange}
              error={errors.youtube}
              placeholder="https://www.youtube.com/..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />            <FormInput
              label="Bibliotecă Digitală"
              name="digital_library_url"
              value={formData.digital_library_url || ''}
              onChange={handleChange}
              error={errors.digital_library_url}
              placeholder="https://digital.lib.ro/..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />            <FormInput
              label="Wikipedia"
              name="wikipedia_url"
              value={formData.wikipedia_url || ''}
              onChange={handleChange}
              error={errors.wikipedia_url}
              placeholder="https://ro.wikipedia.org/..."
              type="url"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
        </div>

      </div>
    </div>
  );
};

export default ExternalLinksTab;
