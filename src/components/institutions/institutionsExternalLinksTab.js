import React from 'react';
import FormInput from '../form/FormInput';

const ExternalLinksTab = ({ 
  formData, 
  handleChange, 
  errors 
}) => {
  return (
    <div className="space-y-4 bg-gray-50 rounded-lg p-4">
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
          <i className="fas fa-link text-indigo-500 mr-2 text-xs"></i>
          Linkuri externe
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-2">
          <FormInput
            label="Website oficial"
            name="website"
            value={formData.website || ''}
            onChange={handleChange}
            error={errors.website}
            placeholder="https://www.teatru.ro"
            type="url"
            compact={true}
          />

          <FormInput
            label="Facebook"
            name="facebook"
            value={formData.facebook || ''}
            onChange={handleChange}
            error={errors.facebook}
            placeholder="https://www.facebook.com/..."
            type="url"
            compact={true}
          />

          <FormInput
            label="Instagram"
            name="instagram"
            value={formData.instagram || ''}
            onChange={handleChange}
            error={errors.instagram}
            placeholder="https://www.instagram.com/..."
            type="url"
            compact={true}
          />

          <FormInput
            label="Twitter"
            name="twitter"
            value={formData.twitter || ''}
            onChange={handleChange}
            error={errors.twitter}
            placeholder="https://www.twitter.com/..."
            type="url"
            compact={true}
          />

          <FormInput
            label="YouTube"
            name="youtube"
            value={formData.youtube || ''}
            onChange={handleChange}
            error={errors.youtube}
            placeholder="https://www.youtube.com/..."
            type="url"
            compact={true}
          />
        </div>

        <div className="mt-3 p-3 bg-blue-50 rounded-lg">
          <h4 className="text-xs font-medium text-blue-800 mb-2">
            <i className="fas fa-info-circle text-blue-600 mr-1 text-xs"></i>
            Cum să completezi linkurile
          </h4>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• Pentru social media: folosește URL-urile complete</li>
            <li>• Verifică că linkurile sunt funcționale înainte de salvare</li>
            <li>• Poți lăsa câmpurile goale dacă nu sunt aplicabile</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ExternalLinksTab;
