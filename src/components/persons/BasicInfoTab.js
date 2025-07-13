import React from 'react';
import FormInput from '../form/FormInput';
import { useAuth } from '../../context/AuthContext';

const BasicInfoTab = ({ 
  formData, 
  handleChange, 
  errors, 
  professionOptions, 
  countryOptions,
  newCountry,
  setNewCountry,
  handleAddCountry,
  handleRemoveCountry,
  previewImage,
  imageSourceType,
  setImageSourceType,
  handleSwitchToUrl,
  selectedGalleryImage,
  setFormData,
  // Institution fields
  availableInstitutions,
  loadingInstitutions
}) => {
  const { isAdmin, isModerator } = useAuth();
  return (
    <div className="max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        {/* Name section - Fixed layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-2">
          <FormInput
            label="Prenume"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            required={true}
            autoCapitalize={true}
            error={errors.firstName}
            compact={true}
          />
          
          <FormInput
            label="Nume"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            required={true}
            autoCapitalize={true}
            error={errors.lastName}
            compact={true}
          />
          
          <FormInput
            label="Alte nume"
            name="otherNames"
            value={formData.otherNames}
            onChange={handleChange}
            error={errors.otherNames}
            placeholder="Ex: pseudonime..."
            compact={true}
          />
        </div>      {/* Professional and personal information - 4 columns uniform layout */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-2">
          <FormInput
            label="Calificare/Rol"
            name="qualification"
            value={formData.qualification}
            onChange={handleChange}
            error={errors.qualification}
            placeholder="Ex: Actor, Regizor..."
            compact={true}
          />
            <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Profesie *
            </label>
            <select
              name="profession"
              value={formData.profession}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
            >
              <option value="">Selectează...</option>
              {Array.isArray(professionOptions) && professionOptions.map((profession, index) => (
                <option key={index} value={profession}>{profession}</option>
              ))}
            </select>
            {errors.profession && (
              <p className="mt-1 text-xs text-red-600">{errors.profession}</p>
            )}
          </div>
          
          <div>                        <label className="block text-xs font-medium text-gray-700 mb-1">
                              Instituția
                          </label>
            <select
              name="institution_id"
              value={formData.institution_id}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
              disabled={loadingInstitutions}
            >
              <option value="">            {loadingInstitutions ? 'Se încarcă...' : 'Selectează instituția...'}
              </option>
              {Array.isArray(availableInstitutions) && availableInstitutions.map((institution) => (
                <option key={institution.id} value={institution.id}>
                  {institution.name}
                </option>
              ))}
            </select>
            {errors.institution_id && (
              <p className="mt-1 text-xs text-red-600">{errors.institution_id}</p>
            )}
            {!isAdmin() && !isModerator() && (
              <p className="mt-1 text-xs text-gray-500">
                Câmpul este disponibil doar pentru moderatori și administratori
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Sex
            </label>
            <select
              name="sex"
              value={formData.sex}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
            >
              <option value="">Selectează...</option>
              <option value="M">Masculin</option>
              <option value="F">Feminin</option>
              <option value="X">Alt/Nedefinit</option>
            </select>
            {errors.sex && (
              <p className="mt-1 text-xs text-red-600">{errors.sex}</p>
            )}
          </div>
          
          <FormInput
            label="Naționalitate"
            name="nationality"
            value={formData.nationality}
            onChange={handleChange}
            error={errors.nationality}
            placeholder="Ex: Română..."
            compact={true}
          />
        </div>      {/* Birth and death information - 4 columns uniform layout */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-2">
          <FormInput
            label="Data nașterii"
            name="birthDate"
            type="date"
            value={formData.birthDate}
            onChange={handleChange}
            error={errors.birthDate}
            compact={true}
          />
          
          <FormInput
            label="Locul nașterii"
            name="birthPlace"
            value={formData.birthPlace}
            onChange={handleChange}
            error={errors.birthPlace}
            compact={true}
          />
          
          <FormInput
            label="Data decesului"
            name="deathDate"
            type="date"
            value={formData.deathDate}
            onChange={handleChange}
            error={errors.deathDate}
            compact={true}
          />
          
          <FormInput
            label="Locul decesului"
            name="deathPlace"
            value={formData.deathPlace}
            onChange={handleChange}
            error={errors.deathPlace}
            compact={true}
          />
        </div>
        
        {/* Countries of activity */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Țări de activitate
          </label>
          
          <div className="min-h-[30px] flex flex-wrap items-center gap-1 mb-1">
            {formData.countriesOfActivity.length > 0 ? (
              formData.countriesOfActivity.map((country, index) => (
                <span 
                  key={index} 
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs"
                >
                  {country}
                  <button
                    type="button"
                    onClick={() => handleRemoveCountry(country)}
                    className="p-0.5 hover:text-blue-800 focus:outline-none"
                  >
                    <i className="fas fa-times-circle text-xs"></i>
                  </button>
                </span>
              ))
            ) : (
              <p className="text-gray-500 text-xs italic">Nicio țară selectată</p>
            )}
          </div>
          
          <div className="flex">
            <select
              value={newCountry}
              onChange={(e) => setNewCountry(e.target.value)}
              className="flex-1 py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-l-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
            >
              <option value="">Selectează o țară...</option>
              {(Array.isArray(countryOptions) ? countryOptions : [])
                .filter(country => !formData.countriesOfActivity.includes(country))
                .sort((a, b) => String(a || '').localeCompare(String(b || '')))
                .map((country, index) => (
                  <option key={index} value={country}>{country}</option>
                ))
            }
            </select>
            <button
              type="button"
              onClick={handleAddCountry}
              disabled={!newCountry}
              className="px-2 py-1 bg-blue-600 text-white rounded-r-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
            >
              <i className="fas fa-plus"></i>
            </button>
          </div>
        </div>

        {/* Images section with gallery support */}
        <div className="bg-white p-3 rounded-lg border border-gray-200">
          <h4 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
            <i className="fas fa-image text-gray-500"></i>
            Imagine de profil
          </h4>
            {/* Image source type selector */}
          {(isAdmin() || isModerator()) && (
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => {
                  setImageSourceType('url');
                  handleSwitchToUrl();
                }}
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
          )}
          
          <div className="flex gap-3 items-start">
            {/* Image preview */}
            <div className="relative w-20 h-20 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
              <img
                src={previewImage}
                alt="Profil"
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
              {/* URL input mode */}
              {imageSourceType === 'url' && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    URL imagine de profil
                  </label>
                  <input
                    type="url"
                    name="imageUrl"
                    value={formData.imageUrl}
                    onChange={handleChange}
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                </div>
              )}
                {/* Gallery selection mode */}
              {imageSourceType === 'gallery' && (isAdmin() || isModerator()) && (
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
                {/* Gallery mode for non-moderators */}
              {imageSourceType === 'gallery' && !(isAdmin() || isModerator()) && (
                <div className="text-xs text-gray-500 p-2 border border-dashed border-gray-300 rounded-md text-center">
                  Funcționalitatea galeriei este disponibilă doar pentru moderatori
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
            onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className="ml-1.5 block text-xs text-gray-700">
            Persoană activă în baza de date
          </label>
        </div>
      </div>
    </div>
  );
};

// Default props to ensure safety
BasicInfoTab.defaultProps = {
  formData: {},
  handleChange: () => {},
  errors: {},
  professionOptions: [],
  countryOptions: [],
  newCountry: '',
  setNewCountry: () => {},
  handleAddCountry: () => {},
  handleRemoveCountry: () => {},
  previewImage: '/images/profile-placeholder.jpg',
  imageSourceType: 'url',
  setImageSourceType: () => {},
  handleSwitchToUrl: () => {},
  selectedGalleryImage: null,
  setFormData: () => {},
  availableInstitutions: [], // Ensure this is always an array
  loadingInstitutions: false
};

export default BasicInfoTab;
