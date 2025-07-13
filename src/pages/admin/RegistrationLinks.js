import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert, StandardTable } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

const RegistrationLinks = () => {
  const { isAdmin } = useAuth();
  const [links, setLinks] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  useEffect(() => {
    fetchLinks();
    fetchInstitutions();
  }, []);

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const fetchLinks = async () => {
    try {
      setLoading(true);
      const response = await apiAdapter.getRegistrationLinks();
      if (response.success) {
        setLinks(response.data);
      } else {
        setError('Nu s-au putut încărca link-urile');
      }
    } catch (err) {
      console.error('Error fetching registration links:', err);
      setError('Eroare la încărcarea link-urilor');
    } finally {
      setLoading(false);
    }
  };
  const fetchInstitutions = async () => {
    try {
      const response = await apiAdapter.getInstitutions({ limit: 1000 });
      if (response.success) {
        setInstitutions(response.data || []);
      }
    } catch (err) {
      console.error('Error fetching institutions:', err);
    }
  };

  const handleCreateLink = async (linkData) => {
    try {
      const response = await apiAdapter.createRegistrationLink(linkData);
      if (response.success) {
        setSuccess('Link-ul de înregistrare a fost creat cu succes');
        fetchLinks();
        setShowCreateModal(false);
      } else {
        setError(response.error || 'Eroare la crearea link-ului');
      }
    } catch (err) {
      console.error('Error creating registration link:', err);
      setError('Eroare la crearea link-ului');
    }
  };

  const handleDeactivateLink = async (linkId) => {
    try {
      const response = await apiAdapter.deactivateRegistrationLink(linkId);
      if (response.success) {
        setSuccess('Link-ul a fost dezactivat');
        fetchLinks();
      } else {
        setError(response.error || 'Eroare la dezactivarea link-ului');
      }
    } catch (err) {
      console.error('Error deactivating link:', err);
      setError('Eroare la dezactivarea link-ului');
    }
  };

  const handleCopyLink = (linkToken) => {
    const fullLink = `${window.location.origin}/register?token=${linkToken}`;
    navigator.clipboard.writeText(fullLink).then(() => {
      setSuccess('Link-ul a fost copiat în clipboard');
    });
  };

  const getStatusBadge = (status, expiresAt) => {
    if (status === 'inactive') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <i className="fas fa-times-circle mr-1"></i>
          Inactiv
        </span>
      );
    }
    
    if (new Date(expiresAt) < new Date()) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          <i className="fas fa-clock mr-1"></i>
          Expirat
        </span>
      );
    }
    
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <i className="fas fa-check-circle mr-1"></i>
        Activ
      </span>
    );
  };

  const linkColumns = [
    {
      key: 'institution',
      header: 'Instituție',
      render: (value, link) => {
        const institution = institutions.find(inst => inst.id === link.institution_id);
        return institution ? (
          <div>
            <div className="text-sm font-medium text-gray-900">{institution.name}</div>
            <div className="text-sm text-gray-500">{institution.short_name}</div>
          </div>
        ) : (
          <span className="text-sm text-gray-400">Instituție necunoscută</span>
        );
      }
    },
    {
      key: 'role',
      header: 'Rol',
      render: (value) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          value === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
        }`}>
          <i className={`${value === 'admin' ? 'fas fa-crown' : 'fas fa-user-shield'} mr-1`}></i>
          {value === 'admin' ? 'Administrator' : 'Moderator'}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, link) => getStatusBadge(value, link.expires_at)
    },
    {
      key: 'uses_count',
      header: 'Utilizări',
      render: (value, link) => (
        <span className="text-sm text-gray-900">
          {value} / {link.max_uses || '∞'}
        </span>
      )
    },
    {
      key: 'expires_at',
      header: 'Expiră la',
      render: (value) => value ? new Date(value).toLocaleDateString('ro-RO') : 'Niciodată'
    },
    {
      key: 'created_at',
      header: 'Creat la',
      render: (value) => new Date(value).toLocaleDateString('ro-RO')
    },
    {
      key: 'actions',
      header: 'Acțiuni',
      render: (value, link) => (
        <div className="flex space-x-2">
          <StandardButton
            size="small"
            variant="primary"
            onClick={() => handleCopyLink(link.token)}
          >
            <i className="fas fa-copy mr-1"></i>
            Copiază link
          </StandardButton>
          {link.status === 'active' && new Date(link.expires_at) > new Date() && (
            <StandardButton
              size="small"
              variant="warning"
              onClick={() => handleDeactivateLink(link.id)}
            >
              <i className="fas fa-ban mr-1"></i>
              Dezactivează
            </StandardButton>
          )}
        </div>
      )
    }
  ];

  return (
    <AdminLayout 
      title="Link-uri de înregistrare" 
      subtitle="Creează și gestionează link-uri unice pentru înregistrarea moderatorilor"
    >
      <div className="space-y-6">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}

        {/* Info Card */}
        <StandardCard>
          <div className="p-6">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <i className="fas fa-info-circle text-blue-500 text-xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Despre link-urile de înregistrare
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Link-urile de înregistrare permit crearea de conturi de moderator fără necesitatea aprobării manuale. 
                  Utilizatorii care se înregistrează folosind aceste link-uri vor fi automat aprobați și atribuiți instituției specificate.
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                  <div className="flex">
                    <i className="fas fa-exclamation-triangle text-yellow-400 mr-2 mt-0.5"></i>
                    <div className="text-sm text-yellow-700">
                      <strong>Important:</strong> Distribuiți aceste link-uri doar persoanelor de încredere, 
                      deoarece oricine are acces la link poate crea un cont de moderator pentru instituția specificată.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </StandardCard>

        {/* Actions */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Link-uri active ({links.filter(link => link.status === 'active' && new Date(link.expires_at) > new Date()).length})
            </h2>
            <p className="text-sm text-gray-500">
              Gestionează link-urile de înregistrare pentru moderatori
            </p>
          </div>
          <StandardButton
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >
            <i className="fas fa-plus mr-2"></i>
            Creează link nou
          </StandardButton>
        </div>

        {/* Links Table */}
        <StandardCard>
          <div className="p-6">
            <StandardTable
              data={links}
              columns={linkColumns}
              loading={loading}
              emptyMessage="Nu există link-uri de înregistrare"
            />
          </div>
        </StandardCard>
      </div>

      {/* Create Link Modal */}
      {showCreateModal && (
        <CreateLinkModal
          institutions={institutions}
          onSubmit={handleCreateLink}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </AdminLayout>
  );
};

// Create Link Modal Component
const CreateLinkModal = ({ institutions, onSubmit, onClose }) => {
  const [formData, setFormData] = useState({
    institution_id: '',
    role: 'moderator',
    max_uses: '',
    expires_at: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Set default expiration to 30 days from now
  useEffect(() => {
    const defaultExpiration = new Date();
    defaultExpiration.setDate(defaultExpiration.getDate() + 30);
    setFormData(prev => ({
      ...prev,
      expires_at: defaultExpiration.toISOString().split('T')[0]
    }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.institution_id) {
      setError('Instituția este obligatorie');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        ...formData,
        max_uses: formData.max_uses ? parseInt(formData.max_uses) : null
      });
    } catch (err) {
      setError('Eroare la crearea link-ului');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Creează link de înregistrare
          </h3>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Instituție *
              </label>
              <select
                value={formData.institution_id}
                onChange={(e) => setFormData(prev => ({ ...prev, institution_id: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                required
              >
                <option value="">Selectează instituția</option>
                {institutions.map(institution => (
                  <option key={institution.id} value={institution.id}>
                    {institution.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rol
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              >
                <option value="moderator">Moderator</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Număr maxim de utilizări
              </label>
              <input
                type="number"
                min="1"
                value={formData.max_uses}
                onChange={(e) => setFormData(prev => ({ ...prev, max_uses: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                placeholder="Nelimitat"
              />
              <p className="text-xs text-gray-500 mt-1">
                Lasă gol pentru utilizări nelimitate
              </p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data expirării
              </label>
              <input
                type="date"
                value={formData.expires_at}
                onChange={(e) => setFormData(prev => ({ ...prev, expires_at: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descriere (opțional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows="2"
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                placeholder="Descriere pentru a identifica link-ul..."
              />
            </div>
            
            <div className="flex space-x-3 mt-6">
              <StandardButton
                type="submit"
                variant="primary"
                loading={loading}
                className="flex-1"
              >
                <i className="fas fa-link mr-2"></i>
                Creează link
              </StandardButton>
              <StandardButton
                type="button"
                variant="ghost"
                onClick={onClose}
                disabled={loading}
              >
                Anulează
              </StandardButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegistrationLinks;
