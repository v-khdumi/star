import React from 'react';
import FormInput from '../form/FormInput';

const AddressContactTab = ({ 
  formData, 
  handleChange, 
  errors,
  countryOptions = []
}) => {
  return (
    <div className="max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        {/* Adresa - compact layout */}
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
            <i className="fas fa-map-marker-alt text-indigo-500 mr-2 text-xs"></i>
            Adresa
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-2">
            <div className="md:col-span-3">
              <FormInput
                label="Adresa completă"
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
                error={errors.address}
                placeholder="ex: Strada Teatrului Nr. 5"
                compact={true}
              />
            </div>
            
            <FormInput
              label="Orașul"
              name="city"
              value={formData.city || ''}
              onChange={handleChange}
              error={errors.city}
              placeholder="ex: Cluj-Napoca"
              compact={true}
            />

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Țara
              </label>
              <select
                name="country"
                value={formData.country || ''}
                onChange={handleChange}
                className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
              >
                {Array.isArray(countryOptions) && countryOptions.map((option, index) => (
                  <option key={index} value={option.value}>{option.label}</option>
                ))}
              </select>
              {errors.country && (
                <p className="mt-1 text-xs text-red-600">{errors.country}</p>
              )}
            </div>
          </div>
        </div>

        {/* Contact - compact layout */}
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
            <i className="fas fa-phone text-indigo-500 mr-2 text-xs"></i>
            Informații de contact
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-2">
            <FormInput
              label="Email"
              name="email"
              type="email"
              value={formData.email || ''}
              onChange={handleChange}
              error={errors.email}
              placeholder="contact@teatru.ro"
              compact={true}
            />

            <FormInput
              label="Telefon"
              name="phone"
              value={formData.phone || ''}
              onChange={handleChange}
              error={errors.phone}
              placeholder="+40 XXX XXX XXX"
              compact={true}
            />

            <FormInput
              label="Website"
              name="website"
              type="url"
              value={formData.website || ''}
              onChange={handleChange}
              error={errors.website}
              placeholder="https://www.teatru.ro"
              compact={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddressContactTab;
