import React, { useEffect, useState } from 'react';
import axios from 'axios';
import InstitutionForm from '../../components/institutions/InstitutionForm.new';
import InstitutionDetailsPopup from '../../components/institutions/InstitutionDetailsPopup';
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

  const handleEdit = (institution) => {
    setEditInstitution(institution);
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

  const handleFormSubmit = async (data) => {
    try {
      if (editInstitution) {
        await axios.put(`/api/institutions/${editInstitution.id}`, data);
        setSuccess('Instituția a fost actualizată cu succes.');
      } else {
        await axios.post('/api/institutions', data);
        setSuccess('Instituția a fost adăugată cu succes.');
      }
      setShowForm(false);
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

  const handleRowClick = (institution) => {
    setSelectedInstitution(institution);
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Admin', to: '/admin' },
    { label: 'Instituții' },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Administrare instituții"
      subtitle={`Gestionează datele pentru ${total} instituții`}
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      headerActions={
        <StandardButton
          onClick={handleAdd}
          variant="primary"
          icon="fas fa-plus"
        >
          Adaugă instituție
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
                placeholder="Caută după numele instituției..."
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
                header: 'Nume instituție',
                render: (_, institution) => (
                  <div>
                    <div className="font-medium text-gray-900">
                      {institution.name}
                    </div>
                    {institution.type && (
                      <div className="text-sm text-gray-500">
                        {institution.type}
                      </div>
                    )}
                  </div>
                )
              },
              {
                key: 'location',
                header: 'Locație',
                render: (_, institution) => (
                  <div>
                    {institution.city && (
                      <div className="text-sm text-gray-900">{institution.city}</div>
                    )}
                    {institution.country && (
                      <div className="text-xs text-gray-500">{institution.country}</div>
                    )}
                  </div>
                )
              },
              {
                key: 'productionsCount',
                header: 'Spectacole',
                render: (_, institution) => institution.productionsCount || 0
              },
              {
                key: 'status',
                header: 'Status',
                render: (_, institution) => (
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    institution.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {institution.isActive ? 'Activă' : 'Inactivă'}
                  </span>
                )
              },
              {
                key: 'actions',
                header: '',
                render: (_, institution) => (
                  <div className="flex space-x-1" onClick={e => e.stopPropagation()}>
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-edit"
                      className="text-primary-500 hover:bg-primary-50"
                      onClick={e => { e.stopPropagation(); handleEdit(institution); }}
                      aria-label="Editare"
                    />
                    <StandardButton
                      variant="ghost"
                      size="xs"
                      icon="fas fa-trash-alt"
                      className="text-red-500 hover:bg-red-50"
                      onClick={e => { e.stopPropagation(); handleDelete(institution.id); }}
                      aria-label="Ștergere"
                    />
                  </div>
                )
              }
            ]}
            data={institutions}
            isLoading={loading}
            striped={true}
            hover={true}
            onRowClick={handleRowClick}
            emptyMessage="Nu există instituții de afișat. Adaugă o instituție folosind butonul de mai sus."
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
            title={editInstitution ? 'Editează instituția' : 'Adaugă instituție nouă'}
            size="lg"
          >
            <InstitutionForm 
              institution={editInstitution} 
              onSubmit={handleFormSubmit} 
              buttonText={editInstitution ? 'Salvează modificările' : 'Adaugă'} 
            />
          </StandardModal>
        )}

        {/* Details Popup */}
        {selectedInstitution && (
          <InstitutionDetailsPopup
            institution={selectedInstitution}
            onClose={() => setSelectedInstitution(null)}
          />
        )}
      </div>
    </StandardPageLayout>
  );
};

export default AdminInstitutionsPage;
