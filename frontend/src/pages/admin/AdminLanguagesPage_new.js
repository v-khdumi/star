import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  StandardPageLayout,
  StandardCard,
  StandardButton,
  StandardTable,
  StandardPagination,
  StandardAlert,
  StandardInput,
  StandardModal
} from '../../components/common';

const AdminLanguagesPage = () => {
  const { user } = useAuth();
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingLanguage, setEditingLanguage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    isActive: true
  });

  useEffect(() => {
    fetchLanguages();
  }, [currentPage, searchTerm]);

  const fetchLanguages = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams({
        page: currentPage,
        limit: 10,
        search: searchTerm
      });
      
      const response = await fetch(`/api/languages?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch languages');
      }
      
      const data = await response.json();
      setLanguages(data.languages || data);
      setTotalPages(data.totalPages || Math.ceil((data.length || 0) / 10));
    } catch (err) {
      setError('Failed to load languages: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingLanguage 
        ? `/api/languages/${editingLanguage.id}` 
        : '/api/languages';
      
      const method = editingLanguage ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to save language');
      }
      
      setSuccess(editingLanguage 
        ? 'Language updated successfully' 
        : 'Language created successfully'
      );
      setShowForm(false);
      setEditingLanguage(null);
      setFormData({ name: '', code: '', isActive: true });
      fetchLanguages();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (language) => {
    setEditingLanguage(language);
    setFormData({
      name: language.name,
      code: language.code,
      isActive: language.isActive
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this language?')) {
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/languages/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete language');
      }
      
      setSuccess('Language deleted successfully');
      fetchLanguages();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdd = () => {
    setEditingLanguage(null);
    setFormData({ name: '', code: '', isActive: true });
    setShowForm(true);
  };

  const handleFilterChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setCurrentPage(1);
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Admin', to: '/admin' },
    { label: 'Limbi' },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Administrare limbi"
      subtitle={`Gestionează limbile disponibile în sistem`}
      icon="fas fa-language"
      breadcrumbs={breadcrumbs}
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          icon="fas fa-plus"
        >
          Adaugă limbă
        </StandardButton>
      }
    >
      <div className="max-w-6xl mx-auto">
        {/* Success/Error Messages */}
        {success && (
          <StandardAlert
            variant="success"
            message={success}
            onDismiss={() => setSuccess('')}
            className="mb-4"
          />
        )}
        {error && (
          <StandardAlert
            variant="error"
            message={error}
            onDismiss={() => setError('')}
            className="mb-4"
          />
        )}

        {/* Filter Card */}
        <StandardCard className="sticky top-0 z-20 mb-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1">
              <StandardInput
                name="search"
                value={searchTerm}
                onChange={handleFilterChange}
                placeholder="Caută după nume sau cod..."
                icon="fas fa-search"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <StandardButton
                onClick={handleResetFilters}
                variant="outline"
                size="sm"
                icon="fas fa-undo"
              >
                Resetează
              </StandardButton>
            </div>
          </div>
        </StandardCard>

        {/* Main Content Card */}
        <StandardCard>
          <StandardTable
            columns={[
              {
                key: 'name',
                header: 'Nume limbă',
                render: (_, language) => (
                  <div className="font-medium text-gray-900">
                    {language.name}
                  </div>
                )
              },
              {
                key: 'code',
                header: 'Cod',
                render: (_, language) => (
                  <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
                    {language.code}
                  </span>
                )
              },
              {
                key: 'isActive',
                header: 'Status',
                render: (_, language) => (
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    language.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {language.isActive ? 'Activă' : 'Inactivă'}
                  </span>
                )
              },
              {
                key: 'actions',
                header: '',
                render: (_, language) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(language); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(language.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={languages}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există limbi de afișat. Adaugă o limbă folosind butonul de mai sus."
          />
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4">
              <StandardPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={languages.length}
                itemsPerPage={10}
              />
            </div>
          )}
        </StandardCard>

        {/* Form Modal */}
        {showForm && (
          <StandardModal
            isOpen={showForm}
            onClose={() => setShowForm(false)}
            title={editingLanguage ? 'Editează limba' : 'Adaugă limbă nouă'}
            size="md"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <StandardInput
                label="Nume limbă"
                name="name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Română, Engleză, etc."
                required
              />
              
              <StandardInput
                label="Cod limbă"
                name="code"
                value={formData.code}
                onChange={(e) => setFormData({...formData, code: e.target.value})}
                placeholder="ro, en, fr, etc."
                required
              />
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="isActive" className="ml-2 text-sm text-gray-700">
                  Limbă activă
                </label>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4">
                <StandardButton
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Anulează
                </StandardButton>
                <StandardButton
                  type="submit"
                  variant="primary"
                  icon="fas fa-save"
                >
                  {editingLanguage ? 'Actualizează' : 'Adaugă'}
                </StandardButton>
              </div>
            </form>
          </StandardModal>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminLanguagesPage;
