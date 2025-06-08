import React, { useEffect, useState } from 'react';
import axios from 'axios';
import WorkForm from '../../components/works/WorkForm.new';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import {
  StandardCard,
  StandardButton,
  StandardTable,
  StandardPagination,
  StandardAlert,
  StandardInput,
  StandardModal
} from '../../components/common';

const PAGE_SIZE = 10;

const AdminWorksPage = () => {
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editWork, setEditWork] = useState(null);
  const [filters, setFilters] = useState({ title: '' });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const fetchWorks = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.title ? { title: filters.title } : {})
      };
      const res = await axios.get('/api/works', { params });
      setWorks(res.data.works || res.data.works?.works || []);
      setTotal(res.data.pagination?.total || 0);
      setPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError('Eroare la încărcarea lucrărilor.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchWorks();
    // eslint-disable-next-line
  }, [filters, page]);

  const handleAdd = () => {
    setEditWork(null);
    setShowForm(true);
  };

  const handleEdit = (work) => {
    setEditWork(work);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur vrei să ștergi această lucrare?')) return;
    try {
      await axios.delete(`/api/works/${id}`);
      setSuccess('Lucrarea a fost ștearsă cu succes.');
      fetchWorks();
      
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
      if (editWork) {
        await axios.put(`/api/works/${editWork.id}`, data);
        setSuccess('Lucrarea a fost actualizată cu succes.');
      } else {
        await axios.post('/api/works', data);
        setSuccess('Lucrarea a fost adăugată cu succes.');
      }
      setShowForm(false);
      setPage(1);
      fetchWorks();
      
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
    setFilters({ title: '' });
    setPage(1);
  };

  const breadcrumbs = [
    { label: 'Admin', to: '/admin' },
    { label: 'Lucrări' },
  ];
  return (
    <StandardPageLayout
      title="Administrare lucrări"
      subtitle={`Gestionează datele pentru ${total} lucrări`}
      icon="fas fa-book"
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          size="sm"
          icon="fas fa-plus"
        >
          Adaugă lucrare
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
            <div className="flex items-center gap-2">              <StandardButton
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
          
          {/* Works Table */}
          <StandardTable
            columns={[
              {
                key: 'title',
                header: 'Titlu',
                sortable: true,
                cellClassName: 'font-semibold text-gray-800'
              },
              {
                key: 'publicationYear',
                header: 'An publicare',
                sortable: true,
                render: value => value || '-'
              },
              {
                key: 'actions',
                header: '',
                render: (_, work) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(work); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(work.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={works}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există lucrări de afișat. Adaugă o lucrare folosind butonul de mai sus."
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
            title={editWork ? 'Editează lucrare' : 'Adaugă lucrare nouă'}
            size="lg"
          >
            <WorkForm 
              work={editWork} 
              onSubmit={handleFormSubmit} 
              buttonText={editWork ? 'Salvează modificările' : 'Adaugă'}
              modernInputs
            />
          </StandardModal>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminWorksPage;
