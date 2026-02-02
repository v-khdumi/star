import React, { useState, useEffect } from 'react';
import { StandardButton, StandardCard } from '../common';
import FormInput from '../form/FormInput';
import apiClient from '../../services/apiClient';

const ProductionBibliographyTab = ({ 
  productionId,
  readOnlyMode = false
}) => {
  const [bibliography, setBibliography] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    article_title: '',
    publication_title: '',
    author: '',
    publication_year: '',
    publication_date: '',
    url: '',
    notes: '',
    rank: 1
  });  const loadBibliography = async () => {
    if (!productionId) return;
    
    setLoading(true);
    try {
      const response = await apiClient.get(`/productions/${productionId}/bibliography`);
      if (response.data.success) {
        setBibliography(response.data.bibliography || []);
      }
    } catch (error) {
      console.error('Error loading bibliography:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load bibliography entries
  useEffect(() => {
    if (productionId) {
      loadBibliography();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productionId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAdd = async () => {
    if (!productionId) {
      alert('Salvați mai întâi spectacolul pentru a adăuga bibliografie.');
      return;
    }

    if (!formData.article_title && !formData.publication_title) {
      alert('Introduceți cel puțin titlul articolului sau publicației.');
      return;
    }

    setSaving(true);
    try {
      const response = await apiClient.post(`/productions/${productionId}/bibliography`, formData);
      if (response.data.success) {
        await loadBibliography();
        resetForm();
        setShowAddForm(false);
      }
    } catch (error) {
      console.error('Error adding bibliography:', error);
      alert('Eroare la adăugare bibliografie.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (id) => {
    setSaving(true);
    try {
      const response = await apiClient.put(`/bibliography/${id}`, formData);
      if (response.data.success) {
        await loadBibliography();
        resetForm();
        setEditingId(null);
      }
    } catch (error) {
      console.error('Error updating bibliography:', error);
      alert('Eroare la actualizare bibliografie.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Ștergeți această intrare din bibliografie?')) {
      return;
    }

    try {
      await apiClient.delete(`/bibliography/${id}`);
      await loadBibliography();
    } catch (error) {
      console.error('Error deleting bibliography:', error);
      alert('Eroare la ștergere bibliografie.');
    }
  };

  const startEdit = (entry) => {
    setEditingId(entry.id);
    setFormData({
      article_title: entry.article_title || '',
      publication_title: entry.publication_title || '',
      author: entry.author || '',
      publication_year: entry.publication_year || '',
      publication_date: entry.publication_date || '',
      url: entry.url || '',
      notes: entry.notes || '',
      rank: entry.rank || 1
    });
    setShowAddForm(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      article_title: '',
      publication_title: '',
      author: '',
      publication_year: '',
      publication_date: '',
      url: '',
      notes: '',
      rank: 1
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <i className="fas fa-spinner fa-spin text-3xl text-indigo-500"></i>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            <i className="fas fa-book-open mr-2 text-indigo-500"></i>
            Bibliografie
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Articole, recenzii și referințe despre acest spectacol
          </p>
        </div>
        {!readOnlyMode && productionId && (
          <StandardButton
            onClick={() => {
              setShowAddForm(!showAddForm);
              setEditingId(null);
              resetForm();
            }}
            variant="primary"
            size="sm"
          >
            <i className="fas fa-plus mr-2"></i>
            Adaugă intrare
          </StandardButton>
        )}
      </div>

      {/* Add/Edit Form */}
      {(showAddForm || editingId) && !readOnlyMode && (
        <StandardCard>
          <h4 className="text-md font-semibold text-gray-800 mb-4">
            {editingId ? 'Editare intrare' : 'Adăugare intrare nouă'}
          </h4>
          <div className="space-y-4">
            <FormInput
              label="Titlu articol / recenzie *"
              name="article_title"
              value={formData.article_title}
              onChange={handleInputChange}
              placeholder="Titlul articolului sau recenziei"
            />
            
            <FormInput
              label="Titlu publicație *"
              name="publication_title"
              value={formData.publication_title}
              onChange={handleInputChange}
              placeholder="Numele revistei, ziarului sau publicației"
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                label="Autor"
                name="author"
                value={formData.author}
                onChange={handleInputChange}
                placeholder="Autorul articolului"
              />
              
              <FormInput
                label="An publicare"
                name="publication_year"
                type="number"
                value={formData.publication_year}
                onChange={handleInputChange}
                placeholder="2024"
              />
            </div>

            <FormInput
              label="Dată publicare (opțional)"
              name="publication_date"
              value={formData.publication_date}
              onChange={handleInputChange}
              placeholder="15 martie 2024"
            />
            
            <FormInput
              label="Link / URL"
              name="url"
              value={formData.url}
              onChange={handleInputChange}
              placeholder="https://..."
            />
            
            <FormInput
              label="Note"
              name="notes"
              type="textarea"
              value={formData.notes}
              onChange={handleInputChange}
              placeholder="Note suplimentare despre această referință"
              textareaRows={3}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <StandardButton
                onClick={editingId ? cancelEdit : () => setShowAddForm(false)}
                variant="secondary"
                size="sm"
                disabled={saving}
              >
                Anulează
              </StandardButton>
              <StandardButton
                onClick={editingId ? () => handleUpdate(editingId) : handleAdd}
                variant="primary"
                size="sm"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Se salvează...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save mr-2"></i>
                    {editingId ? 'Actualizează' : 'Adaugă'}
                  </>
                )}
              </StandardButton>
            </div>
          </div>
        </StandardCard>
      )}

      {/* Bibliography List */}
      {bibliography.length === 0 ? (
        <StandardCard>
          <div className="text-center py-12">
            <i className="fas fa-book-open text-5xl text-gray-300 mb-4"></i>
            <p className="text-gray-500">
              {!productionId 
                ? 'Salvați spectacolul pentru a adăuga bibliografie'
                : 'Nu există intrări în bibliografie'}
            </p>
          </div>
        </StandardCard>
      ) : (
        <div className="space-y-4">
          {bibliography.map((entry) => (
            <StandardCard key={entry.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <h4 className="font-semibold text-gray-900">
                    {entry.article_title || 'Fără titlu'}
                  </h4>
                  
                  {entry.publication_title && (
                    <p className="text-sm text-gray-600">
                      <i className="fas fa-newspaper mr-2"></i>
                      <span className="font-medium">Publicație:</span> {entry.publication_title}
                    </p>
                  )}
                  
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                    {entry.author && (
                      <span>
                        <i className="fas fa-user mr-1"></i>
                        {entry.author}
                      </span>
                    )}
                    {entry.publication_year && (
                      <span>
                        <i className="fas fa-calendar mr-1"></i>
                        {entry.publication_year}
                      </span>
                    )}
                    {entry.publication_date && (
                      <span>
                        <i className="fas fa-calendar-day mr-1"></i>
                        {entry.publication_date}
                      </span>
                    )}
                  </div>

                  {entry.url && (
                    <a 
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-800"
                    >
                      <i className="fas fa-external-link-alt mr-1"></i>
                      Accesează articolul
                    </a>
                  )}

                  {entry.notes && (
                    <p className="text-sm text-gray-500 italic mt-2">
                      {entry.notes}
                    </p>
                  )}
                </div>

                {!readOnlyMode && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => startEdit(entry)}
                      className="text-indigo-600 hover:text-indigo-800 p-2"
                      title="Editează"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="text-red-600 hover:text-red-800 p-2"
                      title="Șterge"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                )}
              </div>
            </StandardCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductionBibliographyTab;
