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
    { label: 'Admin', to: '/admin' },
    { label: 'Persoane' },
  ];

  return (
    <div className="min-h-screen bg-[#f7f8fa] py-6 md:py-10">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title={<span className="text-lg md:text-xl font-bold text-gray-900">Administrare persoane</span>}
          subtitle={<span className="text-sm text-gray-500">Gestionează datele pentru <b>{total}</b> persoane</span>}
          breadcrumbs={breadcrumbs}
          icon="fas fa-user"
          className="mb-2 md:mb-4"
          actions={null}
        />
        {/* Sticky filter bar */}
        <div className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-gray-100 shadow-sm mb-4 rounded-2xl">
          <div className="px-2 md:px-0 py-2 flex flex-col md:flex-row md:items-end gap-2 md:gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">Căutare nume/prenume</label>
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  value={filters.name}
                  onChange={handleFilterChange}
                  className="peer form-input pl-10 pr-3 py-2 text-xs rounded-lg border border-gray-100 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition w-full bg-white placeholder-transparent"
                  placeholder="Nume sau prenume..."
                  autoComplete="off"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs">
                  <i className="fas fa-search"></i>
                </span>
                <span className="pointer-events-none absolute left-10 top-0 text-xs text-gray-400 transition-all peer-placeholder-shown:top-2.5 peer-placeholder-shown:text-xs peer-focus:top-0 peer-focus:text-2xs">Nume sau prenume...</span>
              </div>
            </div>
            <div>
              <Button
                variant="outline"
                size="sm"
                icon="fas fa-undo"
                className="rounded-lg px-3 py-2 text-xs font-medium border-gray-100 hover:border-primary-400"
                onClick={handleResetFilters}
              >
                Resetează
              </Button>
            </div>
          </div>
        </div>
        {/* Main Card */}
        <Card className="bg-white rounded-2xl shadow-card border border-gray-100 p-0 md:p-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
            <div className="text-xs text-secondary-500">
              <span className="font-semibold">{total}</span> rezultate, pagina <span className="font-semibold">{page}</span> din <span className="font-semibold">{pages}</span>
            </div>
            <div className="flex space-x-1">
              <Button
                variant="ghost"
                size="xs"
                disabled={page === 1}
                onClick={() => setPage(Math.max(1, page - 1))}
                icon="fas fa-chevron-left"
                className="rounded-full"
              />
              <Button
                variant="ghost"
                size="xs"
                disabled={page === pages}
                onClick={() => setPage(Math.min(pages, page + 1))}
                icon="fas fa-chevron-right"
                className="rounded-full"
              />
            </div>
          </div>
          <Table
            columns={[
              { key: 'lastName', header: 'Nume', sortable: true, cellClassName: 'font-semibold text-secondary-800 text-xs' },
              { key: 'firstName', header: 'Prenume', sortable: true, render: v => <span className="text-xs">{v}</span> },
              { key: 'email', header: 'Email', sortable: true, render: v => <span className="text-xs">{v || '-'}</span> },
              { key: 'role', header: 'Rol', sortable: true, render: v => <span className="text-xs">{v || '-'}</span> },
              { key: 'institution', header: 'Instituție', sortable: false, render: (_, p) => <span className="text-xs">{p.institution?.name || '-'}</span> },
              { key: 'isActive', header: 'Status', sortable: true, render: v => (
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-medium ${v === false ? 'bg-secondary-100 text-secondary-700' : 'bg-success-100 text-success-700'}`}>
                  {v === false ? (
                    <>
                      <span className="w-1.5 h-1.5 bg-secondary-400 rounded-full mr-1"></span>Inactiv
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 bg-success-400 rounded-full mr-1"></span>Activ
                    </>
                  )}
                </span>
              ) },
              { key: 'actions', header: '', render: (_, p) => (
                <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                  <Button variant="ghost" size="xs" icon="fas fa-edit" className="rounded-full text-primary-500 hover:bg-primary-50" onClick={e => { e.stopPropagation(); handleEdit(p); }} aria-label="Editare" />
                  <Button variant="ghost" size="xs" icon="fas fa-trash-alt" className="rounded-full text-danger-500 hover:bg-danger-50" onClick={e => { e.stopPropagation(); handleDelete(p.id); }} aria-label="Ștergere" />
                </div>
              ) }
            ]}
            data={persons}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage={<span className="text-xs text-gray-400">Nu există persoane de afișat. Adaugă o nouă persoană folosind butonul de mai jos.</span>}
            className="text-xs"
          />
          {pages > 1 && (
            <div className="mt-3 flex justify-center">
              <div className="inline-flex rounded-lg shadow-sm bg-white/80">
                <Button variant="ghost" size="xs" onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="rounded-l-lg" icon="fas fa-chevron-left" aria-label="Pagina anterioară" />
                {[...Array(Math.min(5, pages))].map((_, idx) => {
                  const pageNum = page > 3 ? page - 2 + idx : idx + 1;
                  if (pageNum <= pages) {
                    return (
                      <Button key={pageNum} variant={pageNum === page ? 'primary' : 'ghost'} size="xs" className="rounded-none border-l-0 border-r-0 text-xs font-semibold" onClick={() => setPage(pageNum)}>{pageNum}</Button>
                    );
                  }
                  return null;
                })}
                <Button variant="ghost" size="xs" onClick={() => setPage(Math.min(pages, page + 1))} disabled={page === pages} className="rounded-r-lg" icon="fas fa-chevron-right" aria-label="Pagina următoare" />
              </div>
            </div>
          )}
        </Card>
        {/* Floating Action Button for add person - always visible */}
        <div className="fixed bottom-6 right-6 z-50">
          <Button
            variant="primary"
            size="lg"
            icon="fas fa-plus"
            className="rounded-full shadow-lg w-14 h-14 flex items-center justify-center text-2xl"
            onClick={handleAdd}
            aria-label="Adaugă persoană"
          />
        </div>
        {/* Form modal */}
        {showForm && (
          <Card className="mb-4 p-4 rounded-xl shadow border border-gray-100 bg-white/90">
            <PersonForm person={editPerson} onSubmit={handleFormSubmit} buttonText={editPerson ? 'Salvează modificările' : 'Adaugă'} />
            <div className="mt-2 flex justify-end">
              <Button variant="text" size="sm" icon="fas fa-times" className="text-xs text-gray-500 hover:text-danger-500" onClick={() => setShowForm(false)}>Renunță</Button>
            </div>
          </Card>
        )}
        {success && <div className="bg-success-50 border border-success-200 text-success-700 px-3 py-2 rounded-lg mb-3 flex items-center text-xs shadow-sm"><i className="fas fa-check-circle mr-2 text-success-400"></i>{success}</div>}
        {error && <div className="bg-danger-50 border-danger-100 p-3 rounded-xl text-danger-700 text-xs flex items-center"><i className="fas fa-exclamation-circle text-danger-400 mr-2 text-base"></i>{error}</div>}
      </div>
    </div>
  );
};

export default AdminPersonsPage;
