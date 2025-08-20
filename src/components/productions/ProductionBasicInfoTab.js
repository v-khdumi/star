// Productions Basic Info Tab Component
import React, { useEffect, useState } from 'react';
import FormInput from '../form/FormInput';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';
import WorksDropdown from '../common/WorksDropdown';
import externalImageService from '../../services/externalImageService';

const BasicInfoTab = ({
  formData,
  setFormData,
  handleChange,
  errors = {},
  productionTypeOptions = [],
  availableInstitutions = [],
  loadingInstitutions = false,
  userRole = '',
  isLoading = false,
  previewImage = '/images/profile-placeholder.jpg',
  imageSourceType = 'url',
  setImageSourceType = () => {},
  selectedGalleryImage = null,
  handleSwitchToUrl = () => {},
  textSizeOverride,
  labelSizeOverride
}) => {
  // Add local state to force re-render when AI data is received
  const [renderKey, setRenderKey] = useState(0);

  // Debug effect to track formData changes
  useEffect(() => {
    console.log('🎭 ProductionBasicInfoTab - Form data received:', {
      title: formData.title,
      director: formData.director,
      production_type: formData.production_type,
      synopsis: formData.synopsis,
      hasData: !!formData.title,
      timestamp: new Date().toLocaleTimeString(),
      fullFormData: formData
    });
    
    // Force a re-render by triggering a small state change if needed
    if (formData.title && formData.title !== '') {
      console.log('🎭 ProductionBasicInfoTab - Detected AI data, ensuring component re-render');
      setRenderKey(prev => prev + 1);
    }
  }, [formData]);

  // Handle form field changes
  const onChange = (e) => {
    console.log('🎭 ProductionBasicInfoTab - Field change:', e.target.name, '=', e.target.value);
    if (handleChange) {
      handleChange(e);
    } else {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };
  
  return (
    <div key={renderKey} className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        <h3 className="text-base font-medium text-gray-700 flex items-center gap-2">
        </h3>
        
        {/* Two-column layout for basic info fields */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">            {/* Title section - Main titles */}            <FormInput
              key={`title-${renderKey}`}
              label="Titlu principal"
              name="title"
              value={formData.title || ''}
              onChange={onChange}
              required={true}
              error={errors.title}
              placeholder="ex: Hamlet..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
              <FormInput
              key={`title_en-${renderKey}`}
              label="Titlu în engleză"
              name="title_en"
              value={formData.title_en || ''}
              onChange={onChange}
              error={errors.title_en}
              placeholder="ex: Hamlet..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
              <FormInput
              key={`original_title-${renderKey}`}
              label="Titlu original"
              name="original_title"
              value={formData.original_title || ''}
              onChange={onChange}
              error={errors.original_title}
              placeholder="ex: The Tragedy of Hamlet..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
          
          <div className="space-y-4">
            {/* Genre and Production Type */}            <VocabularyRequestDropdown
              label="Gen"
              name="genre"
              value={formData.genre}
              onChange={handleChange}
              options={[
                { value: 'drama', label: 'Dramă' },
                { value: 'comedie', label: 'Comedie' },
                { value: 'tragedie', label: 'Tragedie' },
                { value: 'musical', label: 'Musical' },
                { value: 'opera', label: 'Operă' },
                { value: 'balet', label: 'Balet' },
                { value: 'opereta', label: 'Operetă' },
                { value: 'dans', label: 'Dans' },
                { value: 'concert', label: 'Concert' },
                { value: 'recital', label: 'Recital' },
                { value: 'spectacol_coregrafic', label: 'Spectacol coregrafic' },
                { value: 'teatru_pentru_copii', label: 'Teatru pentru copii' },
                { value: 'altele', label: 'Altele' }
              ]}
              error={errors.genre}
              entityType="production"
              requestType="genre"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
              <VocabularyRequestDropdown
              label="Tip producție"
              name="production_type"
              value={formData.production_type}
              onChange={onChange}
              options={productionTypeOptions}
              error={errors.production_type}
              entityType="production"
              requestType="production_type"
              required
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            <VocabularyRequestDropdown
            label="Limbă"
            name="language"
            value={formData.language || ''}
            onChange={onChange}
            options={[
              { value: 'romana', label: 'Română' },
              { value: 'engleza', label: 'Engleză' },
              { value: 'franceza', label: 'Franceză' },
              { value: 'germana', label: 'Germană' },
              { value: 'italiana', label: 'Italiană' },
              { value: 'spaniola', label: 'Spaniolă' },
              { value: 'rusa', label: 'Rusă' },
              { value: 'maghiara', label: 'Maghiară' },
              { value: 'bulgara', label: 'Bulgară' },
              { value: 'sarba', label: 'Sârbă' },
              { value: 'ucraineana', label: 'Ucraineană' },
              { value: 'altele', label: 'Altele' }
            ]}
            error={errors.language}
            entityType="production"
            requestType="language"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          </div>
        </div>
        
        {/* Institution - single column */}
        <div className="grid grid-cols-1 md:grid-cols-1 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Instituție *
            </label>
            <select
              name="institution_id"
              value={formData.institution_id || ''}
              onChange={onChange}
              required={true}
              disabled={isLoading || loadingInstitutions || (userRole === 'editor' && availableInstitutions.length === 1)}
              className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs disabled:bg-gray-50 disabled:text-gray-500"
            >
              <option value="">{loadingInstitutions ? 'Se încarcă...' : 'Selectează instituția...'}</option>
              {availableInstitutions.map(inst => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>            {errors.institution_id && (
              <p className="mt-1 text-xs text-red-600">{errors.institution_id}</p>
            )}
          </div>
        </div>

        {/* Works Selection */}
        <div className="grid grid-cols-1 gap-3">
          <WorksDropdown
            label="Lucrări asociate"
            name="works"
            value={formData.works || []}
            onChange={onChange}
            placeholder="Caută și selectează lucrări..."
            error={errors.works}
            compact={true}
            maxSelections={10}
          />
        </div>

        {/* Genre, Language, Duration, Age restriction - 4 columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">          
          <FormInput
            label="Durată (min)"
            name="duration"
            type="number"
            value={formData.duration || ''}
            onChange={onChange}
            error={errors.duration}
            min="0"
            max="600"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />          <FormInput
            label="Restricție vârstă"
            name="age_restriction"
            type="select"
            value={formData.age_restriction || ''}
            onChange={onChange}
            options={[
              { value: 'AG', label: 'AG (Toate vârstele)' },
              { value: '12+', label: '12+' },
              { value: '14+', label: '14+' },
              { value: '16+', label: '16+' },
              { value: '18+', label: '18+' }
            ]}
            error={errors.age_restriction}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>
        
        {/* Dates - 2 columns equal width */}        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <FormInput
            label="Data premierei"
            name="premiere_date"
            type="date"
            value={formData.premiere_date || ''}
            onChange={onChange}
            error={errors.premiere_date}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          /><FormInput
            label="Data închiderii"
            name="closing_date"
            type="date"
            value={formData.closing_date || ''}
            onChange={onChange}
            error={errors.closing_date}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          <FormInput
            label="Oraș"
            name="city"
            value={formData.city || ''}
            onChange={onChange}
            error={errors.city}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
                  <FormInput
            label="Țară"
            name="country"
            value={formData.country || ''}
            onChange={onChange}
            error={errors.country}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* Venue information - 3 columns with consistent gap */}        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <FormInput
            label="Teatru/Locație"
            name="venue"
            value={formData.venue || ''}
            onChange={onChange}
            error={errors.venue}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          <FormInput
            label="Teatru premieră"
            name="premiere_venue"
            value={formData.premiere_venue || ''}
            onChange={onChange}
            error={errors.premiere_venue}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          <FormInput
            label="Sala premieră"
            name="premiere_hall"
            value={formData.premiere_hall || ''}
            onChange={onChange}
            error={errors.premiere_hall}
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* Active status */}
        <div className="flex items-center">
          <input
            id="isActive"
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={e => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
            disabled={isLoading}
            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className="ml-1.5 block text-xs text-gray-700">
            Producție activă în baza de date
          </label>
        </div>
      </div>
    </div>
  );
};

export default BasicInfoTab;
