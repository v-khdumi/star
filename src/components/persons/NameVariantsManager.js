// NameVariantsManager - Component for managing person name variants
import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { StandardButton } from '../common';

const NameVariantsManager = ({ personId, onVariantsChange }) => {
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [newVariant, setNewVariant] = useState({ first_name: '', last_name: '', rank: 1 });
  const [showAddForm, setShowAddForm] = useState(false);

  const loadVariants = useCallback(async () => {
    if (!personId) return;
    try {
      setLoading(true);
      const response = await apiClient.get(`/persons/${personId}/variants`);
      if (response.data.success) {
        setVariants(response.data.data || []);
        if (onVariantsChange) {
          onVariantsChange(response.data.data || []);
        }
      }
    } catch (err) {
      console.error('Error loading variants:', err);
      setError('Eroare la încărcarea variantelor de nume');
    } finally {
      setLoading(false);
    }
  }, [personId, onVariantsChange]);

  // Load variants on mount
  useEffect(() => {
    loadVariants();
  }, [loadVariants]);

  const handleAdd = async () => {
    if (!newVariant.first_name && !newVariant.last_name) {
      setError('Introduceți cel puțin prenumele sau numele');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await apiClient.post(`/persons/${personId}/variants`, newVariant);
      if (response.data.success) {
        await loadVariants();
        setNewVariant({ first_name: '', last_name: '', rank: variants.length + 1 });
        setShowAddForm(false);
      }
    } catch (err) {
      console.error('Error adding variant:', err);
      setError(err.response?.data?.error || 'Eroare la adăugarea variantei');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (variantId, updatedData) => {
    try {
      setLoading(true);
      setError('');
      const response = await apiClient.put(`/persons/${personId}/variants/${variantId}`, updatedData);
      if (response.data.success) {
        await loadVariants();
        setEditingId(null);
      }
    } catch (err) {
      console.error('Error updating variant:', err);
      setError(err.response?.data?.error || 'Eroare la actualizarea variantei');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (variantId) => {
    if (!window.confirm('Sigur doriți să ștergeți această variantă de nume?')) {
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await apiClient.delete(`/persons/${personId}/variants/${variantId}`);
      if (response.data.success) {
        await loadVariants();
      }
    } catch (err) {
      console.error('Error deleting variant:', err);
      setError(err.response?.data?.error || 'Eroare la ștergerea variantei');
    } finally {
      setLoading(false);
    }
  };

  if (!personId) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
        <i className="fas fa-info-circle mr-2"></i>
        Variante de nume vor fi disponibile după salvarea persoanei.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-gray-900">Variante de nume</h4>
          <p className="text-xs text-gray-600 mt-1">
            Adăugați variante alternative ale numelui (pseudonime, nume de scenă, etc.)
          </p>
        </div>
        {!showAddForm && (
          <StandardButton
            onClick={() => setShowAddForm(true)}
            size="sm"
            variant="secondary"
            icon="fas fa-plus"
          >
            Adaugă variantă
          </StandardButton>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
          <i className="fas fa-exclamation-circle mr-2"></i>
          {error}
        </div>
      )}

      {/* Add form */}
      {showAddForm && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Prenume variantă
              </label>
              <input
                type="text"
                value={newVariant.first_name}
                onChange={(e) => setNewVariant({ ...newVariant, first_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-primary-500"
                placeholder="ex: Ionică"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Nume variantă
              </label>
              <input
                type="text"
                value={newVariant.last_name}
                onChange={(e) => setNewVariant({ ...newVariant, last_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-primary-500"
                placeholder="ex: Popi"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Prioritate
              </label>
              <input
                type="number"
                value={newVariant.rank}
                onChange={(e) => setNewVariant({ ...newVariant, rank: parseInt(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-primary-500"
                min="1"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <StandardButton
              onClick={handleAdd}
              disabled={loading}
              size="sm"
              variant="primary"
            >
              <i className="fas fa-save mr-1"></i>
              Salvează
            </StandardButton>
            <StandardButton
              onClick={() => {
                setShowAddForm(false);
                setNewVariant({ first_name: '', last_name: '', rank: variants.length + 1 });
                setError('');
              }}
              size="sm"
              variant="secondary"
            >
              Anulează
            </StandardButton>
          </div>
        </div>
      )}

      {/* Variants list */}
      {variants.length > 0 ? (
        <div className="space-y-2">
          {variants.map((variant) => (
            <div
              key={variant.id}
              className="bg-white border border-gray-200 rounded-lg p-3 flex items-center justify-between"
            >
              {editingId === variant.id ? (
                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    defaultValue={variant.first_name}
                    onChange={(e) => variant.first_name = e.target.value}
                    className="px-2 py-1 text-sm border border-gray-300 rounded"
                    placeholder="Prenume"
                  />
                  <input
                    type="text"
                    defaultValue={variant.last_name}
                    onChange={(e) => variant.last_name = e.target.value}
                    className="px-2 py-1 text-sm border border-gray-300 rounded"
                    placeholder="Nume"
                  />
                  <input
                    type="number"
                    defaultValue={variant.rank}
                    onChange={(e) => variant.rank = parseInt(e.target.value)}
                    className="px-2 py-1 text-sm border border-gray-300 rounded"
                    min="1"
                  />
                </div>
              ) : (
                <div className="flex-1">
                  <span className="text-sm font-medium text-gray-900">
                    {variant.first_name} {variant.last_name}
                  </span>
                  <span className="ml-2 text-xs text-gray-500">
                    (prioritate: {variant.rank})
                  </span>
                </div>
              )}
              <div className="flex gap-1 ml-3">
                {editingId === variant.id ? (
                  <>
                    <button
                      onClick={() => handleUpdate(variant.id, variant)}
                      className="px-2 py-1 text-xs text-green-600 hover:text-green-700"
                      disabled={loading}
                    >
                      <i className="fas fa-check"></i>
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="px-2 py-1 text-xs text-gray-600 hover:text-gray-700"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setEditingId(variant.id)}
                      className="px-2 py-1 text-xs text-blue-600 hover:text-blue-700"
                      disabled={loading}
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button
                      onClick={() => handleDelete(variant.id)}
                      className="px-2 py-1 text-xs text-red-600 hover:text-red-700"
                      disabled={loading}
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-4 text-sm text-gray-500">
          <i className="fas fa-info-circle mr-2"></i>
          Nu există variante de nume adăugate
        </div>
      )}
    </div>
  );
};

export default NameVariantsManager;
