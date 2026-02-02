import React from 'react';
import RichTextEditor from '../common/RichTextEditor';

const ProductionDescriptionTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {
  // Handler to convert RichTextEditor onChange to match FormInput format
  const handleRichTextChange = (fieldName) => (htmlContent) => {
    const syntheticEvent = {
      target: {
        name: fieldName,
        value: htmlContent
      }
    };
    handleChange(syntheticEvent);
  };
  return (
    <div className="h-full">
      <div className="space-y-8 bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div className="space-y-8">

          {/* Sinopsis - Rich Text Editor */}
          <div>
            <RichTextEditor
              label="Sinopsis"
              value={formData.synopsis || ''}
              onChange={handleRichTextChange('synopsis')}
              placeholder="Descrierea pe scurt a spectacolului..."
              isEditing={true}
            />
            {errors.synopsis && (
              <p className="text-red-500 text-xs mt-1">{errors.synopsis}</p>
            )}
          </div>

          {/* Descriere - Rich Text Editor */}
          <div>
            <RichTextEditor
              label="Descriere"
              value={formData.description || ''}
              onChange={handleRichTextChange('description')}
              placeholder="Descriere detaliată a spectacolului..."
              isEditing={true}
            />
            {errors.description && (
              <p className="text-red-500 text-xs mt-1">{errors.description}</p>
            )}
          </div>

          {/* Premii și distincții - Rich Text Editor */}
          <div>
            <RichTextEditor
              label="Premii și distincții"
              value={formData.awards || ''}
              onChange={handleRichTextChange('awards')}
              placeholder="Premii primite de această producție..."
              isEditing={true}
            />
            {errors.awards && (
              <p className="text-red-500 text-xs mt-1">{errors.awards}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionDescriptionTab;
