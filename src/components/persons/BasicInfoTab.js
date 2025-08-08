import React from 'react';
import FormInput from '../form/FormInput';
import { useAuth } from '../../context/AuthContext';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';

const BasicInfoTab = ({ 
  formData, 
  handleChange, 
  errors, 
  professionOptions = [], 
  qualificationOptions = [],
  countryOptions,
  newCountry,
  setNewCountry,
  handleAddCountry,
  handleRemoveCountry,
  setFormData,
  // Institution fields
  availableInstitutions,
  loadingInstitutions,
  userRole = '',
  // Text size override props
  textSizeOverride,
  labelSizeOverride
}) => {
  const { isAdmin, isEditor } = useAuth();

  // Convert professionOptions to the format expected by VocabularyRequestDropdown
  // Add default options if array is empty
  const defaultProfessions = [
    'Actor', 'Actriță', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
    'Compozitor', 'Director artistic', 'Director executiv', 'Critic teatral', 
    'Profesor', 'Traducător', 'Producător', 'Scenograf lumini', 'Scenograf sunet'
  ];
  
  const effectiveProfessions = Array.isArray(professionOptions) && professionOptions.length > 0 
    ? professionOptions 
    : defaultProfessions;

  const formattedProfessionOptions = effectiveProfessions.map(profession => ({
    value: profession,
    label: profession
  }));
  
  // Convert qualificationOptions to the format expected by VocabularyRequestDropdown
  // Add default options if array is empty
  const defaultQualifications = [
    'Actor principal', 'Actor secundar', 'Regizor principal', 'Regizor asistent',
    'Dramaturg', 'Scenograf', 'Coregraf', 'Compozitor', 'Director artistic',
    'Director executiv', 'Critic teatral', 'Profesor', 'Altele'
  ];
  
  const effectiveQualifications = Array.isArray(qualificationOptions) && qualificationOptions.length > 0 
    ? qualificationOptions 
    : defaultQualifications;

  const formattedQualificationOptions = effectiveQualifications.map(qualification => ({
    value: qualification,
    label: qualification
  }));

  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
      
        {/* Two-column layout for basic info fields */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">            
            <FormInput
              label="Prenume"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              required={true}
              autoCapitalize={true}
              error={errors.firstName}
              placeholder="ex: Ion"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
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
              placeholder="ex: Popescu"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
              <FormInput
              label="Alte nume"
              name="otherNames"
              value={formData.otherNames}
              onChange={handleChange}
              error={errors.otherNames}
              placeholder="ex: pseudonime, nume de scenă..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
            <div className="space-y-4">            
            <VocabularyRequestDropdown
              label="Calificare/Rol"
              name="qualification"
              value={formData.qualification}
              onChange={handleChange}
              options={formattedQualificationOptions}
              placeholder="Selectează calificarea..."
              error={errors.qualification}
              entityType="person"
              requestType="qualification"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />

            <VocabularyRequestDropdown
              label="Profesie"
              name="profession"
              value={formData.profession}
              onChange={handleChange}
              options={formattedProfessionOptions}
              error={errors.profession}
              entityType="person"
              requestType="profession"
              required
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
                  Sex
                </label>
                <select
                  name="sex"
                  value={formData.sex}
                  onChange={handleChange}
                  className={`w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent ${textSizeOverride || 'text-xs'} disabled:bg-gray-50 disabled:text-gray-500`}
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
                placeholder="ex: Română..."
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
            </div>
          </div>
        </div>        
        {/* Institution - simple dropdown without header like in ProductionBasicInfoTab */}
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
              Instituție *
            </label>
            <select
              name="institution_id"
              value={formData.institution_id || ''}
              onChange={handleChange}
              required={true}
              disabled={loadingInstitutions || (userRole === 'editor' && availableInstitutions?.length === 1)}
              className={`w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent ${textSizeOverride || 'text-xs'} disabled:bg-gray-50 disabled:text-gray-500`}
            >
              <option value="">{loadingInstitutions ? 'Se încarcă...' : 'Selectează instituția...'}</option>
              {Array.isArray(availableInstitutions) && availableInstitutions.map(inst => (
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

        {/* Birth and death information - without header like in ProductionBasicInfoTab */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
          <div className="space-y-4">              
              <FormInput
                label="Data nașterii"
                name="birthDate"
                type="date"
                value={formData.birthDate}
                onChange={handleChange}
                error={errors.birthDate}
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
                
              <FormInput
                label="Locul nașterii"
                name="birthPlace"
                value={formData.birthPlace}
                onChange={handleChange}
                error={errors.birthPlace}
                placeholder="ex: București, România"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
            </div>
            
            <div className="space-y-4">              
              <FormInput
                label="Data decesului"
                name="deathDate"
                type="date"
                value={formData.deathDate}
                onChange={handleChange}
                error={errors.deathDate}
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
                
              <FormInput
                label="Locul decesului"
                name="deathPlace"
                value={formData.deathPlace}
                onChange={handleChange}
                error={errors.deathPlace}
                placeholder="ex: București, România"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
            </div>
          </div>
        
        {/* Countries of activity */}
        <div>
          <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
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
              className={`flex-1 py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-l-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent ${textSizeOverride || 'text-xs'}`}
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
          <label htmlFor="isActive" className={`ml-1.5 block text-gray-700 ${labelSizeOverride || 'text-xs'}`}>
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
  qualificationOptions: [],
  countryOptions: [],
  newCountry: '',
  setNewCountry: () => {},
  handleAddCountry: () => {},
  handleRemoveCountry: () => {},
  setFormData: () => {},
  availableInstitutions: [], // Ensure this is always an array
  loadingInstitutions: false,
  userRole: ''
};

export default BasicInfoTab;
