import React, { useState, useEffect } from 'react';
import StandardButton from '../common/StandardButton';
import FormInput from '../form/FormInput';
import AutoResizeTextarea from '../form/AutoResizeTextarea';
import apiClient from '../../services/apiClient';

const OrganizationForm = ({ 
  organization = null, // null for create, object for edit
  onSuccess = () => {},
  onClose = () => {}
}) => {
  const isEditing = !!organization?.id;
  
  const [formData, setFormData] = useState({
    name: '',
    name_en: '',
    type: '',
    country: 'România',
    city: '',
    founded_year: '',
    website: '',
    description: '',
    notes: ''
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('basic');

  // Load organization data for editing
  useEffect(() => {
    if (organization) {
      setFormData({
        name: organization.name || '',
        name_en: organization.name_en || '',
        type: organization.type || '',
        country: organization.country || 'România',
        city: organization.city || '',
        founded_year: organization.founded_year || '',
        website: organization.website || '',
        description: organization.description || '',
        notes: organization.notes || ''
      });
    }
  }, [organization]);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name?.trim()) {
      setError('Numele organizației este obligatoriu!');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const organizationData = {
        name: formData.name.trim(),
        name_en: formData.name_en?.trim() || null,
        type: formData.type?.trim() || null,
        country: formData.country?.trim() || null,
        city: formData.city?.trim() || null,
        founded_year: formData.founded_year ? parseInt(formData.founded_year) : null,
        website: formData.website?.trim() || null,
        description: formData.description?.trim() || null,
        notes: formData.notes?.trim() || null
      };

      let response;
      if (isEditing) {
        response = await apiClient.put(`/organizations/${organization.id}`, organizationData);
      } else {
        response = await apiClient.post('/organizations', organizationData);
      }
      
      if (response.data.success) {
        console.log(`Organization ${isEditing ? 'updated' : 'created'} successfully:`, response.data.data);
        onSuccess(response.data.data);
        onClose();
      } else {
        throw new Error(response.data.error || `Eroare la ${isEditing ? 'actualizarea' : 'crearea'} organizației`);
      }
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} organization:`, error);
      setError(error.response?.data?.error || error.message || `Eroare la ${isEditing ? 'actualizarea' : 'crearea'} organizației`);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      name_en: '',
      type: '',
      country: 'România',
      city: '',
      founded_year: '',
      website: '',
      description: '',
      notes: ''
    });
    setError(null);
    setActiveTab('basic');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto">
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <i className="fas fa-building text-primary-500 mr-3"></i>
              {isEditing ? 'Editează organizație' : 'Creează organizație nouă'}
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              disabled={saving}
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200">
              <div className="flex">
                <i className="fas fa-exclamation-circle text-red-400 mr-2 mt-0.5"></i>
                <div className="text-sm text-red-700">{error}</div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Tabs Navigation */}
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('basic')}
                  className={`py-2 px-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'basic'
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-info-circle mr-2"></i>
                  Informații de bază
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className={`py-2 px-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'details'
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-file-alt mr-2"></i>
                  Descriere & Note
                </button>
              </nav>
            </div>

            {/* Tab Content */}
            <div className="pt-4">
              {/* Basic Info Tab */}
              {activeTab === 'basic' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                      label="Numele organizației"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="ex. Compania de Teatru XYZ"
                      required
                    />
                    <FormInput
                      label="Nume în engleză"
                      name="name_en"
                      value={formData.name_en}
                      onChange={handleInputChange}
                      placeholder="ex. XYZ Theatre Company"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                      label="Tipul organizației"
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      placeholder="ex. Companie, Trupă, Festival, Fundație"
                    />
                    <FormInput
                      label="Anul înființării"
                      name="founded_year"
                      type="number"
                      value={formData.founded_year}
                      onChange={handleInputChange}
                      placeholder="ex. 1990"
                      min="1800"
                      max={new Date().getFullYear()}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                      label="Oraș"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="ex. București"
                    />
                    <FormInput
                      label="Țară"
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      placeholder="România"
                    />
                  </div>

                  <FormInput
                    label="Website"
                    name="website"
                    value={formData.website}
                    onChange={handleInputChange}
                    placeholder="https://www.example.com"
                  />
                </div>
              )}

              {/* Description & Notes Tab */}
              {activeTab === 'details' && (
                <div className="space-y-4">
                  <AutoResizeTextarea
                    label="Descriere"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Descrierea organizației, activitatea și istoria sa..."
                    rows={5}
                  />

                  <AutoResizeTextarea
                    label="Note interne"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Note adiționale (vizibile doar pentru editori)"
                    rows={3}
                  />
                </div>
              )}
            </div>

            {/* Footer with buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <StandardButton
                type="button"
                onClick={handleClose}
                disabled={saving}
                variant="secondary"
              >
                Anulează
              </StandardButton>
              <StandardButton
                type="submit"
                disabled={saving}
                variant="primary"
                icon={saving ? "fas fa-spinner fa-spin" : (isEditing ? "fas fa-save" : "fas fa-plus")}
              >
                {saving ? 'Se salvează...' : (isEditing ? 'Salvează modificările' : 'Creează organizație')}
              </StandardButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default OrganizationForm;
