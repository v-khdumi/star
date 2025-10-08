import React, { useState } from 'react';
import StandardButton from '../common/StandardButton';
import FormInput from '../form/FormInput';
import AutoResizeTextarea from '../form/AutoResizeTextarea';
import apiAdapter from '../../services/apiAdapter';

const InstitutionCreateModal = ({ 
  isOpen = false, 
  onClose = () => {}, 
  onInstitutionCreated = () => {},
  initialData = {}
}) => {
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');

  const [formData, setFormData] = useState({
    name: initialData.name || '',
    short_name: initialData.short_name || '',
    type: initialData.type || '',
    description: initialData.description || '',
    city: initialData.city || '',
    county: initialData.county || '',
    country: initialData.country || 'România',
    address: initialData.address || '',
    postal_code: initialData.postal_code || '',
    phone: initialData.phone || '',
    email: initialData.email || '',
    website_url: initialData.website_url || '',
    facebook_url: initialData.facebook_url || '',
    instagram_url: initialData.instagram_url || '',
    youtube_url: initialData.youtube_url || '',
    image_url: initialData.image_url || '',
    founded_year: initialData.founded_year || '',
    capacity: initialData.capacity || '',
    director: initialData.director || '',
    artistic_director: initialData.artistic_director || ''
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name?.trim()) {
      setError('Numele instituției este obligatoriu!');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      // Prepare institution data
      const institutionData = {
        name: formData.name.trim(),
        short_name: formData.short_name.trim(),
        type: formData.type.trim(),
        description: formData.description.trim(),
        city: formData.city.trim(),
        county: formData.county.trim(),
        country: formData.country.trim(),
        address: formData.address.trim(),
        postal_code: formData.postal_code.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        website_url: formData.website_url.trim(),
        facebook_url: formData.facebook_url.trim(),
        instagram_url: formData.instagram_url.trim(),
        youtube_url: formData.youtube_url.trim(),
        image_url: formData.image_url.trim(),
        founded_year: formData.founded_year ? parseInt(formData.founded_year) : null,
        capacity: formData.capacity ? parseInt(formData.capacity) : null,
        director: formData.director.trim(),
        artistic_director: formData.artistic_director.trim()
      };

      console.log('Creating institution with data:', institutionData);

      const response = await apiAdapter.createInstitution(institutionData);
      
      if (response.success) {
        console.log('Institution created successfully:', response.institution);
        onInstitutionCreated(response.institution);
        handleClose();
      } else {
        throw new Error(response.error || 'Eroare la crearea instituției');
      }
    } catch (error) {
      console.error('Error creating institution:', error);
      setError(error.message || 'Eroare la crearea instituției');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      short_name: '',
      type: '',
      description: '',
      city: '',
      county: '',
      country: 'România',
      address: '',
      postal_code: '',
      phone: '',
      email: '',
      website_url: '',
      facebook_url: '',
      instagram_url: '',
      youtube_url: '',
      image_url: '',
      founded_year: '',
      capacity: '',
      director: '',
      artistic_director: ''
    });
    setError(null);
    setActiveTab('basic');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <i className="fas fa-building text-indigo-500 mr-2 text-sm"></i>
              Creează o nouă instituție
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              disabled={saving}
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-3 p-2 rounded-md bg-red-50 border border-red-200">
              <div className="flex">
                <i className="fas fa-exclamation-circle text-red-400 mr-2 mt-0.5 text-xs"></i>
                <div className="text-xs text-red-700">{error}</div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Tabs Navigation */}
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('basic')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'basic'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-info-circle mr-1 text-xs"></i>
                  Informații de bază
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('contact')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'contact'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-address-card mr-1 text-xs"></i>
                  Contact & Locație
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'details'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-list-ul mr-1 text-xs"></i>
                  Detalii suplimentare
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('links')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'links'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-link mr-1 text-xs"></i>
                  Linkuri & Media
                </button>
              </nav>
            </div>

            {/* Tab Content */}
            <div className="pt-3">
              {/* Basic Information Tab */}
              {activeTab === 'basic' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Numele instituției"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="ex. Teatrul Național București"
                      required
                    />
                    <FormInput
                      label="Numele scurt"
                      name="short_name"
                      value={formData.short_name}
                      onChange={handleInputChange}
                      placeholder="ex. TNB"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Tipul instituției"
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      placeholder="ex. Teatru, Operă, Filarmonică"
                    />
                    <FormInput
                      label="Anul înființării"
                      name="founded_year"
                      type="number"
                      value={formData.founded_year}
                      onChange={handleInputChange}
                      placeholder="ex. 1852"
                    />
                  </div>

                  <AutoResizeTextarea
                    label="Descriere"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Descrierea instituției, istoria și activitatea sa..."
                    rows={4}
                  />
                </div>
              )}

              {/* Contact & Location Tab */}
              {activeTab === 'contact' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FormInput
                      label="Orașul"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="ex. București"
                    />
                    <FormInput
                      label="Județul/Sectorul"
                      name="county"
                      value={formData.county}
                      onChange={handleInputChange}
                      placeholder="ex. Sector 1"
                    />
                    <FormInput
                      label="Țara"
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      placeholder="România"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Adresa completă"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="ex. Bulevardul Nicolae Bălcescu nr. 2"
                    />
                    <FormInput
                      label="Cod poștal"
                      name="postal_code"
                      value={formData.postal_code}
                      onChange={handleInputChange}
                      placeholder="ex. 010044"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Telefon"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="ex. +40 21 314 7171"
                    />
                    <FormInput
                      label="Email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="ex. contact@tnb.ro"
                    />
                  </div>
                </div>
              )}

              {/* Additional Details Tab */}
              {activeTab === 'details' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FormInput
                      label="Director general"
                      name="director"
                      value={formData.director}
                      onChange={handleInputChange}
                      placeholder="Numele directorului"
                    />
                    <FormInput
                      label="Director artistic"
                      name="artistic_director"
                      value={formData.artistic_director}
                      onChange={handleInputChange}
                      placeholder="Numele directorului artistic"
                    />
                    <FormInput
                      label="Capacitate (locuri)"
                      name="capacity"
                      type="number"
                      value={formData.capacity}
                      onChange={handleInputChange}
                      placeholder="ex. 800"
                    />
                  </div>

                  <FormInput
                    label="URL imagine"
                    name="image_url"
                    value={formData.image_url}
                    onChange={handleInputChange}
                    placeholder="Link către imagine reprezentativă"
                  />
                </div>
              )}

              {/* Links & Media Tab */}
              {activeTab === 'links' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Website"
                      name="website_url"
                      value={formData.website_url}
                      onChange={handleInputChange}
                      placeholder="https://www.tnb.ro"
                    />
                    <FormInput
                      label="Facebook"
                      name="facebook_url"
                      value={formData.facebook_url}
                      onChange={handleInputChange}
                      placeholder="https://facebook.com/..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Instagram"
                      name="instagram_url"
                      value={formData.instagram_url}
                      onChange={handleInputChange}
                      placeholder="https://instagram.com/..."
                    />
                    <FormInput
                      label="YouTube"
                      name="youtube_url"
                      value={formData.youtube_url}
                      onChange={handleInputChange}
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer with buttons */}
            <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
              <StandardButton
                type="button"
                onClick={handleClose}
                disabled={saving}
                variant="secondary"
                size="sm"
              >
                Anulează
              </StandardButton>
              <StandardButton
                type="submit"
                disabled={saving}
                variant="primary"
                size="sm"
                icon={saving ? "fas fa-spinner fa-spin" : "fas fa-plus"}
              >
                {saving ? 'Se creează...' : 'Creează Instituție'}
              </StandardButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default InstitutionCreateModal;
