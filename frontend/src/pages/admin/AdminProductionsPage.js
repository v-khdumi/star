import React, { useEffect, useState } from 'react';
import axios from 'axios';
import ProductionForm from '../../components/productions/ProductionForm';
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

const PAGE_SIZE = 10;

const AdminProductionsPage = () => {
  const [productions, setProductions] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editProduction, setEditProduction] = useState(null);
  const [filters, setFilters] = useState({ title: '', institutionId: '' });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const fetchInstitutions = async () => {
    try {
      const res = await axios.get('/api/institutions');
      setInstitutions(res.data.institutions || []);
    } catch {}
  };

  const fetchProductions = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.title ? { title: filters.title } : {}),
        ...(filters.institutionId ? { institutionId: filters.institutionId } : {})
      };
      const res = await axios.get('/api/productions', { params });
      setProductions(res.data.productions || res.data.productions?.productions || []);
      setTotal(res.data.pagination?.total || 0);
      setPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError('Eroare la încărcarea spectacolelor.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchInstitutions();
  }, []);

  useEffect(() => {
    fetchProductions();
    // eslint-disable-next-line
  }, [filters, page]);

  const handleAdd = () => {
    setEditProduction(null);
    setShowForm(true);
  };

  const handleEdit = (prod) => {
    setEditProduction(prod);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur vrei să ștergi acest spectacol?')) return;
    try {
      await axios.delete(`/api/productions/${id}`);
      setSuccess('Spectacolul a fost șters cu succes.');
      fetchProductions();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch {
      setError('Eroare la ștergere.');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };

  const handleFormSubmit = async (data) => {
    try {
      if (editProduction) {
        await axios.put(`/api/productions/${editProduction.id}`, data);
        setSuccess('Spectacolul a fost actualizat cu succes.');
      } else {
        await axios.post('/api/productions', data);
        setSuccess('Spectacolul a fost adăugat cu succes.');
      }
      setShowForm(false);
      setPage(1);
      fetchProductions();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch {
      setError('Eroare la salvare.');
      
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
    setFilters({ title: '', institutionId: '' });
    setPage(1);
  };

  const breadcrumbs = [
    { label: 'Admin', to: '/admin' },
    { label: 'Spectacole' },
  ];
  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Administrare spectacole"
      subtitle={`Gestionează datele pentru ${total} spectacole`}
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          icon="fas fa-plus"
        >
          Adaugă spectacol
        </StandardButton>
      }
    >
      <div className="max-w-6xl mx-auto">
        {/* Sticky filter bar */}
        <StandardCard className="sticky top-0 z-20 mb-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1">
              <StandardInput
                name="title"
                value={filters.title}
                onChange={handleFilterChange}
                placeholder="Caută după titlu..."
                icon="fas fa-search"
              />
            </div>
            
            <div className="flex-1">
              <StandardInput
                type="select"
                name="institutionId"
                value={filters.institutionId}
                onChange={handleFilterChange}
                placeholder="Toate instituțiile"
                icon="fas fa-building"
                options={[
                  { value: "", label: "Toate instituțiile" },
                  ...institutions.map(inst => ({
                    value: inst.id,
                    label: inst.name
                  }))
                ]}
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
          
          {/* Productions Table */}
          <StandardTable
            columns={[
              {
                key: 'title',
                header: 'Titlu',
                sortable: true,
                cellClassName: 'font-semibold text-gray-800'
              },
              {
                key: 'institution',
                header: 'Instituție',
                render: (institution) => institution?.name || '-'
              },
              {
                key: 'premiereDate',
                header: 'Data premierei',
                render: (premiereDate) => premiereDate ? new Date(premiereDate).toLocaleDateString('ro-RO') : '-'
              },
              {
                key: 'actions',
                header: '',
                render: (_, production) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(production); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(production.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={productions}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există spectacole de afișat. Adaugă un spectacol folosind butonul de mai sus."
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
            title={editProduction ? 'Editează spectacol' : 'Adaugă spectacol nou'}
            size="lg"
          >
            <ProductionForm 
              production={editProduction} 
              onSubmit={handleFormSubmit} 
              buttonText={editProduction ? 'Salvează modificările' : 'Adaugă'}
            />
          </StandardModal>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminProductionsPage;
