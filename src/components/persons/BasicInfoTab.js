// PersonBasicInfoTab - Simplified version
// Keep only essential fields: name, birth/death dates, country, qualifier
import React from 'react';
import FormInput from '../form/FormInput';
import DateFieldsInput from '../form/DateFieldsInput';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';
import NameVariantsManager from './NameVariantsManager';

const BasicInfoTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {}, 
  professionOptions = [], 
  qualificationOptions = [],
  countryOptions = [],
  setFormData = () => {},
  // Text size override props
  textSizeOverride,
  labelSizeOverride
}) => {
  // Countries come from DB - no fallback needed
  console.log('🔍 BasicInfoTab: countryOptions received:', countryOptions?.length || 0);
  
  // Convert qualificationOptions for dropdown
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

  // Countries of activity handlers - direct add on select
  const handleCountrySelect = (e) => {
    const selectedCountry = e.target.value;
    if (!selectedCountry || !selectedCountry.trim()) return;
    
    const countries = formData.countries_of_activity || [];
    if (!countries.includes(selectedCountry)) {
      setFormData(prev => ({
        ...prev,
        countries_of_activity: [...countries, selectedCountry]
      }));
    }
  };
  
  const handleRemoveCountry = (country) => {
    const countries = formData.countries_of_activity || [];
    setFormData(prev => ({
      ...prev,
      countries_of_activity: countries.filter(c => c !== country)
    }));
  };
  return (
    <div className="h-full">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        
        {/* Essential Fields Only */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-user mr-2 text-blue-600"></i>
            Informații de bază
          </h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left Column */}
            <div className="space-y-3">            
              <FormInput
                label="Prenume"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                required={true}
                autoCapitalize={true}
                error={errors.first_name}
                placeholder="ex: Ion"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
              
              <FormInput
                label="Nume"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                required={true}
                autoCapitalize={true}
                error={errors.last_name}
                placeholder="ex: Popescu"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
              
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
            </div>
              {/* Right Column */}
            <div className="space-y-3">
              <DateFieldsInput
                label="Data nașterii"
                name="birth_date"
                value={formData.birth_date}
                onChange={handleChange}
                error={errors.birth_date}
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
                <DateFieldsInput
                label="Data decesului"
                name="death_date"
                value={formData.death_date}
                onChange={handleChange}
                error={errors.death_date}
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
              
              <FormInput
                label="Țara"
                name="nationality"
                value={formData.nationality}
                onChange={handleChange}
                error={errors.nationality}
                placeholder="ex: Română"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
            </div>
          </div>
        </div>
          {/* Countries of Activity */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <label className={`block text-left font-medium text-gray-700 mb-3 ${labelSizeOverride || 'text-sm'}`}>
            <i className="fas fa-globe mr-2 text-blue-600"></i>
            Țări de activitate
          </label>
          
          {/* Display current countries */}
          <div className="min-h-[40px] flex flex-wrap items-center gap-2 mb-3">
            {(formData.countries_of_activity || []).length === 0 && (
              <span className="text-gray-400 text-xs italic">
                Nicio țară selectată
              </span>
            )}
            {(formData.countries_of_activity || []).map((country, index) => (
              <span 
                key={index} 
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium"
              >
                {country}
                <button
                  type="button"
                  onClick={() => handleRemoveCountry(country)}
                  className="p-0.5 hover:text-blue-900 focus:outline-none transition-colors"
                  title="Elimină"
                >
                  <i className="fas fa-times-circle"></i>
                </button>
              </span>
            ))}          </div>          {/* Add country selector - direct selection adds to list */}
          <VocabularyRequestDropdown
            label=""
            hideLabel={true}
            name="country_select"
            value=""
            onChange={handleCountrySelect}
            options={(countryOptions || [])
              .filter(country => !(formData.countries_of_activity || []).includes(country))
              .sort((a, b) => String(a || '').localeCompare(String(b || '')))
              .map(country => ({
                value: country,
                label: country
              }))}
            placeholder="Selectează o țară pentru a o adăuga..."
            entityType="person"
            requestType="country"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>
      </div>

      {/* Name Variants Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <NameVariantsManager
          personId={formData.id}
          onVariantsChange={(variants) => {
            // Update formData with variants for display
            if (setFormData) {
              setFormData(prev => ({
                ...prev,
                nameVariants: variants
              }));
            }
          }}
        />
      </div>
    </div>
  );
};

export default BasicInfoTab;
