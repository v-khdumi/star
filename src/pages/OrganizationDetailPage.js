import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import StandardCard from '../components/common/StandardCard';
import StandardButton from '../components/common/StandardButton';
import StandardAlert from '../components/common/StandardAlert';
import OrganizationForm from '../components/organizations/OrganizationForm';

const OrganizationDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // State
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [productions, setProductions] = useState([]);
  const [loadingProductions, setLoadingProductions] = useState(false);

  const canEdit = user && (user.role === 'admin' || user.role === 'editor');

  // Fetch organization
  const fetchOrganization = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.get(`/organizations/${id}`);
      if (response.data.success) {
        setOrganization(response.data.data);
      } else {
        throw new Error(response.data.error || 'Failed to fetch organization');
      }
    } catch (err) {
      console.error('Error fetching organization:', err);
      setError(err.message || 'Eroare la încărcarea organizației');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Fetch productions where organization is credited
  const fetchProductions = useCallback(async () => {
    setLoadingProductions(true);
    try {
      // Try to get productions where this organization is credited
      const response = await apiClient.get(`/organizations/${id}/productions`);
      if (response.data.success) {
        setProductions(response.data.data || []);
      }
    } catch (err) {
      // It's OK if this endpoint doesn't exist yet
      console.log('Productions endpoint not available:', err.message);
      setProductions([]);
    } finally {
      setLoadingProductions(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrganization();
    fetchProductions();
  }, [fetchOrganization, fetchProductions]);

  // Handle delete
  const handleDelete = async () => {
    try {
      const response = await apiClient.delete(`/organizations/${id}`);
      if (response.data.success) {
        navigate('/organizatii');
      } else {
        throw new Error(response.data.error || 'Failed to delete organization');
      }
    } catch (err) {
      console.error('Error deleting organization:', err);
      setError(err.message || 'Eroare la ștergerea organizației');
      setShowDeleteConfirm(false);
    }
  };

  // Handle edit success
  const handleEditSuccess = () => {
    setShowEditForm(false);
    fetchOrganization();
  };

  // Loading state
  if (loading) {
    return (
      <StandardPageLayout>
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary-600"></div>
        </div>
      </StandardPageLayout>
    );
  }

  // Error state
  if (error && !organization) {
    return (
      <StandardPageLayout>
        <StandardAlert
          type="error"
          message={error}
          className="mb-4"
        />
        <StandardButton
          onClick={() => navigate('/organizatii')}
          variant="secondary"
        >
          <i className="fas fa-arrow-left mr-2"></i>
          Înapoi la listă
        </StandardButton>
      </StandardPageLayout>
    );
  }

  if (!organization) {
    return (
      <StandardPageLayout>
        <div className="text-center py-20">
          <i className="fas fa-building text-6xl text-gray-300 mb-4"></i>
          <h2 className="text-2xl font-semibold text-gray-700 mb-2">
            Organizație negăsită
          </h2>
          <p className="text-gray-500 mb-6">
            Organizația cu ID-ul {id} nu există sau a fost ștearsă.
          </p>
          <StandardButton
            onClick={() => navigate('/organizatii')}
            variant="primary"
          >
            <i className="fas fa-arrow-left mr-2"></i>
            Înapoi la listă
          </StandardButton>
        </div>
      </StandardPageLayout>
    );
  }

  return (
    <StandardPageLayout>
      {/* Error Alert */}
      {error && (
        <StandardAlert
          type="error"
          message={error}
          onClose={() => setError(null)}
          className="mb-4"
        />
      )}

      {/* Breadcrumb */}
      <nav className="mb-6">
        <ol className="flex items-center space-x-2 text-sm">
          <li>
            <Link to="/" className="text-gray-500 hover:text-primary-600">
              <i className="fas fa-home"></i>
            </Link>
          </li>
          <li className="text-gray-400">/</li>
          <li>
            <Link to="/organizatii" className="text-gray-500 hover:text-primary-600">
              Organizații
            </Link>
          </li>
          <li className="text-gray-400">/</li>
          <li className="text-gray-900 font-medium truncate max-w-xs">
            {organization.name}
          </li>
        </ol>
      </nav>

      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
              <i className="fas fa-building text-3xl text-primary-600"></i>
            </div>

            {/* Title */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {organization.name}
              </h1>
              {organization.name_en && (
                <p className="text-lg text-gray-500 italic mt-1">
                  {organization.name_en}
                </p>
              )}
              {organization.type && (
                <span className="inline-block mt-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium">
                  {organization.type}
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          {canEdit && (
            <div className="flex gap-3">
              <StandardButton
                onClick={() => setShowEditForm(true)}
                variant="secondary"
              >
                <i className="fas fa-edit mr-2"></i>
                Editează
              </StandardButton>
              <StandardButton
                onClick={() => setShowDeleteConfirm(true)}
                variant="danger"
              >
                <i className="fas fa-trash mr-2"></i>
                Șterge
              </StandardButton>
            </div>
          )}
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          {organization.description && (
            <StandardCard>
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  <i className="fas fa-info-circle mr-2 text-primary-600"></i>
                  Despre
                </h2>
                <div className="prose max-w-none text-gray-700">
                  {organization.description.split('\n').map((paragraph, idx) => (
                    <p key={idx} className="mb-2">{paragraph}</p>
                  ))}
                </div>
              </div>
            </StandardCard>
          )}

          {/* Notes */}
          {organization.notes && canEdit && (
            <StandardCard>
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  <i className="fas fa-sticky-note mr-2 text-yellow-500"></i>
                  Note (vizibile doar pentru editori)
                </h2>
                <div className="prose max-w-none text-gray-600 bg-yellow-50 p-4 rounded-lg">
                  {organization.notes}
                </div>
              </div>
            </StandardCard>
          )}

          {/* Productions */}
          {productions.length > 0 && (
            <StandardCard>
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  <i className="fas fa-theater-masks mr-2 text-primary-600"></i>
                  Spectacole ({productions.length})
                </h2>
                <div className="space-y-3">
                  {productions.map(prod => (
                    <Link
                      key={prod.id}
                      to={`/spectacole/${prod.id}`}
                      className="block p-3 bg-gray-50 rounded-lg hover:bg-primary-50 transition-colors"
                    >
                      <div className="font-medium text-gray-900 hover:text-primary-600">
                        {prod.title}
                      </div>
                      {prod.premiere_year && (
                        <div className="text-sm text-gray-500">
                          {prod.premiere_year}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </StandardCard>
          )}

          {loadingProductions && (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Info Card */}
          <StandardCard>
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                <i className="fas fa-id-card mr-2 text-primary-600"></i>
                Informații
              </h2>
              <dl className="space-y-4">
                {(organization.city || organization.country) && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Locație</dt>
                    <dd className="mt-1 text-gray-900">
                      <i className="fas fa-map-marker-alt mr-2 text-gray-400"></i>
                      {[organization.city, organization.country].filter(Boolean).join(', ')}
                    </dd>
                  </div>
                )}

                {organization.founded_year && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Anul înființării</dt>
                    <dd className="mt-1 text-gray-900">
                      <i className="fas fa-calendar mr-2 text-gray-400"></i>
                      {organization.founded_year}
                    </dd>
                  </div>
                )}

                {organization.website && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Website</dt>
                    <dd className="mt-1">
                      <a
                        href={organization.website.startsWith('http') ? organization.website : `https://${organization.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:underline flex items-center"
                      >
                        <i className="fas fa-globe mr-2"></i>
                        {organization.website}
                        <i className="fas fa-external-link-alt ml-2 text-xs"></i>
                      </a>
                    </dd>
                  </div>
                )}

                {organization.created_at && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Adăugat</dt>
                    <dd className="mt-1 text-gray-600 text-sm">
                      <i className="fas fa-clock mr-2 text-gray-400"></i>
                      {new Date(organization.created_at).toLocaleDateString('ro-RO', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </dd>
                  </div>
                )}

                {organization.updated_at && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Ultima actualizare</dt>
                    <dd className="mt-1 text-gray-600 text-sm">
                      <i className="fas fa-sync mr-2 text-gray-400"></i>
                      {new Date(organization.updated_at).toLocaleDateString('ro-RO', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </StandardCard>

          {/* Back Button */}
          <StandardButton
            onClick={() => navigate('/organizatii')}
            variant="secondary"
            className="w-full"
          >
            <i className="fas fa-arrow-left mr-2"></i>
            Înapoi la listă
          </StandardButton>
        </div>
      </div>

      {/* Edit Form Modal */}
      {showEditForm && (
        <OrganizationForm
          organization={organization}
          onSuccess={handleEditSuccess}
          onClose={() => setShowEditForm(false)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              <i className="fas fa-exclamation-triangle text-red-500 mr-2"></i>
              Confirmare ștergere
            </h3>
            <p className="text-gray-600 mb-6">
              Sigur doriți să ștergeți organizația <strong>"{organization.name}"</strong>?
              Această acțiune nu poate fi anulată.
            </p>
            <div className="flex justify-end gap-3">
              <StandardButton
                onClick={() => setShowDeleteConfirm(false)}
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

export default OrganizationDetailPage;
