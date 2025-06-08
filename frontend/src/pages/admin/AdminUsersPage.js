import React, { useEffect, useState } from 'react';
import apiClient from '../../services/apiClient';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import {
  StandardCard,
  StandardButton,
  StandardTable,
  StandardPagination,
  StandardAlert,
  StandardInput,
  StandardModal,
  StandardForm
} from '../../components/common';

const PAGE_SIZE = 10;

const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [filters, setFilters] = useState({ email: '', name: '' });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);  
  
  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE
      };
      
      // Only add filters if they have values
      if (filters.email && filters.email.trim() !== '') {
        params.email = filters.email.trim();
      }
      
      if (filters.name && filters.name.trim() !== '') {
        params.name = filters.name.trim();
      }      

      const res = await apiClient.get('/api/users', { params });
      
      if (res.data && Array.isArray(res.data.users)) {
        setUsers(res.data.users);
        setTotal(res.data.pagination?.total || 0);
        setPages(res.data.pagination?.pages || 1);
      } else {
        console.warn('Unexpected API response format:', res.data);
        setUsers([]);
        setTotal(0);
        setPages(1);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      const errorMessage = err.response?.data?.message || 'Eroare la încărcarea utilizatorilor. Vă rugăm încercați din nou.';
      setError(errorMessage);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line
  }, [filters, page]);

  const handleAdd = () => {
    setEditUser(null);
    setShowForm(true);
  };

  const handleEdit = (user) => {
    setEditUser(user);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur doriți să ștergeți acest utilizator?')) return;
    
    try {
      await apiClient.delete(`/api/users/${id}`);
      setSuccess('Utilizatorul a fost șters cu succes.');
      fetchUsers();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Eroare la ștergerea utilizatorului.';
      setError(errorMessage);
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };

  const handleFormSubmit = async (data) => {
    try {
      if (editUser) {
        await apiClient.put(`/api/users/${editUser.id}`, data);
        setSuccess('Utilizatorul a fost actualizat cu succes.');
      } else {
        await apiClient.post('/api/users', data);
        setSuccess('Utilizatorul a fost adăugat cu succes.');
      }
      setShowForm(false);
      fetchUsers();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Eroare la salvarea utilizatorului.';
      setError(errorMessage);
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };

  const handleFilterChange = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleResetFilters = () => {
    setFilters({ email: '', name: '' });
    setPage(1);
  };

  const getRoleName = (role) => {
    const roles = {
      'admin': 'Administrator',
      'moderator': 'Moderator',
      'contributor': 'Contributor',
      'user': 'Utilizator'
    };
    return roles[role] || role;
  };
  const breadcrumbs = [
    { label: 'Admin', to: '/admin' },
    { label: 'Utilizatori' },
  ];

  return (
    <StandardPageLayout
      title="Administrare utilizatori" 
      subtitle={`Gestionează datele pentru ${total} utilizatori`}
      icon="fas fa-users"
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          size="sm"
          icon="fas fa-plus"
        >
          Adaugă utilizator
        </StandardButton>
      }
    >
      <div className="max-w-6xl mx-auto">
        {/* Sticky filter bar */}
        <StandardCard className="sticky top-0 z-20 mb-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1">
              <StandardInput
                name="email"
                value={filters.email}
                onChange={handleFilterChange}
                placeholder="Caută după email..."
                icon="fas fa-envelope"
              />
            </div>
            
            <div className="flex-1">
              <StandardInput
                name="name"
                value={filters.name}
                onChange={handleFilterChange}
                placeholder="Caută după nume..."
                icon="fas fa-user"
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
          {/* Status and pagination controls */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm text-gray-500">
              <span className="font-semibold">{total}</span> rezultate, pagina <span className="font-semibold">{page}</span> din <span className="font-semibold">{pages}</span>
            </div>
            
            <div className="flex space-x-2">
              <StandardButton
                variant="ghost"
                size="xs"
                disabled={page === 1}
                onClick={() => setPage(Math.max(1, page - 1))}
                icon="fas fa-chevron-left"
                className="rounded-full"
              />
              <StandardButton
                variant="ghost"
                size="xs"
                disabled={page === pages}
                onClick={() => setPage(Math.min(pages, page + 1))}
                icon="fas fa-chevron-right"
                className="rounded-full"
              />
            </div>
          </div>
          
          {/* Success and error messages */}
          {success && (
            <StandardAlert 
              type="success" 
              dismissible 
              onDismiss={() => setSuccess('')}
              className="mb-4"
            >
              {success}
            </StandardAlert>
          )}
          
          {error && (
            <StandardAlert 
              type="error" 
              dismissible 
              onDismiss={() => setError(null)}
              className="mb-4"
            >
              {error}
            </StandardAlert>
          )}
          
          {/* Users Table */}
          <StandardTable
            columns={[
              {
                key: 'name',
                header: 'Nume',
                sortable: true,
                cellClassName: 'font-semibold text-gray-800'
              },
              {
                key: 'email',
                header: 'Email',
                sortable: true
              },
              {
                key: 'role',
                header: 'Rol',
                render: (role) => getRoleName(role)
              },
              {
                key: 'actions',
                header: '',
                render: (_, user) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(user); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(user.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={users}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există utilizatori de afișat. Adaugă un utilizator folosind butonul de mai sus."
          />
          
          {/* Pagination */}
          {pages > 1 && (
            <div className="mt-4">
              <StandardPagination
                currentPage={page}
                totalPages={pages}
                onPageChange={setPage}
                totalItems={total}
                itemsPerPage={PAGE_SIZE}
              />
            </div>
          )}
        </StandardCard>
        
        {/* Form Modal */}
        {showForm && (
          <StandardModal
            isOpen={showForm}
            onClose={() => setShowForm(false)}
            title={editUser ? 'Editează utilizator' : 'Adaugă utilizator nou'}
            size="md"
          >
            <StandardForm
              onSubmit={handleFormSubmit}
              loading={loading}
              actions={
                <>
                  <StandardButton
                    variant="outline"
                    onClick={() => setShowForm(false)}
                  >
                    Anulează
                  </StandardButton>
                  <StandardButton
                    variant="primary"
                    type="submit"
                  >
                    {editUser ? 'Salvează' : 'Adaugă'}
                  </StandardButton>
                </>
              }
            >
              <StandardInput
                label="Nume"
                name="name"
                required
                defaultValue={editUser?.name || ''}
              />
              
              <StandardInput
                label="Email"
                name="email"
                type="email"
                required
                defaultValue={editUser?.email || ''}
              />
              
              <StandardInput
                label="Parola"
                name="password"
                type="password"
                required={!editUser}
                helpText={editUser ? 'Lăsați gol pentru a păstra parola actuală' : ''}
              />
              
              <StandardInput
                label="Rol"
                name="role"
                type="select"
                required
                defaultValue={editUser?.role || 'user'}
                options={[
                  { value: 'admin', label: 'Administrator' },
                  { value: 'moderator', label: 'Moderator' },
                  { value: 'contributor', label: 'Contributor' },
                  { value: 'user', label: 'Utilizator' }
                ]}
              />
            </StandardForm>
          </StandardModal>        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminUsersPage;
