import React from 'react';
import { useAuth } from '../../context/AuthContext';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';
import FormInput from '../form/FormInput';

const BasicInfoTab = ({ 
  formData = {}, 
  handleChange = () => {},
  errors = {},
  typeOptions = [],
  previewImage,
  imageSourceType,
  setImageSourceType,
  handleSwitchToUrl,
  selectedGalleryImage
}) => {
  const { isAdmin, isEditor } = useAuth();
  
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        {/* Two-column layout for basic info fields */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <FormInput
              label="Nume instituție *"
              name="name"
              value={formData.name || ''}
              onChange={handleChange}
              required={true}
              error={errors.name}
              placeholder="ex: Teatrul Național..."
              className="text-base leading-relaxed"
              compact={false}
            />
            
            <FormInput
              label="Nume în engleză"
              name="name_en"
              value={formData.name_en || ''}
              onChange={handleChange}
              error={errors.name_en}
              placeholder="ex: National Theatre"
              className="text-base leading-relaxed"
              compact={false}
            />
            
            <FormInput
              label="Nume scurt"
              name="short_name"
              value={formData.short_name || ''}
              onChange={handleChange}
              error={errors.short_name}
              placeholder="ex: TNB"
              className="text-base leading-relaxed"
              compact={false}
            />
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="form-label">
                Tip instituție *
              </label>
              <VocabularyRequestDropdown
                name="type"
                value={formData.type}
                onChange={handleChange}
                options={typeOptions}
                error={errors.type}
                entityType="institution"
                requestType="institution_type"
                required
                compact={false}
                className="text-base"
              />
            </div>

            <div>
              <label className="form-label">
                Tip organizare
              </label>
              <div className="flex items-center space-x-6 mt-3">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="is_public"
                    value="true"
                    checked={formData.is_public === true || formData.is_public === 'true'}
                    onChange={(e) => handleChange({ target: { name: 'is_public', value: true } })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-base text-gray-700">De stat</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="is_public"
                    value="false"
                    checked={formData.is_public === false || formData.is_public === 'false'}
                    onChange={(e) => handleChange({ target: { name: 'is_public', value: false } })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-base text-gray-700">Privată</span>
                </label>
              </div>
              {errors.is_public && (
                <p className="mt-2 text-sm text-red-600">{errors.is_public}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                label="An înființare"
                name="founded_year"
                type="number"
                value={formData.founded_year || ''}
                onChange={handleChange}
                error={errors.founded_year}
                placeholder="ex: 1852"
                min="1800"
                max="2024"
                className="text-base"
                compact={false}
              />
              
              <FormInput
                label="An închidere"
                name="closed_year"
                type="number"
                value={formData.closed_year || ''}
                onChange={handleChange}
                error={errors.closed_year}
                placeholder="ex: 2010"
                min="1800"
                max="2024"
                className="text-base"
                compact={false}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasicInfoTab;
