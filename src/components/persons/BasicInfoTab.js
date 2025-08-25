import React from 'react';
import FormInput from '../form/FormInput';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';

const BasicInfoTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {}, 
  professionOptions = [], 
  qualificationOptions = [],
  countryOptions = [],
  newCountry = '',
  setNewCountry = () => {},
  handleAddCountry = () => {},
  handleRemoveCountry = () => {},
  setFormData = () => {},
  // Institution fields
  availableInstitutions = [],
  loadingInstitutions = false,
  userRole = '',
  // Text size override props
  textSizeOverride,
  labelSizeOverride
}) => {
  // Debug log to see what we receive
  console.log('🔍 BasicInfoTab: professionOptions received:', professionOptions);
  console.log('🔍 BasicInfoTab: professionOptions type:', typeof professionOptions);
  console.log('🔍 BasicInfoTab: professionOptions length:', Array.isArray(professionOptions) ? professionOptions.length : 'not array');
  
  // Use professionOptions from API directly, or empty array if not available
  // This ensures we always try to use database data first
  const effectiveProfessions = Array.isArray(professionOptions) ? professionOptions : [];
  
  console.log('🔍 BasicInfoTab: Using professions:', effectiveProfessions.length, 'items from database');
  if (effectiveProfessions.length > 0) {
    console.log('🔍 BasicInfoTab: First few professions:', effectiveProfessions.slice(0, 5));
  } else {
    console.log('⚠️ BasicInfoTab: No professions available from database');
  }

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
            />            <VocabularyRequestDropdown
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

            <FormInput
              label="Calificator"
              name="qualifier"
              value={formData.qualifier}
              onChange={handleChange}
              error={errors.qualifier}
              placeholder="ex: Actor român de teatru și cinematografie"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />

            <FormInput
              label="Date generale"
              name="dates"
              value={formData.dates}
              onChange={handleChange}
              error={errors.dates}
              placeholder="ex: 1950 - 2020"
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
              </div>                <FormInput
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

        {/* Additional fields in single row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FormInput
            label="Cod persoană"
            name="code"
            value={formData.code}
            onChange={handleChange}
            error={errors.code}
            placeholder="ex: P001"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          
          <div className="flex items-center">
            <input
              id="actor"
              type="checkbox"
              name="actor"
              checked={formData.actor}
              onChange={(e) => setFormData(prev => ({ ...prev, actor: e.target.checked }))}
              className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="actor" className={`ml-1.5 block text-gray-700 ${labelSizeOverride || 'text-xs'}`}>
              Are statut de actor
            </label>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">            <div className="space-y-4">              <FormInput
                label="Data nașterii"
                name="birth_date"
                type="text"
                value={formData.birth_date}
                onChange={handleChange}
                error={errors.birth_date}
                placeholder="ex: 1975, Martie 1975, 15 martie 1975"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
                
              <FormInput
                label="Anul nașterii"
                name="birth_year"
                value={formData.birth_year}
                onChange={handleChange}
                error={errors.birth_year}
                placeholder="ex: 1975"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
                
              <FormInput
                label="Locul nașterii"
                name="birth_place"
                value={formData.birth_place}
                onChange={handleChange}
                error={errors.birth_place}
                placeholder="ex: București, România"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
            </div>
              <div className="space-y-4">              <FormInput
                label="Data decesului"
                name="death_date"
                type="text"
                value={formData.death_date}
                onChange={handleChange}
                error={errors.death_date}
                placeholder="ex: 2020, Ianuarie 2020, 10 ianuarie 2020"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
                
              <FormInput
                label="Anul decesului"
                name="death_year"
                value={formData.death_year}
                onChange={handleChange}
                error={errors.death_year}
                placeholder="ex: 2020"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
                
              <FormInput
                label="Locul decesului"
                name="death_place"
                value={formData.death_place}
                onChange={handleChange}
                error={errors.death_place}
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
            {formData.countries_of_activity.length > 0 ? (
              formData.countries_of_activity.map((country, index) => (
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
            >              <option value="">Selectează o țară...</option>
              {(Array.isArray(countryOptions) ? countryOptions : [])
                .filter(country => !(formData.countries_of_activity || []).includes(country))
                .sort((a, b) => String(a || '').localeCompare(String(b || '')))
                .map((country, index) => (
                  <option key={index} value={country}>{country}</option>
                ))
            }</select>
            <button
              type="button"
              onClick={handleAddCountry}
              disabled={!newCountry}
              className="px-2 py-1 bg-blue-600 text-white rounded-r-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
            >
              <i className="fas fa-plus"></i>
              Adaugă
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

export default BasicInfoTab;
