// filepath: c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\src\components\institutions\institutionsAddressContactTab.js
import React from 'react';
import FormInput from '../form/FormInput';

const AddressContactTab = ({ 
  formData = {}, 
  handleChange = () => {},
  errors = {},
  textSizeOverride = null,
  labelSizeOverride = null
}) => {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        
        {/* Adresă Section */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-map-marker-alt mr-2 text-blue-600"></i>
            Adresă
          </h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="lg:col-span-2">
              <FormInput
                label="Adresă completă"
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
                error={errors.address}
                placeholder="ex: Strada Nicolae Bălcescu, nr. 2"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
            </div>
            
            <FormInput
              label="Oraș"
              name="city"
              value={formData.city || ''}
              onChange={handleChange}
              error={errors.city}
              placeholder="ex: București"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Județ / Sector"
              name="county"
              value={formData.county || ''}
              onChange={handleChange}
              error={errors.county}
              placeholder="ex: Sector 1"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Cod poștal"
              name="postal_code"
              value={formData.postal_code || ''}
              onChange={handleChange}
              error={errors.postal_code}
              placeholder="ex: 010051"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Țară"
              name="country"
              value={formData.country || 'România'}
              onChange={handleChange}
              error={errors.country}
              placeholder="ex: România"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
        </div>

        {/* Coordonate Geografice Section */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-globe mr-2 text-green-600"></i>
            Coordonate geografice
          </h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormInput
              label="Latitudine"
              name="latitude"
              type="number"
              step="0.000001"
              value={formData.latitude || ''}
              onChange={handleChange}
              error={errors.latitude}
              placeholder="ex: 44.4268"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Longitudine"
              name="longitude"
              type="number"
              step="0.000001"
              value={formData.longitude || ''}
              onChange={handleChange}
              error={errors.longitude}
              placeholder="ex: 26.1025"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
          
          <p className="text-xs text-gray-500 mt-2">
            <i className="fas fa-info-circle mr-1"></i>
            Coordonatele sunt opționale și pot fi folosite pentru afișarea pe hartă.
          </p>
        </div>

        {/* Contact Section */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-phone mr-2 text-indigo-600"></i>
            Informații de contact
          </h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormInput
              label="Telefon"
              name="phone"
              type="tel"
              value={formData.phone || ''}
              onChange={handleChange}
              error={errors.phone}
              placeholder="ex: 021 314 71 71"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Fax"
              name="fax"
              type="tel"
              value={formData.fax || ''}
              onChange={handleChange}
              error={errors.fax}
              placeholder="ex: 021 312 00 84"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Email"
              name="email"
              type="email"
              value={formData.email || ''}
              onChange={handleChange}
              error={errors.email}
              placeholder="ex: contact@teatru.ro"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <div className="lg:col-span-2">
              <FormInput
                label="Persoană de contact"
                name="contact_person"
                value={formData.contact_person || ''}
                onChange={handleChange}
                error={errors.contact_person}
                placeholder="ex: Ion Popescu - Director"
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                compact={true}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddressContactTab;
