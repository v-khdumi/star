import React, { useState, useEffect } from 'react';
import apiClient from '../../services/apiClient';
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

const AdminProductionGenresPage = () => {
  const { user } = useAuth();
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingGenre, setEditingGenre] = useState(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    nameEn: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });

  const fetchGenres = async (page = 1, search = '') => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.get('/api/production-genres', {
        params: {
          page,
          limit: pagination.limit,
          search,
          sortBy: 'name',
          sortOrder: 'ASC'
        }
      });
      setGenres(response.data.genres || []);
      setPagination(response.data.pagination || { page: 1, limit: 20, total: 0, pages: 0 });
    } catch (err) {
      setError('Eroare la încărcarea genurilor de spectacole');
      console.error('Error fetching production genres:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGenres(pagination.page, searchQuery);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchGenres(1, searchQuery);
  };

  const handlePageChange = (newPage) => {
    fetchGenres(newPage, searchQuery);
  };

  const openModal = (genre = null) => {
    setEditingGenre(genre);
    setFormData({
      code: genre?.code || '',
      name: genre?.name || '',
      nameEn: genre?.nameEn || ''
    });
    setFormErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingGenre(null);
    setFormData({ code: '', name: '', nameEn: '' });
    setFormErrors({});
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error for this field
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.name.trim()) {
      errors.name = 'Numele genului este obligatoriu';
    }

    if (formData.code && !/^[A-Z_]+$/.test(formData.code)) {
      errors.code = 'Codul trebuie să conțină doar litere mari și underscore';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const genreData = {
        code: formData.code.trim() || null,
        name: formData.name.trim(),
        nameEn: formData.nameEn.trim() || null
      };

      if (editingGenre) {
        await apiClient.put(`/api/production-genres/${editingGenre.id}`, genreData);
      } else {
        await apiClient.post('/api/production-genres', genreData);
      }

      closeModal();
      fetchGenres(pagination.page, searchQuery);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Eroare la salvarea genului';
      setFormErrors({ submit: errorMessage });
      console.error('Error saving production genre:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (genre) => {
    if (!window.confirm(`Sigur doriți să ștergeți genul "${genre.name}"?`)) return;

    try {
      await apiClient.delete(`/api/production-genres/${genre.id}`);
      fetchGenres(pagination.page, searchQuery);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Eroare la ștergerea genului';
      setError(errorMessage);
      console.error('Error deleting production genre:', err);
    }
  };

  const breadcrumbs = [
    { label: 'Admin', to: '/admin' },
    { label: 'Genuri spectacole' },
  ];

  if (loading && genres.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] py-6 md:py-10">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title={<span className="text-lg md:text-xl font-bold text-gray-900">Administrare genuri spectacole</span>}
          subtitle={<span className="text-sm text-gray-500">Gestionează genurile pentru <b>{pagination.total}</b> genuri</span>}
          breadcrumbs={breadcrumbs}
          icon="fas fa-tags"
          className="mb-2 md:mb-4"
          actions={
            user?.role === 'admin' && (
              <Button
                variant="primary"
                size="sm"
                icon="fas fa-plus"
                onClick={() => openModal()}
                className="rounded-full"
              >
                Adaugă gen
              </Button>
            )
          }
        />

        {/* Search and Filter Bar */}
        <div className="bg-white/80 backdrop-blur border-b border-gray-100 shadow-sm mb-4 rounded-2xl p-4">
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Căutare după nume sau cod..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <Button type="submit" variant="primary" icon="fas fa-search" className="rounded-lg">
              Căutare
            </Button>
          </form>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Genres Table */}
        <div className="bg-white rounded-2xl shadow-card border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cod</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nume</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nume (EN)</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Creat de</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data creării</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acțiuni</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {genres.map((genre) => (
                  <tr key={genre.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">
                      {genre.code || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {genre.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {genre.nameEn || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {genre.createdByUsername || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {genre.createdAt ? new Date(genre.createdAt).toLocaleDateString('ro-RO') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        {(user?.role === 'admin' || user?.role === 'moderator') && (
                          <Button
                            variant="ghost"
                            size="xs"
                            icon="fas fa-edit"
                            onClick={() => openModal(genre)}
                            className="text-primary-600 hover:text-primary-700"
                          >
                            Editează
                          </Button>
                        )}
                        {user?.role === 'admin' && (
                          <Button
                            variant="ghost"
                            size="xs"
                            icon="fas fa-trash"
                            onClick={() => handleDelete(genre)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Șterge
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Pagina {pagination.page} din {pagination.pages} (total: {pagination.total} genuri)
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    Următor
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Add/Edit Modal */}
        <Modal
          isOpen={showModal}
          onClose={closeModal}
          title={editingGenre ? 'Editează genul' : 'Adaugă gen nou'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cod (opțional)
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="ex: DRAMA, COMEDY"
              />
              {formErrors.code && (
                <p className="mt-1 text-sm text-red-600">{formErrors.code}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nume *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="ex: Dramă"
                required
              />
              {formErrors.name && (
                <p className="mt-1 text-sm text-red-600">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nume (EN) (opțional)
              </label>
              <input
                type="text"
                name="nameEn"
                value={formData.nameEn}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="ex: Drama"
              />
            </div>

            {formErrors.submit && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {formErrors.submit}
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <Button
                type="button"
                variant="ghost"
                onClick={closeModal}
                disabled={submitting}
              >
                Anulează
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                icon={submitting ? "fas fa-spinner fa-spin" : "fas fa-save"}
              >
                {submitting ? 'Se salvează...' : 'Salvează'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default AdminProductionGenresPage;
