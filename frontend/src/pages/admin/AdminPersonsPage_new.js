import React, { useEffect, useState } from 'react';
import axios from 'axios';
import PersonForm from '../../components/persons/PersonForm.new';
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

const AdminPersonsPage = () => {
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editPerson, setEditPerson] = useState(null);
  const [filters, setFilters] = useState({ name: '' });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const fetchPersons = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.name ? { name: filters.name } : {})
      };
      const res = await axios.get('/api/persons', { params });
      setPersons(res.data.persons || []);
      setTotal(res.data.pagination?.total || 0);
      setPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError('Eroare la încărcarea persoanelor.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPersons();
    // eslint-disable-next-line
  }, [filters, page]);

  const handleAdd = () => {
    setEditPerson(null);
    setShowForm(true);
  };

  const handleEdit = (person) => {
    setEditPerson(person);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur vrei să ștergi această persoană?')) return;
    try {
      await axios.delete(`/api/persons/${id}`);
      setSuccess('Persoana a fost ștearsă cu succes.');
      fetchPersons();
    } catch (err) {
      setError('Eroare la ștergere.');
    }
  };

  const handleFormSubmit = async (data) => {
    try {
      if (editPerson) {
        await axios.put(`/api/persons/${editPerson.id}`, data);
        setSuccess('Persoana a fost actualizată cu succes.');
      } else {
        await axios.post('/api/persons', data);
        setSuccess('Persoana a fost adăugată cu succes.');
      }
      setShowForm(false);
      fetchPersons();
    } catch (err) {
      setError('Eroare la salvare.');
    }
  };

  const handleFilterChange = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleResetFilters = () => {
    setFilters({ name: '' });
    setPage(1);
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Admin', to: '/admin' },
    { label: 'Persoane' },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Administrare persoane"
      subtitle={`Gestionează datele pentru ${total} persoane`}
      icon="fas fa-user"
      breadcrumbs={breadcrumbs}
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          icon="fas fa-plus"
        >
          Adaugă persoană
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
                name="name"
                value={filters.name}
                onChange={handleFilterChange}
                placeholder="Caută după nume sau prenume..."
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
                header: 'Nume',
                render: (_, person) => (
                  <div>
                    <div className="font-medium text-gray-900">
                      {person.firstName} {person.lastName}
                    </div>
                    {person.birthYear && (
                      <div className="text-sm text-gray-500">
                        Născut în {person.birthYear}
                      </div>
                    )}
                  </div>
                )
              },
              {
                key: 'birthPlace',
                header: 'Locul nașterii',
                render: (_, person) => person.birthPlace || '-'
              },
              {
                key: 'worksCount',
                header: 'Lucrări',
                render: (_, person) => person.worksCount || 0
              },
              {
                key: 'productionsCount',
                header: 'Spectacole',
                render: (_, person) => person.productionsCount || 0
              },
              {
                key: 'actions',
                header: '',
                render: (_, person) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(person); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(person.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={persons}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage="Nu există persoane de afișat. Adaugă o persoană folosind butonul de mai sus."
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
            title={editPerson ? 'Editează persoana' : 'Adaugă persoană nouă'}
            size="lg"
          >
            <PersonForm 
              person={editPerson} 
              onSubmit={handleFormSubmit} 
              buttonText={editPerson ? 'Salvează modificările' : 'Adaugă'} 
            />
          </StandardModal>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminPersonsPage;
