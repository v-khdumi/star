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
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingGenre, setEditingGenre] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    nameEn: ''
  });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchGenres();
  }, [currentPage, searchTerm]);

  const fetchGenres = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: currentPage,
        limit: 10,
        search: searchTerm
      });
      
      const response = await apiClient.get(`/production-genres?${queryParams}`);
      setGenres(response.data.genres || response.data);
      setTotalPages(response.data.totalPages || Math.ceil((response.data.length || 0) / 10));
    } catch (err) {
      setError('Failed to load production genres: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.name.trim()) {
      errors.name = 'Numele genului este obligatoriu';
    }
    
    if (!formData.code.trim()) {
      errors.code = 'Codul genului este obligatoriu';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      if (editingGenre) {
        await apiClient.put(`/production-genres/${editingGenre.id}`, formData);
        setSuccess('Genul a fost actualizat cu succes');
      } else {
        await apiClient.post('/production-genres', formData);
        setSuccess('Genul a fost adăugat cu succes');
      }
      setShowForm(false);
      setEditingGenre(null);
      setFormData({ code: '', name: '', nameEn: '' });
      setFormErrors({});
      fetchGenres();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleEdit = (genre) => {
    setEditingGenre(genre);
    setFormData({
      code: genre.code || '',
      name: genre.name || '',
      nameEn: genre.nameEn || ''
    });
    setFormErrors({});
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur vrei să ștergi acest gen?')) {
      return;
    }
    
    try {
      await apiClient.delete(`/production-genres/${id}`);
      setSuccess('Genul a fost șters cu succes');
      fetchGenres();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleAdd = () => {
    setEditingGenre(null);
    setFormData({ code: '', name: '', nameEn: '' });
    setFormErrors({});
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
    { label: 'Genuri spectacole' },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Administrare genuri spectacole"
      subtitle={`Gestionează genurile de spectacole disponibile`}
      icon="fas fa-masks-theater"
      breadcrumbs={breadcrumbs}
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          icon="fas fa-plus"
        >
          Adaugă gen spectacol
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
                key: 'code',
                header: 'Cod',
                render: (_, genre) => (
                  <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
                    {genre.code}
                  </span>
                )
              },
              {
                key: 'name',
                header: 'Nume (RO)',
                render: (_, genre) => (
                  <div className="font-medium text-gray-900">
                    {genre.name}
                  </div>
                )
              },
              {
                key: 'nameEn',
                header: 'Nume (EN)',
                render: (_, genre) => (
                  <div className="text-sm text-gray-600">
                    {genre.nameEn || '-'}
                  </div>
                )
              },
              {
                key: 'actions',
                header: '',
                render: (_, genre) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(genre); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(genre.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={genres}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există genuri de spectacole de afișat. Adaugă un gen folosind butonul de mai sus."
          />
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4">
              <StandardPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={genres.length}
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
            title={editingGenre ? 'Editează genul de spectacol' : 'Adaugă gen de spectacol nou'}
            size="md"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <StandardInput
                label="Cod gen"
                name="code"
                value={formData.code}
                onChange={(e) => setFormData({...formData, code: e.target.value})}
                placeholder="DRAMA, COMEDIE, etc."
                required
                error={formErrors.code}
              />
              
              <StandardInput
                label="Nume (Română)"
                name="name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Dramă, Comedie, etc."
                required
                error={formErrors.name}
              />
              
              <StandardInput
                label="Nume (Engleză)"
                name="nameEn"
                value={formData.nameEn}
                onChange={(e) => setFormData({...formData, nameEn: e.target.value})}
                placeholder="Drama, Comedy, etc."
              />
              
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
                  {editingGenre ? 'Actualizează' : 'Adaugă'}
                </StandardButton>
              </div>
            </form>
          </StandardModal>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminProductionGenresPage;
