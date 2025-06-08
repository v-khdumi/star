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

const AdminProductionTypesPage = () => {
  const { user } = useAuth();
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true
  });

  useEffect(() => {
    fetchTypes();
  }, [currentPage, searchTerm]);

  const fetchTypes = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams({
        page: currentPage,
        limit: 10,
        search: searchTerm
      });
      
      const response = await fetch(`/api/production-types?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch production types');
      }
      
      const data = await response.json();
      setTypes(data.types || data);
      setTotalPages(data.totalPages || Math.ceil((data.length || 0) / 10));
    } catch (err) {
      setError('Failed to load production types: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingType 
        ? `/api/production-types/${editingType.id}` 
        : '/api/production-types';
      
      const method = editingType ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to save production type');
      }
      
      setSuccess(editingType 
        ? 'Tipul de spectacol a fost actualizat cu succes' 
        : 'Tipul de spectacol a fost adăugat cu succes'
      );
      setShowForm(false);
      setEditingType(null);
      setFormData({ name: '', description: '', isActive: true });
      fetchTypes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (type) => {
    setEditingType(type);
    setFormData({
      name: type.name,
      description: type.description || '',
      isActive: type.isActive
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur vrei să ștergi acest tip de spectacol?')) {
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/production-types/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete production type');
      }
      
      setSuccess('Tipul de spectacol a fost șters cu succes');
      fetchTypes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdd = () => {
    setEditingType(null);
    setFormData({ name: '', description: '', isActive: true });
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
    { label: 'Tipuri spectacole' },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Administrare tipuri spectacole"
      subtitle={`Gestionează tipurile de spectacole disponibile`}
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          icon="fas fa-plus"
        >
          Adaugă tip spectacol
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
                placeholder="Caută după nume sau descriere..."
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
                header: 'Nume tip',
                render: (_, type) => (
                  <div className="font-medium text-gray-900">
                    {type.name}
                  </div>
                )
              },
              {
                key: 'description',
                header: 'Descriere',
                render: (_, type) => (
                  <div className="text-sm text-gray-600">
                    {type.description || '-'}
                  </div>
                )
              },
              {
                key: 'isActive',
                header: 'Status',
                render: (_, type) => (
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    type.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {type.isActive ? 'Activ' : 'Inactiv'}
                  </span>
                )
              },
              {
                key: 'actions',
                header: '',
                render: (_, type) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(type); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(type.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={types}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există tipuri de spectacole de afișat. Adaugă un tip folosind butonul de mai sus."
          />
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4">
              <StandardPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={types.length}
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
            title={editingType ? 'Editează tipul de spectacol' : 'Adaugă tip de spectacol nou'}
            size="md"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <StandardInput
                label="Nume tip"
                name="name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Drama, Comedie, etc."
                required
              />
              
              <StandardInput
                label="Descriere"
                name="description"
                type="textarea"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Descrierea tipului de spectacol..."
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
                  Tip activ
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
                  {editingType ? 'Actualizează' : 'Adaugă'}
                </StandardButton>
              </div>
            </form>
          </StandardModal>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminProductionTypesPage;
