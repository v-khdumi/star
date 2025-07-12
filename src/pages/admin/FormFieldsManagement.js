import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert } from '../../components/common';
import apiClient from '../../services/apiClient';

const FormFieldsManagement = () => {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  // State for form fields
  const [selectedEntity, setSelectedEntity] = useState('person');
  const [formFields, setFormFields] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // New field form data
  const [newField, setNewField] = useState({
    field_id: '',
    label: '',
    field_type: 'text',
    required: false,
    options: []
  });

  // Entity types
  const entityTypes = [
    { value: 'person', label: 'Persoane' },
    { value: 'work', label: 'Lucrări' },
    { value: 'production', label: 'Producții' },
    { value: 'institution', label: 'Instituții' }
  ];

  // Field types
  const fieldTypes = [
    { value: 'text', label: 'Text' },
    { value: 'textarea', label: 'Text multilinie' },
    { value: 'number', label: 'Număr' },
    { value: 'date', label: 'Dată' },
    { value: 'select', label: 'Selecție' },
    { value: 'checkbox', label: 'Bifă' },
    { value: 'url', label: 'URL' },
    { value: 'email', label: 'Email' }
  ];

  const loadFormFields = async () => {
    try {
      setLoading(true);
      // Use management=true to get ALL fields (active and inactive)
      const response = await apiClient.get(`/admin/form-fields/${selectedEntity}?management=true`);
      
      if (response.data.success) {
        setFormFields(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading form fields:', error);
      setError('Eroare la încărcarea câmpurilor');
    } finally {
      setLoading(false);
    }
  };

  // Load form fields when entity changes
  useEffect(() => {
    loadFormFields();
  }, [selectedEntity]);

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const handleAddField = async () => {
    try {
      if (!newField.field_id || !newField.label) {
        setError('ID câmp și etichetă sunt obligatorii');
        return;
      }

      setLoading(true);
      const response = await apiClient.post('/admin/form-fields', {
        entity_type: selectedEntity,
        field_id: newField.field_id,
        field_name: newField.field_id,
        display_name: newField.label,
        field_type: newField.field_type,
        is_required: newField.required,
        field_options: newField.options
      });

      if (response.data.success) {
        setSuccess('Câmp adăugat cu succes');
        setShowAddForm(false);
        setNewField({
          field_id: '',
          label: '',
          field_type: 'text',
          required: false,
          options: []
        });
        loadFormFields();
      }
    } catch (error) {
      console.error('Error adding field:', error);
      setError(error.response?.data?.error || 'Eroare la adăugarea câmpului');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteField = async (fieldId) => {
    if (!window.confirm('Sigur doriți să ștergeți PERMANENT acest câmp? Toate datele asociate vor fi pierdute!')) {
      return;
    }

    try {
      setLoading(true);
      const response = await apiClient.delete(`/admin/form-fields/${fieldId}`);

      if (response.data.success) {
        setSuccess('Câmp șters permanent cu succes');
        loadFormFields();
      }
    } catch (error) {
      console.error('Error deleting field:', error);
      setError(error.response?.data?.error || 'Eroare la ștergerea câmpului');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (fieldId, currentStatus) => {
    try {
      setLoading(true);
      const response = await apiClient.put(`/admin/form-fields/${fieldId}`, {
        is_active: !currentStatus
      });

      if (response.data.success) {
        setSuccess(`Câmp ${!currentStatus ? 'activat' : 'dezactivat'} cu succes`);
        loadFormFields();
      }
    } catch (error) {
      console.error('Error toggling field status:', error);
      setError('Eroare la modificarea stării câmpului');
    } finally {
      setLoading(false);
    }
  };

  const AddFieldForm = () => (
    <StandardCard>
      <div className="p-6">
        <h3 className="text-lg font-semibold mb-4">Adaugă câmp nou</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ID câmp *
            </label>
            <input
              type="text"
              value={newField.field_id}
              onChange={(e) => {
                const value = e.target.value;
                setNewField(prev => ({...prev, field_id: value}));
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="ex: custom_field_1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Etichetă *
            </label>
            <input
              type="text"
              value={newField.label}
              onChange={(e) => {
                const value = e.target.value;
                setNewField(prev => ({...prev, label: value}));
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="ex: Informații suplimentare"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tip câmp
            </label>
            <select
              value={newField.field_type}
              onChange={(e) => {
                const value = e.target.value;
                setNewField(prev => ({...prev, field_type: value}));
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {fieldTypes.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="required"
              checked={newField.required}
              onChange={(e) => {
                const checked = e.target.checked;
                setNewField(prev => ({...prev, required: checked}));
              }}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="required" className="ml-2 block text-sm text-gray-900">
              Obligatoriu
            </label>
          </div>
        </div>

        <div className="mt-6 flex gap-2">
          <StandardButton
            variant="primary"
            onClick={handleAddField}
            disabled={loading}
          >
            {loading ? 'Salvează...' : 'Salvează'}
          </StandardButton>
          <StandardButton
            variant="secondary"
            onClick={() => setShowAddForm(false)}
          >
            Anulează
          </StandardButton>
        </div>
      </div>
    </StandardCard>
  );

  const FieldRow = ({ field }) => (
    <tr key={field.id} className={`${field.is_active ? '' : 'bg-gray-50 text-gray-500'}`}>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <span className={`font-medium ${field.is_active ? '' : 'line-through'}`}>
            {field.display_name || field.label}
          </span>
          {field.is_required && <span className="ml-1 text-red-500">*</span>}
          {!field.is_active && (
            <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded-full">
              Dezactivat
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {field.field_id}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {fieldTypes.find(t => t.value === field.field_type)?.label || field.field_type}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
          field.custom 
            ? 'bg-blue-100 text-blue-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {field.custom ? 'Personalizat' : 'Sistem'}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
          field.is_active 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {field.is_active ? 'Activ' : 'Inactiv'}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {field.field_order || field.display_order}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <div className="flex gap-2">
          {/* Toggle Active/Inactive Button */}
          <button
            onClick={() => handleToggleActive(field.id, field.is_active)}
            className={`px-3 py-1 text-xs rounded transition-colors ${
              field.is_active 
                ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                : 'bg-green-100 text-green-800 hover:bg-green-200'
            }`}
            title={field.is_active ? 'Dezactivează câmpul' : 'Activează câmpul'}
            disabled={loading}
          >
            {field.is_active ? (
              <>
                <i className="fas fa-pause mr-1"></i>
                Dezactivează
              </>
            ) : (
              <>
                <i className="fas fa-play mr-1"></i>
                Activează
              </>
            )}
          </button>
          
          {/* Permanent Delete Button - Only for custom fields */}
          {field.custom && (
            <button
              onClick={() => handleDeleteField(field.id)}
              className="px-3 py-1 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200 transition-colors"
              title="Șterge permanent câmpul și toate datele asociate"
              disabled={loading}
            >
              <i className="fas fa-trash mr-1"></i>
              Șterge permanent
            </button>
          )}
        </div>
      </td>
    </tr>
  );

  return (
    <AdminLayout 
      title="Gestionare câmpuri formulare" 
      subtitle="Configurează câmpurile din formularele aplicației"
    >
      <div className="space-y-6">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}

        {/* Entity Selection */}
        <StandardCard>
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Selectează entitatea</h3>
              <div className="flex gap-2">
                {entityTypes.map(entity => (
                  <button
                    key={entity.value}
                    onClick={() => setSelectedEntity(entity.value)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      selectedEntity === entity.value
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {entity.label}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex justify-between items-center">
              <p className="text-gray-600">
                Configurează câmpurile pentru entitatea: <strong>{entityTypes.find(e => e.value === selectedEntity)?.label}</strong>
              </p>
              <StandardButton
                variant="primary"
                onClick={() => setShowAddForm(true)}
                disabled={loading}
              >
                <i className="fas fa-plus mr-2"></i>
                Adaugă câmp
              </StandardButton>
            </div>
          </div>
        </StandardCard>

        {/* Add Field Form */}
        {showAddForm && <AddFieldForm />}

        {/* Fields Table */}
        <StandardCard>
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4">
              Câmpuri pentru {entityTypes.find(e => e.value === selectedEntity)?.label}
            </h3>
            
            {loading ? (
              <div className="text-center py-8">
                <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
                <p className="text-gray-600">Se încarcă...</p>
              </div>
            ) : formFields.length === 0 ? (
              <div className="text-center py-8">
                <i className="fas fa-list text-4xl text-gray-400 mb-2"></i>
                <p className="text-gray-600">Nu există câmpuri configurate pentru această entitate.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Etichetă
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ID câmp
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tip
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Sursă
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Stare
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ordine
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Acțiuni
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {formFields.map(field => (
                      <FieldRow key={field.id} field={field} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </StandardCard>
      </div>
    </AdminLayout>
  );
};

export default FormFieldsManagement;
