import React, { useEffect, useState } from 'react';
import axios from 'axios';
import InstitutionForm from '../../components/institutions/InstitutionForm.new';
import InstitutionDetailsPopup from '../../components/institutions/InstitutionDetailsPopup';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import PageHeader from '../../components/common/PageHeader';

const PAGE_SIZE = 10;

const AdminInstitutionsPage = () => {
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editInstitution, setEditInstitution] = useState(null);
  const [filters, setFilters] = useState({ name: '' });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [selectedInstitution, setSelectedInstitution] = useState(null); // Pentru popup de detalii

  const fetchInstitutions = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.name ? { name: filters.name } : {})
      };
      const res = await axios.get('/api/institutions', { params });
      setInstitutions(res.data.institutions || []);
      setTotal(res.data.pagination?.total || 0);
      setPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError('Eroare la încărcarea instituțiilor.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchInstitutions();
    // eslint-disable-next-line
  }, [filters, page]);

  const handleAdd = () => {
    setEditInstitution(null);
    setShowForm(true);
  };

  const handleEdit = (inst) => {
    setEditInstitution(inst);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sigur vrei să ștergi această instituție?')) return;
    try {
      await axios.delete(`/api/institutions/${id}`);
      setSuccess('Instituția a fost ștearsă cu succes.');
      fetchInstitutions();
    } catch (err) {
      setError('Eroare la ștergere.');
    }
  };

  const prepareInstitutionData = (data) => {
    // Formăm structura corectă pentru API cu proprietăți aplatizate
    const preparedData = {
      name: data.name,
      type: data.type,
      foundedYear: data.foundedYear || '',
      description: data.description || '',
      // Adresă
      city: data.address?.city || '',
      country: data.address?.country || '',
      address: data.address?.street || ''
    };
    
    // Adaugă județul și codul poștal la adresă dacă sunt disponibile
    if (data.address?.county) {
      preparedData.county = data.address.county;
    }
    
    if (data.address?.postalCode) {
      preparedData.postalCode = data.address.postalCode;
    }
    
    // Adaugă datele de contact dacă sunt disponibile
    if (data.contact?.email) preparedData.email = data.contact.email;
    if (data.contact?.phone) preparedData.phone = data.contact.phone;
    if (data.contact?.website) preparedData.website = data.contact.website;
    
    console.log('Prepared institution data for API:', preparedData);
    
    return preparedData;
  };

  const handleFormSubmit = async (data) => {
    try {
      const preparedData = prepareInstitutionData(data);
      if (editInstitution) {
        await axios.put(`/api/institutions/${editInstitution.id}`, preparedData);
        setSuccess('Instituția a fost actualizată cu succes.');
      } else {
        await axios.post('/api/institutions', preparedData);
        setSuccess('Instituția a fost adăugată cu succes.');
      }
      setShowForm(false);
      setPage(1); // asigură-te că ești pe pagina 1 după adăugare/editare
      fetchInstitutions();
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
  
  // Funcția pentru afișarea detaliilor instituției în popup
  const handleViewDetails = (institution) => {
    setSelectedInstitution(institution);
  };

  const breadcrumbs = [
    { label: 'Admin', to: '/admin' },
    { label: 'Instituții' },
  ];
  
  return (
    <div className="min-h-screen bg-[#f7f8fa] py-6 md:py-10">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title={<span className="text-lg md:text-xl font-bold text-gray-900">Administrare instituții</span>}
          subtitle={<span className="text-sm text-gray-500">Gestionează datele pentru <b>{total}</b> instituții</span>}
          breadcrumbs={breadcrumbs}
          icon="fas fa-building"
          className="mb-2 md:mb-4"
          actions={null}
        />
        {/* Sticky filter bar */}
        <div className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-gray-100 shadow-sm mb-4 rounded-2xl">
          <div className="px-2 md:px-0 py-2 flex flex-col md:flex-row md:items-end gap-2 md:gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">Căutare după nume</label>
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  value={filters.name}
                  onChange={handleFilterChange}
                  className="peer form-input pl-10 pr-3 py-2 text-xs rounded-lg border border-gray-100 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition w-full bg-white placeholder-transparent"
                  placeholder="Nume instituție..."
                  autoComplete="off"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs">
                  <i className="fas fa-search"></i>
                </span>
                <span className="pointer-events-none absolute left-10 top-0 text-xs text-gray-400 transition-all peer-placeholder-shown:top-2.5 peer-placeholder-shown:text-xs peer-focus:top-0 peer-focus:text-2xs">Nume instituție...</span>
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
        <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-0 md:p-0">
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
              {
                key: 'name',
                header: 'Nume',
                sortable: true,
                cellClassName: 'font-semibold text-secondary-800 text-xs'
              },
              {
                key: 'city',
                header: 'Localitate',
                sortable: true,
                render: (value) => <span className="text-xs">{value || '-'}</span>
              },
              {
                key: 'email',
                header: 'Email',
                sortable: true,
                render: (value) => <span className="text-xs">{value || '-'}</span>
              },
              {
                key: 'active',
                header: 'Status',
                sortable: true,
                render: (value) => (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-medium ${
                    value ? 'bg-success-100 text-success-700' : 'bg-secondary-100 text-secondary-700'
                  }`}>
                    {value ? (
                      <>
                        <span className="w-1.5 h-1.5 bg-success-400 rounded-full mr-1"></span>
                        Activ
                      </>
                    ) : (
                      <>
                        <span className="w-1.5 h-1.5 bg-secondary-400 rounded-full mr-1"></span>
                        Inactiv
                      </>
                    )}
                  </span>
                )
              },
              {
                key: 'actions',
                header: '',
                render: (_, inst) => (
                  <div className="flex space-x-1" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="rounded-full text-primary-500 hover:bg-primary-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(inst);
                      }}
                      aria-label="Editare"
                    />
                    <Button
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="rounded-full text-danger-500 hover:bg-danger-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(inst.id);
                      }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={institutions}
            onRowClick={handleViewDetails}
            isLoading={loading}
            striped={true}
            hover={true}
            emptyMessage={<span className="text-xs text-gray-400">Nu există instituții de afișat. Adaugă o nouă instituție folosind butonul de mai sus.</span>}
            className="text-xs"
          />
          {pages > 1 && (
            <div className="mt-3 flex justify-center">
              <div className="inline-flex rounded-lg shadow-sm bg-white/80">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="rounded-l-lg"
                  icon="fas fa-chevron-left"
                  aria-label="Pagina anterioară"
                />
                {[...Array(Math.min(5, pages))].map((_, idx) => {
                  const pageNum = page > 3 ? page - 2 + idx : idx + 1;
                  if (pageNum <= pages) {
                    return (
                      <Button
                        key={pageNum}
                        variant={pageNum === page ? 'primary' : 'ghost'}
                        size="xs"
                        className="rounded-none border-l-0 border-r-0 text-xs font-semibold"
                        onClick={() => setPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  }
                  return null;
                })}
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setPage(Math.min(pages, page + 1))}
                  disabled={page === pages}
                  className="rounded-r-lg"
                  icon="fas fa-chevron-right"
                  aria-label="Pagina următoare"
                />
              </div>
            </div>
          )}
        </div>
        {/* Popup de detalii */}
        {selectedInstitution && (
          <InstitutionDetailsPopup
            institution={selectedInstitution}
            onClose={() => setSelectedInstitution(null)}
            onEdit={handleEdit}
          />
        )}
        {/* Floating Action Button for add institution - always visible */}
        <div className="fixed bottom-6 right-6 z-50">
          <Button
            variant="primary"
            size="lg"
            icon="fas fa-plus"
            className="rounded-full shadow-lg w-14 h-14 flex items-center justify-center text-2xl"
            onClick={handleAdd}
            aria-label="Adaugă instituție"
          />
        </div>
      </div>
    </div>
  );
};

export default AdminInstitutionsPage;
