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

const AdminProductionCategoriesPage = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true
  });

  useEffect(() => {
    fetchCategories();
  }, [currentPage, searchTerm]);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams({
        page: currentPage,
        limit: 10,
        search: searchTerm
      });
      
      const response = await fetch(`/api/production-categories?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch production categories');
      }
      
      const data = await response.json();
      setCategories(data.categories || data);
      setTotalPages(data.totalPages || Math.ceil((data.length || 0) / 10));
    } catch (err) {
      setError('Failed to load production categories: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingCategory 
        ? `/api/production-categories/${editingCategory.id}` 
        : '/api/production-categories';
      
      const method = editingCategory ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to save production category');
      }
      
      setSuccess(editingCategory 
        ? 'Categoria a fost actualizată cu succes' 
        : 'Categoria a fost adăugată cu succes'
      );
      setShowForm(false);
      setEditingCategory(null);
      setFormData({ name: '', description: '', isActive: true });
      fetchCategories();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      isActive: category.isActive
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur vrei să ștergi această categorie?')) {
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/production-categories/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete production category');
      }
      
      setSuccess('Categoria a fost ștearsă cu succes');
      fetchCategories();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdd = () => {
    setEditingCategory(null);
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
    { label: 'Categorii spectacole' },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Administrare categorii spectacole"
      subtitle={`Gestionează categoriile de spectacole disponibile`}
      icon="fas fa-tags"
      breadcrumbs={breadcrumbs}
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          icon="fas fa-plus"
        >
          Adaugă categorie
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
                header: 'Nume categorie',
                render: (_, category) => (
                  <div className="font-medium text-gray-900">
                    {category.name}
                  </div>
                )
              },
              {
                key: 'description',
                header: 'Descriere',
                render: (_, category) => (
                  <div className="text-sm text-gray-600">
                    {category.description || '-'}
                  </div>
                )
              },
              {
                key: 'isActive',
                header: 'Status',
                render: (_, category) => (
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    category.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {category.isActive ? 'Activă' : 'Inactivă'}
                  </span>
                )
              },
              {
                key: 'actions',
                header: '',
                render: (_, category) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(category); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(category.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={categories}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există categorii de spectacole de afișat. Adaugă o categorie folosind butonul de mai sus."
          />
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4">
              <StandardPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={categories.length}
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
            title={editingCategory ? 'Editează categoria de spectacol' : 'Adaugă categorie de spectacol nouă'}
            size="md"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <StandardInput
                label="Nume categorie"
                name="name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Teatru pentru copii, Teatru experimental, etc."
                required
              />
              
              <StandardInput
                label="Descriere"
                name="description"
                type="textarea"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Descrierea categoriei de spectacol..."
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
                  Categorie activă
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
                  {editingCategory ? 'Actualizează' : 'Adaugă'}
                </StandardButton>
              </div>
            </form>
          </StandardModal>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminProductionCategoriesPage;
