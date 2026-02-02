import React, { useState, useEffect, useCallback } from 'react';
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
  
  // State for database schema
  const [databaseSchema, setDatabaseSchema] = useState([]);
  const [showDatabaseSchema, setShowDatabaseSchema] = useState(false);
  const [loadingSchema, setLoadingSchema] = useState(false);
  
  // New field form data
  const [newField, setNewField] = useState({
    field_id: '',
    label: '',
    field_type: 'text',
    required: false,
    options: []
  });

  // Edit field state - enhanced to support editing all properties
  const [editingField, setEditingField] = useState(null);
  const [editFieldData, setEditFieldData] = useState({
    field_id: '',
    label: '',
    field_type: 'text',
    required: false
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

  const loadFormFields = useCallback(async () => {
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
  }, [selectedEntity]);

  const loadDatabaseSchema = useCallback(async () => {
    try {
      setLoadingSchema(true);
      const response = await apiClient.get(`/admin/form-fields/${selectedEntity}/schema`);
      
      if (response.data.success) {
        setDatabaseSchema(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading database schema:', error);
      setError('Eroare la încărcarea schemei bazei de date');
    } finally {
      setLoadingSchema(false);
    }
  }, [selectedEntity]);

  // Load form fields when entity changes
  useEffect(() => {
    loadFormFields();
    // Also load database schema if it's being shown
    if (showDatabaseSchema) {
      loadDatabaseSchema();
    }
  }, [loadFormFields, loadDatabaseSchema, showDatabaseSchema]);

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const handleToggleDatabaseSchema = () => {
    const newState = !showDatabaseSchema;
    setShowDatabaseSchema(newState);
    
    // Load schema data when expanding
    if (newState && databaseSchema.length === 0) {
      loadDatabaseSchema();
    }
  };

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
        
        // Emite eveniment pentru actualizarea formularelor
        window.dispatchEvent(new CustomEvent('formFieldsUpdated', {
          detail: { 
            entityType: selectedEntity,
            action: 'added',
            fieldId: response.data.data.id 
          }
        }));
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
        
        // Emite eveniment pentru actualizarea formularelor
        window.dispatchEvent(new CustomEvent('formFieldsUpdated', {
          detail: { 
            entityType: selectedEntity,
            action: 'deleted',
            fieldId: fieldId 
          }
        }));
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
        
        // Emite eveniment pentru actualizarea formularelor
        window.dispatchEvent(new CustomEvent('formFieldsUpdated', {
          detail: { 
            entityType: selectedEntity,
            action: 'toggled',
            fieldId: fieldId 
          }
        }));
      }
    } catch (error) {
      console.error('Error toggling field status:', error);
      setError('Eroare la modificarea stării câmpului');
    } finally {
      setLoading(false);
    }
  };

  // Handle starting field edit
  const handleStartEditField = (field) => {
    setEditingField(field.id);
    setEditFieldData({
      field_id: field.field_id,
      label: field.label,
      field_type: field.field_type,
      required: field.required || false
    });
  };

  // Handle canceling field edit
  const handleCancelEditField = () => {
    setEditingField(null);
    setEditFieldData({
      field_id: '',
      label: '',
      field_type: 'text',
      required: false
    });
  };

  // Handle saving field changes
  const handleSaveField = async (fieldId) => {
    if (!window.confirm('Sigur doriți să modificați acest câmp? Modificările se vor reflecta în toate formularele aplicației.')) {
      return;
    }

    try {
      setLoading(true);
      const response = await apiClient.put(`/admin/form-fields/${fieldId}`, editFieldData);

      if (response.data.success) {
        setSuccess('Câmp modificat cu succes');
        handleCancelEditField();
        loadFormFields();
        
        // Emite eveniment pentru actualizarea formularelor
        window.dispatchEvent(new CustomEvent('formFieldsUpdated', {
          detail: { 
            entityType: selectedEntity,
            action: 'updated',
            fieldId: fieldId 
          }
        }));
      }
    } catch (error) {
      console.error('Error updating field:', error);
      setError(error.response?.data?.error || 'Eroare la modificarea câmpului');
    } finally {
      setLoading(false);
    }
  };

  const AddFieldForm = () => (
    <StandardCard>
      <div className="p-4 md:p-6">
        <h3 className="text-lg font-semibold mb-4">Adaugă câmp nou</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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

        <div className="mt-6 flex flex-col sm:flex-row gap-2">
          <StandardButton
            variant="primary"
            onClick={handleAddField}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {loading ? 'Salvează...' : 'Salvează'}
          </StandardButton>
          <StandardButton
            variant="secondary"
            onClick={() => setShowAddForm(false)}
            className="w-full sm:w-auto"
          >
            Anulează
          </StandardButton>
        </div>
      </div>
    </StandardCard>
  );

  const FieldRow = ({ field }) => (
    <tr key={field.id} className={`${field.is_active ? '' : 'bg-gray-50 text-gray-500'}`}>
      {/* Label Column - Editable */}
      <td className="px-3 py-3 whitespace-nowrap !text-left">
        <div className="flex items-center">
          {editingField === field.id ? (
            <input
              type="text"
              value={editFieldData.label}
              onChange={(e) => setEditFieldData(prev => ({...prev, label: e.target.value}))}
              className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 w-32"
              disabled={loading}
            />
          ) : (
            <span className={`font-medium text-sm ${field.is_active ? '' : 'line-through'}`}>
              {field.display_name || field.label}
            </span>
          )}
          {field.is_required && <span className="ml-1 text-red-500">*</span>}
        </div>
      </td>
      
      {/* Field ID Column - Editable */}
      <td className="px-3 py-3 whitespace-nowrap text-xs text-gray-500 !text-left font-mono">
        {editingField === field.id ? (
          <input
            type="text"
            value={editFieldData.field_id}
            onChange={(e) => setEditFieldData(prev => ({...prev, field_id: e.target.value}))}
            className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 w-24"
            disabled={loading}
          />
        ) : (
          <span className="truncate max-w-[120px] block" title={field.field_id}>{field.field_id}</span>
        )}
      </td>
      
      {/* Field Type Column - Editable */}
      <td className="px-3 py-3 whitespace-nowrap text-xs text-gray-500 !text-left">
        {editingField === field.id ? (
          <select
            value={editFieldData.field_type}
            onChange={(e) => setEditFieldData(prev => ({...prev, field_type: e.target.value}))}
            className="px-1 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            disabled={loading}
          >
            {fieldTypes.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        ) : (
          <span>{fieldTypes.find(t => t.value === field.field_type)?.label || field.field_type}</span>
        )}
      </td>
      
      {/* Status Column - Combined Source + Active */}
      <td className="px-3 py-3 whitespace-nowrap !text-left">
        <div className="flex flex-col gap-1">
          <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${
            field.is_active 
              ? 'bg-green-100 text-green-700' 
              : 'bg-red-100 text-red-700'
          }`}>
            {field.is_active ? 'Activ' : 'Inactiv'}
          </span>
          <span className={`px-1.5 py-0.5 text-xs rounded ${
            field.custom 
              ? 'bg-blue-50 text-blue-600' 
              : 'bg-gray-50 text-gray-500'
          }`}>
            {field.custom ? 'Custom' : 'Sistem'}
          </span>
        </div>
      </td>
      
      {/* Actions Column */}
      <td className="px-2 py-3 text-right text-sm font-medium">
        <div className="flex gap-1 justify-end">
          {editingField === field.id ? (
            <>
              <button
                onClick={() => handleSaveField(field.id)}
                className="p-1.5 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                disabled={loading}
                title="Salvează"
              >
                <i className="fas fa-check"></i>
              </button>
              <button
                onClick={handleCancelEditField}
                className="p-1.5 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors"
                disabled={loading}
                title="Anulează"
              >
                <i className="fas fa-times"></i>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => handleStartEditField(field)}
                className="p-1.5 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                disabled={loading}
                title="Editează"
              >
                <i className="fas fa-edit"></i>
              </button>
              
              <button
                onClick={() => handleToggleActive(field.id, field.is_active)}
                className={`p-1.5 text-xs rounded transition-colors ${
                  field.is_active 
                    ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                }`}
                title={field.is_active ? 'Dezactivează' : 'Activează'}
                disabled={loading}
              >
                <i className={`fas ${field.is_active ? 'fa-pause' : 'fa-play'}`}></i>
              </button>
              
              {field.custom && (
                <button
                  onClick={() => handleDeleteField(field.id)}
                  className="p-1.5 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                  title="Șterge permanent"
                  disabled={loading}
                >
                  <i className="fas fa-trash"></i>
                </button>
              )}
            </>
          )}
        </div>
      </td>
    </tr>
  );

  const DatabaseSchemaSection = () => (
    <StandardCard>
      <div className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Schema bazei de date
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Toate coloanele din tabela <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">__{selectedEntity}</code> din baza de date
            </p>
          </div>
          <button
            onClick={handleToggleDatabaseSchema}
            className="px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-800 focus:outline-none"
          >
            {showDatabaseSchema ? (
              <>
                <i className="fas fa-chevron-up mr-2"></i>
                Ascunde
              </>
            ) : (
              <>
                <i className="fas fa-chevron-down mr-2"></i>
                Afișează toate coloanele
              </>
            )}
          </button>
        </div>

        {showDatabaseSchema && (
          <>
            {loadingSchema ? (
              <div className="text-center py-8">
                <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-2"></i>
                <p className="text-gray-600">Se încarcă schema...</p>
              </div>
            ) : databaseSchema.length === 0 ? (
              <div className="text-center py-8">
                <i className="fas fa-database text-4xl text-gray-400 mb-2"></i>
                <p className="text-gray-600">Nu s-au găsit coloane în schema bazei de date.</p>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden md:block">
                  <table className="w-full divide-y divide-gray-200 table-fixed">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/4">
                          Nume coloană
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/6">
                          Tip date
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/12">
                          Null
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/4">
                          Default
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/12">
                          Max
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/12">
                          #
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {databaseSchema.map((column, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-3 py-2 whitespace-nowrap">
                            <code className="text-xs font-mono text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                              {column.columnName}
                            </code>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">
                            <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-xs">
                              {column.dataType}
                            </span>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-xs">
                            {column.isNullable ? (
                              <span className="text-green-600">✓</span>
                            ) : (
                              <span className="text-red-500">✗</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-500 truncate max-w-[150px]" title={column.defaultValue || ''}>
                            {column.defaultValue ? (
                              <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">
                                {column.defaultValue.length > 20 ? column.defaultValue.substring(0, 20) + '...' : column.defaultValue}
                              </code>
                            ) : (
                              <span className="text-gray-300">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-500">
                            {column.maxLength || '-'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-400">
                            {column.position}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-3">
                  {databaseSchema.map((column, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4 bg-white">
                      <div className="flex items-start justify-between mb-3">
                        <code className="text-sm font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded font-semibold">
                          {column.columnName}
                        </code>
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs font-medium">
                          {column.dataType}
                        </span>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Nullable:</span>
                          {column.isNullable ? (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                              <i className="fas fa-check mr-1"></i>
                              Da
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                              <i className="fas fa-times mr-1"></i>
                              Nu
                            </span>
                          )}
                        </div>
                        
                        {column.defaultValue && (
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Valoare implicită:</span>
                            <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                              {column.defaultValue}
                            </code>
                          </div>
                        )}
                        
                        {column.maxLength && (
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Lungime maximă:</span>
                            <span className="text-gray-900 font-medium">{column.maxLength}</span>
                          </div>
                        )}
                        
                        {column.numericPrecision && (
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Precizie:</span>
                            <span className="text-gray-900 font-medium">{column.numericPrecision}</span>
                          </div>
                        )}
                        
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Poziție:</span>
                          <span className="text-gray-900 font-medium">{column.position}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary */}
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <i className="fas fa-info-circle mr-2"></i>
                    <strong>Total: {databaseSchema.length} coloane</strong> în tabela <code className="bg-blue-100 px-1.5 py-0.5 rounded">__{selectedEntity}</code>
                  </p>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </StandardCard>
  );

  return (
    <AdminLayout 
      title="Gestionare câmpuri formulare" 
      subtitle="Configurează câmpurile din formularele aplicației"
    >
      <div className="space-y-4 sm:space-y-6 max-w-full overflow-hidden">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}

        {/* Entity Selection - Mobile Responsive */}
        <StandardCard>
          <div className="p-4 md:p-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Selectează entitatea</h3>
              
              {/* Mobile: Dropdown */}
              <div className="md:hidden">
                <select
                  value={selectedEntity}
                  onChange={(e) => setSelectedEntity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {entityTypes.map(entity => (
                    <option key={entity.value} value={entity.value}>
                      {entity.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Desktop: Buttons */}
              <div className="hidden md:flex gap-2">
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
            
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mt-4 gap-4">
              <p className="text-sm text-gray-600">
                Configurează câmpurile pentru: <strong className="text-gray-900">{entityTypes.find(e => e.value === selectedEntity)?.label}</strong>
              </p>
              <StandardButton
                variant="primary"
                onClick={() => setShowAddForm(true)}
                disabled={loading}
                className="w-full sm:w-auto"
              >
                <i className="fas fa-plus mr-2"></i>
                Adaugă câmp
              </StandardButton>
            </div>
          </div>
        </StandardCard>

        {/* Add Field Form */}
        {showAddForm && <AddFieldForm />}

        {/* Fields Table - Desktop & Mobile Responsive */}
        <StandardCard>
          <div className="p-4 md:p-6 text-left">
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
              <>
                {/* Desktop Table View */}
                <div className="hidden md:block !text-left">
                  <table className="w-full divide-y divide-gray-200 table-fixed">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 !text-left text-xs font-medium text-gray-500 uppercase w-1/4">
                          Etichetă
                        </th>
                        <th className="px-3 py-2 !text-left text-xs font-medium text-gray-500 uppercase w-1/5">
                          ID câmp
                        </th>
                        <th className="px-3 py-2 !text-left text-xs font-medium text-gray-500 uppercase w-1/6">
                          Tip
                        </th>
                        <th className="px-3 py-2 !text-left text-xs font-medium text-gray-500 uppercase w-1/6">
                          Stare
                        </th>
                        <th className="px-2 py-2 text-right text-xs font-medium text-gray-500 uppercase w-1/5">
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

                {/* Mobile Card View */}
                <div className="md:hidden space-y-4">
                  {formFields.map((field) => (
                    <div key={field.id} className={`border rounded-lg p-4 ${field.is_active ? 'border-gray-200' : 'border-gray-300 bg-gray-50'}`}>
                      {/* Field Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            {editingField === field.id ? (
                              <input
                                type="text"
                                value={editFieldData.label}
                                onChange={(e) => setEditFieldData(prev => ({...prev, label: e.target.value}))}
                                className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                disabled={loading}
                                placeholder="Etichetă câmp"
                              />
                            ) : (
                              <span className={`font-medium ${field.is_active ? 'text-gray-900' : 'text-gray-500 line-through'}`}>
                                {field.display_name || field.label}
                              </span>
                            )}
                            {field.is_required && <span className="text-red-500 text-xs">*</span>}
                          </div>
                          
                          {/* Field ID */}
                          <div className="text-sm text-gray-500 mt-1">
                            {editingField === field.id ? (
                              <div className="flex items-center space-x-2">
                                <span>ID:</span>
                                <input
                                  type="text"
                                  value={editFieldData.field_id}
                                  onChange={(e) => setEditFieldData(prev => ({...prev, field_id: e.target.value}))}
                                  className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                  disabled={loading}
                                  placeholder="ID câmp"
                                />
                              </div>
                            ) : (
                              <span>ID: {field.field_id}</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-end space-y-1">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            field.custom 
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {field.custom ? 'Personalizat' : 'Sistem'}
                          </span>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            field.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {field.is_active ? 'Activ' : 'Inactiv'}
                          </span>
                        </div>
                      </div>

                      {/* Field Details */}
                      <div className="space-y-2 mb-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Tip:</span>
                          {editingField === field.id ? (
                            <select
                              value={editFieldData.field_type}
                              onChange={(e) => setEditFieldData(prev => ({...prev, field_type: e.target.value}))}
                              className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                              disabled={loading}
                            >
                              {fieldTypes.map(type => (
                                <option key={type.value} value={type.value}>
                                  {type.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-gray-900 font-medium">
                              {fieldTypes.find(t => t.value === field.field_type)?.label || field.field_type}
                            </span>
                          )}
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Ordine:</span>
                          <span className="text-gray-900 font-medium">
                            {field.field_order || field.display_order || '-'}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap gap-2">
                        {editingField === field.id ? (
                          <>
                            <button
                              onClick={() => handleSaveField(field.id)}
                              className="flex-1 px-3 py-2 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                              disabled={loading}
                            >
                              <i className="fas fa-check mr-1"></i>
                              Salvează
                            </button>
                            <button
                              onClick={handleCancelEditField}
                              className="flex-1 px-3 py-2 text-xs bg-gray-100 text-gray-800 rounded hover:bg-gray-200 transition-colors"
                              disabled={loading}
                            >
                              <i className="fas fa-times mr-1"></i>
                              Anulează
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStartEditField(field)}
                              className="flex-1 px-3 py-2 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors"
                              disabled={loading}
                            >
                              <i className="fas fa-edit mr-1"></i>
                              Editează
                            </button>
                            
                            <button
                              onClick={() => handleToggleActive(field.id, field.is_active)}
                              className={`flex-1 px-3 py-2 text-xs rounded transition-colors ${
                                field.is_active 
                                  ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                  : 'bg-green-100 text-green-800 hover:bg-green-200'
                              }`}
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
                            
                            {field.custom && (
                              <button
                                onClick={() => handleDeleteField(field.id)}
                                className="flex-1 px-3 py-2 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200 transition-colors"
                                disabled={loading}
                              >
                                <i className="fas fa-trash mr-1"></i>
                                Șterge permanent
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </StandardCard>

        {/* Database Schema Section - Shows ALL database columns */}
        <DatabaseSchemaSection />
      </div>
    </AdminLayout>
  );
};

export default FormFieldsManagement;
