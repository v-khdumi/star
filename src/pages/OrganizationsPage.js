import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useDesignSettings } from '../hooks/useDesignSettings';
import OrganizationForm from '../components/organizations/OrganizationForm';
import apiClient from '../services/apiClient';
import StandardCard from '../components/common/StandardCard';
import StandardAlert from '../components/common/StandardAlert';
import StandardButton from '../components/common/StandardButton';
import StandardPageLayout from '../components/layout/StandardPageLayout';

// Toolbar Component
const OrganizationsToolbar = React.memo(({ 
  showFilters, 
  setShowFilters, 
  resultsText,
  viewMode, 
  setViewMode, 
  sort, 
  setSort 
}) => {
  return (
    <div className="mb-3 bg-white rounded-lg shadow-sm border border-gray-200 px-4 py-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        {/* Left side - Filter button + Count */}
        <div className="flex items-center gap-3">
          <StandardButton
            onClick={() => setShowFilters(!showFilters)}
            size="sm"
            variant={showFilters ? 'primary' : 'secondary'}
          >
            <i className="fas fa-filter mr-2"></i>
            Filtre
          </StandardButton>
          
          {resultsText && (
            <div className="text-sm font-medium text-gray-700">
              <i className="fas fa-building mr-2 text-primary-600"></i>
              {resultsText}
            </div>
          )}
        </div>
        
        {/* Right side - View mode + Sort */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-md overflow-hidden">
            <StandardButton
              onClick={() => setViewMode('cards')}
              size="sm"
              variant={viewMode === 'cards' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
            >
              <i className="fas fa-th mr-2"></i>
              <span className="hidden sm:inline">Cards</span>
            </StandardButton>
            <StandardButton
              onClick={() => setViewMode('list')}
              size="sm"
              variant={viewMode === 'list' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
            >
              <i className="fas fa-list mr-2"></i>
              <span className="hidden sm:inline">Lista</span>
            </StandardButton>
          </div>
          
          {/* Sorting */}
          <div className="flex border border-gray-300 rounded-md overflow-hidden">
            <StandardButton
              onClick={() => setSort('nameAsc')}
              size="sm"
              variant={sort === 'nameAsc' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title="A-Z"
            >
              <i className="fas fa-sort-alpha-down"></i>
              <span className="ml-2 hidden md:inline">A-Z</span>
            </StandardButton>
            <StandardButton
              onClick={() => setSort('nameDesc')}
              size="sm"
              variant={sort === 'nameDesc' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title="Z-A"
            >
              <i className="fas fa-sort-alpha-up"></i>
              <span className="ml-2 hidden md:inline">Z-A</span>
            </StandardButton>
            <StandardButton
              onClick={() => setSort('recentlyAdded')}
              size="sm"
              variant={sort === 'recentlyAdded' ? 'primary' : 'secondary'}
              className="rounded-none border-0"
              title="Recent"
            >
              <i className="fas fa-clock"></i>
              <span className="ml-2 hidden md:inline">Recent</span>
            </StandardButton>
          </div>
        </div>
      </div>
    </div>
  );
});

// Filter Panel Component
const FilterPanel = React.memo(({ 
  showFilters, 
  filters, 
  setFilters, 
  organizationTypes,
  onClearFilters 
}) => {
  if (!showFilters) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="mb-4 bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">
          <i className="fas fa-filter mr-2 text-primary-600"></i>
          Filtre
        </h3>
        <StandardButton
          onClick={onClearFilters}
          size="sm"
          variant="secondary"
        >
          <i className="fas fa-times mr-2"></i>
          Resetează
        </StandardButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Caută
          </label>
          <input
            type="text"
            name="search"
            value={filters.search || ''}
            onChange={handleInputChange}
            placeholder="Nume organizație..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
          />
        </div>

        {/* Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tip
          </label>
          <select
            name="type"
            value={filters.type || ''}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">Toate tipurile</option>
            {organizationTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        {/* Country */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Țară
          </label>
          <input
            type="text"
            name="country"
            value={filters.country || ''}
            onChange={handleInputChange}
            placeholder="Țară..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
      </div>
    </div>
  );
});

// Organization Card Component
const OrganizationCard = React.memo(({ organization, onEdit, onDelete, canEdit }) => {
  const navigate = useNavigate();

  return (
    <StandardCard className="h-full flex flex-col">
      <div className="p-4 flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <Link 
              to={`/organizatii/${organization.id}`}
              className="text-lg font-semibold text-gray-900 hover:text-primary-600 transition-colors line-clamp-2"
            >
              {organization.name}
            </Link>
            {organization.name_en && (
              <p className="text-sm text-gray-500 italic mt-1">{organization.name_en}</p>
            )}
          </div>
          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0 ml-3">
            <i className="fas fa-building text-primary-600"></i>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-2 flex-1">
          {organization.type && (
            <div className="flex items-center text-sm text-gray-600">
              <i className="fas fa-tag w-5 text-gray-400"></i>
              <span>{organization.type}</span>
            </div>
          )}
          {(organization.city || organization.country) && (
            <div className="flex items-center text-sm text-gray-600">
              <i className="fas fa-map-marker-alt w-5 text-gray-400"></i>
              <span>
                {[organization.city, organization.country].filter(Boolean).join(', ')}
              </span>
            </div>
          )}
          {organization.founded_year && (
            <div className="flex items-center text-sm text-gray-600">
              <i className="fas fa-calendar w-5 text-gray-400"></i>
              <span>Fondată: {organization.founded_year}</span>
            </div>
          )}
          {organization.website && (
            <div className="flex items-center text-sm text-gray-600">
              <i className="fas fa-globe w-5 text-gray-400"></i>
              <a 
                href={organization.website.startsWith('http') ? organization.website : `https://${organization.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:underline truncate"
              >
                {organization.website}
              </a>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center">
          <StandardButton
            onClick={() => navigate(`/organizatii/${organization.id}`)}
            size="sm"
            variant="secondary"
          >
            <i className="fas fa-eye mr-2"></i>
            Detalii
          </StandardButton>
          
          {canEdit && (
            <div className="flex gap-2">
              <StandardButton
                onClick={() => onEdit(organization)}
                size="sm"
                variant="secondary"
              >
                <i className="fas fa-edit"></i>
              </StandardButton>
              <StandardButton
                onClick={() => onDelete(organization)}
                size="sm"
                variant="danger"
              >
                <i className="fas fa-trash"></i>
              </StandardButton>
            </div>
          )}
        </div>
      </div>
    </StandardCard>
  );
});

// Organization List Row Component
const OrganizationListRow = React.memo(({ organization, onEdit, onDelete, canEdit }) => {
  const navigate = useNavigate();

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="px-4 py-3">
        <Link 
          to={`/organizatii/${organization.id}`}
          className="font-medium text-gray-900 hover:text-primary-600"
        >
          {organization.name}
        </Link>
        {organization.name_en && (
          <p className="text-sm text-gray-500 italic">{organization.name_en}</p>
        )}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {organization.type || '-'}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {[organization.city, organization.country].filter(Boolean).join(', ') || '-'}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {organization.founded_year || '-'}
      </td>
      <td className="px-4 py-3">
        <div className="flex gap-2 justify-end">
          <StandardButton
            onClick={() => navigate(`/organizatii/${organization.id}`)}
            size="sm"
            variant="secondary"
          >
            <i className="fas fa-eye"></i>
          </StandardButton>
          {canEdit && (
            <>
              <StandardButton
                onClick={() => onEdit(organization)}
                size="sm"
                variant="secondary"
              >
                <i className="fas fa-edit"></i>
              </StandardButton>
              <StandardButton
                onClick={() => onDelete(organization)}
                size="sm"
                variant="danger"
              >
                <i className="fas fa-trash"></i>
              </StandardButton>
            </>
          )}
        </div>
      </td>
    </tr>
  );
});

// Main Organizations Page Component
const OrganizationsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { settings } = useDesignSettings();

  // State
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('cards');
  const [sort, setSort] = useState('nameAsc');
  const [filters, setFilters] = useState({});
  const [organizationTypes, setOrganizationTypes] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  });

  // Modal state
  const [showForm, setShowForm] = useState(false);
  const [editingOrganization, setEditingOrganization] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const canEdit = user && (user.role === 'admin' || user.role === 'editor');

  // Fetch organization types
  const fetchOrganizationTypes = useCallback(async () => {
    try {
      const response = await apiClient.get('/organizations/types');
      if (response.data.success) {
        setOrganizationTypes(response.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching organization types:', err);
    }
  }, []);

  // Fetch organizations
  const fetchOrganizations = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.append('page', pagination.page);
      params.append('limit', pagination.limit);

      if (filters.search) params.append('search', filters.search);
      if (filters.type) params.append('type', filters.type);
      if (filters.country) params.append('country', filters.country);

      // Sort mapping
      const sortMap = {
        nameAsc: { sort: 'name', order: 'asc' },
        nameDesc: { sort: 'name', order: 'desc' },
        recentlyAdded: { sort: 'id', order: 'desc' }
      };
      const sortConfig = sortMap[sort] || sortMap.nameAsc;
      params.append('sort', sortConfig.sort);
      params.append('order', sortConfig.order);

      const response = await apiClient.get(`/organizations?${params.toString()}`);

      if (response.data.success) {
        setOrganizations(response.data.data || []);
        setPagination(prev => ({
          ...prev,
          total: response.data.pagination?.total || 0,
          totalPages: response.data.pagination?.totalPages || 0
        }));
      } else {
        throw new Error(response.data.error || 'Failed to fetch organizations');
      }
    } catch (err) {
      console.error('Error fetching organizations:', err);
      setError(err.message || 'Eroare la încărcarea organizațiilor');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters, sort]);

  // Initial load
  useEffect(() => {
    fetchOrganizationTypes();
  }, [fetchOrganizationTypes]);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  // Clear filters
  const handleClearFilters = useCallback(() => {
    setFilters({});
    setPagination(prev => ({ ...prev, page: 1 }));
  }, []);

  // Edit organization
  const handleEdit = useCallback((org) => {
    setEditingOrganization(org);
    setShowForm(true);
  }, []);

  // Delete organization
  const handleDelete = useCallback(async () => {
    if (!deleteConfirm) return;

    try {
      const response = await apiClient.delete(`/organizations/${deleteConfirm.id}`);
      if (response.data.success) {
        setOrganizations(prev => prev.filter(o => o.id !== deleteConfirm.id));
        setDeleteConfirm(null);
      } else {
        throw new Error(response.data.error || 'Failed to delete organization');
      }
    } catch (err) {
      console.error('Error deleting organization:', err);
      setError(err.message || 'Eroare la ștergerea organizației');
    }
  }, [deleteConfirm]);

  // Form submit success
  const handleFormSuccess = useCallback(() => {
    setShowForm(false);
    setEditingOrganization(null);
    fetchOrganizations();
  }, [fetchOrganizations]);

  // Results text
  const resultsText = `${pagination.total} organizații`;

  return (
    <StandardPageLayout>
      {/* Page Header */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              <i className="fas fa-building mr-3 text-primary-600"></i>
              Organizații
            </h1>
            <p className="mt-1 text-gray-600">
              Companii, trupe și organizații din industria spectacolelor
            </p>
          </div>
          
          {canEdit && (
            <StandardButton
              onClick={() => {
                setEditingOrganization(null);
                setShowForm(true);
              }}
              variant="primary"
            >
              <i className="fas fa-plus mr-2"></i>
              Adaugă organizație
            </StandardButton>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <StandardAlert
          type="error"
          message={error}
          onClose={() => setError(null)}
          className="mb-4"
        />
      )}

      {/* Toolbar */}
      <OrganizationsToolbar
        showFilters={showFilters}
        setShowFilters={setShowFilters}
        resultsText={resultsText}
        viewMode={viewMode}
        setViewMode={setViewMode}
        sort={sort}
        setSort={setSort}
      />

      {/* Filter Panel */}
      <FilterPanel
        showFilters={showFilters}
        filters={filters}
        setFilters={setFilters}
        organizationTypes={organizationTypes}
        onClearFilters={handleClearFilters}
      />

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
        </div>
      )}

      {/* Empty State */}
      {!loading && organizations.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
          <i className="fas fa-building text-4xl text-gray-300 mb-4"></i>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Nu s-au găsit organizații
          </h3>
          <p className="text-gray-500 mb-4">
            {Object.keys(filters).length > 0
              ? 'Modifică filtrele pentru a vedea mai multe rezultate'
              : 'Nu există organizații în baza de date'}
          </p>
          {canEdit && Object.keys(filters).length === 0 && (
            <StandardButton
              onClick={() => {
                setEditingOrganization(null);
                setShowForm(true);
              }}
              variant="primary"
            >
              <i className="fas fa-plus mr-2"></i>
              Adaugă prima organizație
            </StandardButton>
          )}
        </div>
      )}

      {/* Cards View */}
      {!loading && organizations.length > 0 && viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {organizations.map(org => (
            <OrganizationCard
              key={org.id}
              organization={org}
              onEdit={handleEdit}
              onDelete={setDeleteConfirm}
              canEdit={canEdit}
            />
          ))}
        </div>
      )}

      {/* List View */}
      {!loading && organizations.length > 0 && viewMode === 'list' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Nume</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tip</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Locație</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Fondată</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Acțiuni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {organizations.map(org => (
                <OrganizationListRow
                  key={org.id}
                  organization={org}
                  onEdit={handleEdit}
                  onDelete={setDeleteConfirm}
                  canEdit={canEdit}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!loading && pagination.totalPages > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          <StandardButton
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
            disabled={pagination.page === 1}
            variant="secondary"
            size="sm"
          >
            <i className="fas fa-chevron-left mr-2"></i>
            Anterior
          </StandardButton>
          <span className="flex items-center px-4 text-sm text-gray-600">
            Pagina {pagination.page} din {pagination.totalPages}
          </span>
          <StandardButton
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            disabled={pagination.page === pagination.totalPages}
            variant="secondary"
            size="sm"
          >
            Următor
            <i className="fas fa-chevron-right ml-2"></i>
          </StandardButton>
        </div>
      )}

      {/* Organization Form Modal */}
      {showForm && (
        <OrganizationForm
          organization={editingOrganization}
          onSuccess={handleFormSuccess}
          onClose={() => {
            setShowForm(false);
            setEditingOrganization(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              <i className="fas fa-exclamation-triangle text-red-500 mr-2"></i>
              Confirmare ștergere
            </h3>
            <p className="text-gray-600 mb-6">
              Sigur doriți să ștergeți organizația <strong>"{deleteConfirm.name}"</strong>?
              Această acțiune nu poate fi anulată.
            </p>
            <div className="flex justify-end gap-3">
              <StandardButton
                onClick={() => setDeleteConfirm(null)}
                variant="secondary"
              >
                Anulează
              </StandardButton>
              <StandardButton
                onClick={handleDelete}
                variant="danger"
              >
                <i className="fas fa-trash mr-2"></i>
                Șterge
              </StandardButton>
            </div>
          </div>
        </div>
      )}
    </StandardPageLayout>
  );
};

export default OrganizationsPage;
