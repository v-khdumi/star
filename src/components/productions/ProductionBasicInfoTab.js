// Productions Basic Info Tab Component
import React from 'react';
import FormInput from '../form/FormInput';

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
  handleSwitchToUrl = () => {}
}) => {
  // Handle form field changes
  const onChange = (e) => {
    if (handleChange) {
      handleChange(e);
    } else {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        {/* Title section - 3 columns with consistent gap */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <FormInput
            label="Titlu principal *"
            name="title"
            value={formData.title || ''}
            onChange={onChange}
            required={true}
            error={errors.title}
            compact={true}
          />
          <FormInput
            label="Titlu în engleză"
            name="title_en"
            value={formData.title_en || ''}
            onChange={onChange}
            error={errors.title_en}
            compact={true}
          />
          <FormInput
            label="Titlu original"
            name="original_title"
            value={formData.original_title || ''}
            onChange={onChange}
            error={errors.original_title}
            compact={true}
          />
          <FormInput
            label="Gen"
            name="genre"
            value={formData.genre || ''}
            onChange={onChange}
            error={errors.genre}
            compact={true}
          />
        </div>

        {/* Type and Institution - 2 columns equal width */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Tip producție *
            </label>
            <select
              name="production_type"
              value={formData.production_type || ''}
              onChange={onChange}
              required={true}
              className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
            >
              <option value="">Selectează tipul...</option>
              {productionTypeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.production_type && (
              <p className="mt-1 text-xs text-red-600">{errors.production_type}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Instituție *
            </label>
            <select
              name="institution_id"
              value={formData.institution_id || ''}
              onChange={onChange}
              required={true}
              disabled={isLoading || loadingInstitutions || (userRole === 'moderator' && availableInstitutions.length === 1)}
              className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs disabled:bg-gray-50 disabled:text-gray-500"
            >
              <option value="">{loadingInstitutions ? 'Se încarcă...' : 'Selectează instituția...'}</option>
              {availableInstitutions.map(inst => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>
            {errors.institution_id && (
              <p className="mt-1 text-xs text-red-600">{errors.institution_id}</p>
            )}
          </div>
        </div>

        {/* Genre, Language, Duration, Age restriction - 4 columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">

          <FormInput
            label="Limbă"
            name="language"
            value={formData.language || ''}
            onChange={onChange}
            error={errors.language}
            compact={true}
          />
          <FormInput
            label="Durată (min)"
            name="duration"
            type="number"
            value={formData.duration || ''}
            onChange={onChange}
            error={errors.duration}
            min="0"
            max="600"
            compact={true}
          />
          <FormInput
            label="Restricție vârstă"
            name="age_restriction"
            type="select"
            value={formData.age_restriction || ''}
            onChange={onChange}
            options={[
              { value: '', label: 'Selectează...' },
              { value: 'AG', label: 'AG (Toate vârstele)' },
              { value: '12+', label: '12+' },
              { value: '14+', label: '14+' },
              { value: '16+', label: '16+' },
              { value: '18+', label: '18+' }
            ]}
            error={errors.age_restriction}
            compact={true}
          />
        </div>
        
        {/* Dates - 2 columns equal width */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <FormInput
            label="Data premierei"
            name="premiere_date"
            type="date"
            value={formData.premiere_date || ''}
            onChange={onChange}
            error={errors.premiere_date}
            compact={true}
          />
          <FormInput
            label="Data închiderii"
            name="closing_date"
            type="date"
            value={formData.closing_date || ''}
            onChange={onChange}
            error={errors.closing_date}
            compact={true}
          />
          <FormInput
            label="Oraș"
            name="city"
            value={formData.city || ''}
            onChange={onChange}
            error={errors.city}
            compact={true}
          />
                  <FormInput
            label="Țară"
            name="country"
            value={formData.country || ''}
            onChange={onChange}
            error={errors.country}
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
            compact={true}
          />
          <FormInput
            label="Teatru premieră"
            name="premiere_venue"
            value={formData.premiere_venue || ''}
            onChange={onChange}
            error={errors.premiere_venue}
            compact={true}
          />
          <FormInput
            label="Sala premieră"
            name="premiere_hall"
            value={formData.premiere_hall || ''}
            onChange={onChange}
            error={errors.premiere_hall}
            compact={true}
          />
        </div>

        {/* Image section with gallery support */}
        <div className="bg-white p-3 rounded-lg border border-gray-200">
          <h4 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
            <i className="fas fa-image text-gray-500"></i>
            Imagine profil
          </h4>
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              onClick={() => {
                setImageSourceType('url');
                handleSwitchToUrl();
              }}
              disabled={isLoading}
              className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                imageSourceType === 'url'
                  ? 'bg-blue-100 border-blue-300 text-blue-700'
                  : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <i className="fas fa-link text-xs mr-1"></i>
              URL
            </button>
            <button
              type="button"
              onClick={() => setImageSourceType('gallery')}
              disabled={isLoading}
              className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                imageSourceType === 'gallery'
                  ? 'bg-blue-100 border-blue-300 text-blue-700'
                  : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <i className="fas fa-images text-xs mr-1"></i>
              Galerie
            </button>
          </div>
          <div className="flex gap-3 items-start">
            <div className="relative w-20 h-20 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
              <img
                src={previewImage}
                alt="Poster spectacol"
                className={`w-full h-full object-cover transition-opacity duration-200 ${
                  previewImage === '/images/profile-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
                }`}
              />
              {selectedGalleryImage && (
                <div className="absolute top-1 right-1 bg-blue-500 text-white rounded-full w-4 h-4 flex items-center justify-center">
                  <i className="fas fa-images text-xs"></i>
                </div>
              )}
            </div>
            <div className="flex-1">
              {imageSourceType === 'url' && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    URL imagine de profil
                  </label>
                  <input
                    type="url"
                    name="poster_url"
                    value={formData.poster_url || ''}
                    onChange={onChange}
                    placeholder="https://..."
                    disabled={isLoading}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
              )}
              {imageSourceType === 'gallery' && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Selectează din galerie
                  </label>
                  {selectedGalleryImage ? (
                    <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-md">
                      <i className="fas fa-check-circle text-green-600 text-xs"></i>
                      <span className="text-xs text-green-700 flex-1">
                        Imagine selectată din galerie
                      </span>
                      <button
                        type="button"
                        onClick={handleSwitchToUrl}
                        className="text-xs text-green-600 hover:text-green-800"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500 p-2 border border-dashed border-gray-300 rounded-md text-center">
                      Mergi la tab-ul "Galerie" pentru a selecta o imagine
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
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
