import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert, StandardTable, DateInput } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

const RegistrationLinks = () => {
  const { isAdmin } = useAuth();
  const [links, setLinks] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (isAdmin()) {
      console.log('🔄 RegistrationLinks - Starting to fetch data...');
      fetchLinks();
      fetchInstitutions();
    }
  }, [isAdmin]);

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
  };  const fetchInstitutions = async () => {
    try {
      const response = await apiAdapter.getInstitutions({ limit: 1000 });
      if (response.success) {
        // Handle different API response structures
        let allInstitutions = [];
        if (Array.isArray(response.data)) {
          allInstitutions = response.data;
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          allInstitutions = response.data.data;
        } else if (response.data?.institutions && Array.isArray(response.data.institutions)) {
          allInstitutions = response.data.institutions;
        } else {
          allInstitutions = [];
        }
        
        console.log('🏛️ RegistrationLinks - Fetched institutions:', allInstitutions.length, allInstitutions);
        setInstitutions(allInstitutions);
      }
    } catch (err) {
      console.error('Error fetching institutions:', err);
      setInstitutions([]);
    }
  };
  const handleCreateLink = async (linkData) => {
    console.log('🔍 RegistrationLinks - handleCreateLink called', linkData);
    
    try {
      setError('');
      setSuccess('');
      console.log('📤 RegistrationLinks - Calling apiAdapter.createRegistrationLink...');
      
      const response = await apiAdapter.createRegistrationLink(linkData);
      console.log('📥 RegistrationLinks - API response:', response);
      
      if (response.success) {
        setSuccess('Link-ul de înregistrare a fost creat cu succes');
        console.log('✅ RegistrationLinks - Link created successfully, fetching updated links...');
        fetchLinks();
        setShowCreateModal(false);
      } else {
        const errorMsg = response.error || 'Eroare la crearea link-ului';
        setError(errorMsg);
        console.error('❌ RegistrationLinks - API returned error:', errorMsg);
      }
    } catch (err) {
      console.error('❌ RegistrationLinks - Exception creating registration link:', err);
      setError('Eroare la crearea link-ului');
    }
  };
  const handleDeleteLink = async (linkId) => {
    if (!window.confirm('Sigur vrei să ștergi acest link de înregistrare? Această acțiune nu poate fi anulată.')) {
      return;
    }
    
    try {
      const response = await apiAdapter.deleteRegistrationLink(linkId);
      if (response.success) {
        setSuccess('Link-ul a fost șters cu succes');
        fetchLinks();
      } else {
        setError(response.error || 'Eroare la ștergerea link-ului');
      }
    } catch (err) {
      console.error('Error deleting link:', err);
      setError('Eroare la ștergerea link-ului');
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
          {value === 'admin' ? 'Administrator' : 'editor'}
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
    {      key: 'actions',
      header: 'Acțiuni',      render: (value, link) => (
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={() => handleCopyLink(link.token)}
            className="h-6 px-2 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 transition-colors flex items-center justify-center"
            title="Copiază link de înregistrare"
          >
            <i className="fas fa-copy mr-1 text-xs"></i>
            <span className="text-xs">Copiază</span>
          </button>
          {link.status === 'active' && new Date(link.expires_at) > new Date() && (
            <button
              onClick={() => handleDeleteLink(link.id)}
              className="h-6 px-2 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition-colors flex items-center justify-center"
              title="Șterge link"
            >
              <i className="fas fa-trash text-xs"></i>
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <AdminLayout 
      title="Link-uri de înregistrare" 
      subtitle="Creează și gestionează link-uri unice pentru înregistrarea editorilor"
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
                  Link-urile de înregistrare permit crearea de conturi de editor fără necesitatea aprobării manuale. 
                  Utilizatorii care se înregistrează folosind aceste link-uri vor fi automat aprobați și atribuiți instituției specificate.
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                  <div className="flex">
                    <i className="fas fa-exclamation-triangle text-yellow-400 mr-2 mt-0.5"></i>
                    <div className="text-sm text-yellow-700">
                      <strong>Important:</strong> Distribuiți aceste link-uri doar persoanelor de încredere, 
                      deoarece oricine are acces la link poate crea un cont de editor pentru instituția specificată.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </StandardCard>        {/* Actions */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Link-uri active ({links.filter(link => link.status === 'active' && new Date(link.expires_at) > new Date()).length})
            </h2>
            <p className="text-sm text-gray-500">
              Gestionează link-urile de înregistrare pentru editori
            </p>
          </div>
          <StandardButton
            variant="primary"
            onClick={() => setShowCreateModal(true)}
            className="w-full sm:w-auto"
          >
            <i className="fas fa-plus mr-2"></i>
            Creează link nou
          </StandardButton>
        </div>{/* Links Table */}
        <StandardCard>
          <div className="p-6">
            {/* Desktop Table View */}
            <div className="hidden md:block">
              <StandardTable
                data={links}
                columns={linkColumns}
                loading={loading}
                emptyMessage="Nu există link-uri de înregistrare"
              />
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden">
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="border border-gray-200 rounded-lg p-4 animate-pulse">
                      <div className="space-y-3">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                        <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : links.length === 0 ? (
                <div className="text-center py-12">
                  <i className="fas fa-link text-gray-300 text-4xl mb-4"></i>
                  <p className="text-gray-500 text-lg">Nu există link-uri de înregistrare</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {links.map((link) => (
                    <div key={link.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      {/* Link Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {(() => {
                              const institution = institutions.find(inst => inst.id === link.institution_id);
                              return institution ? institution.name : 'Instituție necunoscută';
                            })()}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {(() => {
                              const institution = institutions.find(inst => inst.id === link.institution_id);
                              return institution ? institution.short_name : '';
                            })()}
                          </div>
                        </div>
                        <div className="flex-shrink-0 ml-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            link.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            <i className={`${link.role === 'admin' ? 'fas fa-crown' : 'fas fa-user-shield'} mr-1`}></i>
                            {link.role === 'admin' ? 'Admin' : 'editor'}
                          </span>
                        </div>
                      </div>

                      {/* Link Details */}
                      <div className="space-y-2 mb-4">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-500">Status:</span>
                          <span>{getStatusBadge(link.status, link.expires_at)}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Utilizări:</span>
                          <span className="text-gray-900">
                            {link.uses_count} / {link.max_uses || '∞'}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Expiră:</span>
                          <span className="text-gray-900">
                            {link.expires_at ? new Date(link.expires_at).toLocaleDateString('ro-RO') : 'Niciodată'}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Creat:</span>
                          <span className="text-gray-900">
                            {new Date(link.created_at).toLocaleDateString('ro-RO')}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleCopyLink(link.token)}
                          className="flex-1 h-8 bg-blue-600 text-white px-2 rounded-md text-xs font-medium hover:bg-blue-700 transition-colors flex items-center justify-center"
                        >
                          <i className="fas fa-copy mr-1 text-xs"></i>
                          <span className="text-xs">Copiază</span>
                        </button>
                        {link.status === 'active' && new Date(link.expires_at) > new Date() && (
                          <button
                            onClick={() => handleDeleteLink(link.id)}
                            className="w-8 h-8 bg-red-600 text-white rounded-md text-xs hover:bg-red-700 transition-colors flex items-center justify-center"
                            title="Șterge link"
                          >
                            <i className="fas fa-trash text-xs"></i>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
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
    role: 'editor',
    max_uses: '',
    expires_at: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Log institutions received by modal
  useEffect(() => {
    console.log('🏛️ CreateLinkModal - Received institutions:', {
      count: institutions?.length || 0,
      isArray: Array.isArray(institutions),
      institutions: institutions
    });
  }, [institutions]);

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
    
    console.log('🔍 CreateLinkModal - handleSubmit called', {
      formData,
      institution_id: formData.institution_id
    });
    
    if (!formData.institution_id) {
      setError('Instituția este obligatorie');
      console.log('❌ CreateLinkModal - Validation failed: institution_id is empty');
      return;
    }

    setLoading(true);
    setError('');
    console.log('⏳ CreateLinkModal - Starting link creation...');
    
    try {
      const payload = {
        ...formData,
        max_uses: formData.max_uses ? parseInt(formData.max_uses) : null
      };
      console.log('📤 CreateLinkModal - Sending payload:', payload);
      
      await onSubmit(payload);
      console.log('✅ CreateLinkModal - Link created successfully');
    } catch (err) {
      console.error('❌ CreateLinkModal - Error creating link:', err);
      setError('Eroare la crearea link-ului');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Creează link de înregistrare
            </h3>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 p-2"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
          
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
                <option value="editor">editor</option>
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
              </label>              <DateInput
                name="expires_at"
                value={formData.expires_at}
                onChange={(e) => setFormData(prev => ({ ...prev, expires_at: e.target.value }))}
                placeholder="Selectează data expirării"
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
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 mt-6">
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
                className="w-full sm:w-auto"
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
