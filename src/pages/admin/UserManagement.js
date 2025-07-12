import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert, StandardTable } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

const UserManagement = () => {
  const { user, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [filters, setFilters] = useState({
    status: searchParams.get('filter') || 'all', // all, pending, active, inactive
    role: 'all', // all, admin, moderator
    institution: 'all'
  });  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // Fetch data when component mounts or filters change
  useEffect(() => {
    if (isAdmin()) {
      fetchUsers();
      fetchInstitutions();
    }
  }, [filters, isAdmin]);

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await apiAdapter.getUsers(filters);
      if (response.success) {
        setUsers(response.data);
      } else {
        setError('Nu s-au putut încărca utilizatorii');
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Eroare la încărcarea utilizatorilor');
    } finally {
      setLoading(false);
    }
  };

  const fetchInstitutions = async () => {
    try {
      const response = await apiAdapter.getInstitutions({ limit: 1000 });
      if (response.success) {
        setInstitutions(response.data.institutions || []);
      }
    } catch (err) {
      console.error('Error fetching institutions:', err);
    }
  };

  const handleApproveUser = async (userId) => {
    try {
      const response = await apiAdapter.approveUser(userId);
      if (response.success) {
        setSuccess('Utilizatorul a fost aprobat cu succes');
        fetchUsers();
        setShowApprovalModal(false);
      } else {
        setError(response.error || 'Eroare la aprobarea utilizatorului');
      }
    } catch (err) {
      console.error('Error approving user:', err);
      setError('Eroare la aprobarea utilizatorului');
    }
  };

  const handleRejectUser = async (userId) => {
    try {
      const response = await apiAdapter.rejectUser(userId);
      if (response.success) {
        setSuccess('Utilizatorul a fost respins');
        fetchUsers();
        setShowApprovalModal(false);
      } else {
        setError(response.error || 'Eroare la respingerea utilizatorului');
      }
    } catch (err) {
      console.error('Error rejecting user:', err);
      setError('Eroare la respingerea utilizatorului');
    }
  };

  const handleDeactivateUser = async (userId) => {
    try {
      const response = await apiAdapter.deactivateUser(userId);
      if (response.success) {
        setSuccess('Utilizatorul a fost dezactivat');
        fetchUsers();
      } else {
        setError(response.error || 'Eroare la dezactivarea utilizatorului');
      }
    } catch (err) {
      console.error('Error deactivating user:', err);
      setError('Eroare la dezactivarea utilizatorului');
    }
  };

  const handleActivateUser = async (userId) => {
    try {
      const response = await apiAdapter.activateUser(userId);
      if (response.success) {
        setSuccess('Utilizatorul a fost activat');
        fetchUsers();
      } else {
        setError(response.error || 'Eroare la activarea utilizatorului');
      }
    } catch (err) {
      console.error('Error activating user:', err);
      setError('Eroare la activarea utilizatorului');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-800', text: 'În așteptare', icon: 'fas fa-clock' },
      active: { color: 'bg-green-100 text-green-800', text: 'Activ', icon: 'fas fa-check-circle' },
      inactive: { color: 'bg-red-100 text-red-800', text: 'Inactiv', icon: 'fas fa-times-circle' },
      rejected: { color: 'bg-gray-100 text-gray-800', text: 'Respins', icon: 'fas fa-ban' }
    };
    const badge = badges[status] || badges.inactive;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        <i className={`${badge.icon} mr-1`}></i>
        {badge.text}
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const badges = {
      admin: { color: 'bg-purple-100 text-purple-800', text: 'Administrator', icon: 'fas fa-crown' },
      moderator: { color: 'bg-blue-100 text-blue-800', text: 'Moderator', icon: 'fas fa-user-shield' },
      user: { color: 'bg-gray-100 text-gray-800', text: 'Utilizator', icon: 'fas fa-user' }
    };
    const badge = badges[role] || badges.user;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        <i className={`${badge.icon} mr-1`}></i>
        {badge.text}
      </span>
    );
  };

  const filteredUsers = users.filter(user => {
    if (filters.status !== 'all' && user.status !== filters.status) return false;
    if (filters.role !== 'all' && user.role !== filters.role) return false;
    if (filters.institution !== 'all' && user.institution_id !== filters.institution) return false;
    return true;
  });

  const userColumns = [
    {
      key: 'name',
      header: 'Nume',
      render: (value, user) => (
        <div className="flex items-center">
          <div className="flex-shrink-0 h-8 w-8">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-primary-500 to-primary-600 flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {(user.name || user.email || 'U').charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-gray-900">{user.name || user.email}</div>
            <div className="text-sm text-gray-500">{user.email}</div>
          </div>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Rol',
      render: (value) => getRoleBadge(value)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(value)
    },
    {
      key: 'institution',
      header: 'Instituție',
      render: (value, user) => {
        const institution = institutions.find(inst => inst.id === user.institution_id);
        return institution ? (
          <span className="text-sm text-gray-900">{institution.name}</span>
        ) : (
          <span className="text-sm text-gray-400">-</span>
        );
      }
    },
    {
      key: 'created_at',
      header: 'Data înregistrării',
      render: (value) => new Date(value).toLocaleDateString('ro-RO')
    },
    {
      key: 'actions',
      header: 'Acțiuni',
      render: (value, user) => (
        <div className="flex space-x-2">
          {user.status === 'pending' && (
            <>
              <StandardButton
                size="small"
                variant="success"
                onClick={() => {
                  setSelectedUser(user);
                  setShowApprovalModal(true);
                }}
              >
                <i className="fas fa-check mr-1"></i>
                Aprobă
              </StandardButton>
              <StandardButton
                size="small"
                variant="danger"
                onClick={() => handleRejectUser(user.id)}
              >
                <i className="fas fa-times mr-1"></i>
                Respinge
              </StandardButton>
            </>
          )}
          {user.status === 'active' && user.role !== 'admin' && (
            <StandardButton
              size="small"
              variant="warning"
              onClick={() => handleDeactivateUser(user.id)}
            >
              <i className="fas fa-pause mr-1"></i>
              Dezactivează
            </StandardButton>
          )}
          {user.status === 'inactive' && (
            <StandardButton
              size="small"
              variant="success"
              onClick={() => handleActivateUser(user.id)}
            >
              <i className="fas fa-play mr-1"></i>
              Activează
            </StandardButton>
          )}
        </div>
      )
    }
  ];

  return (
    <AdminLayout 
      title="Gestionare utilizatori" 
      subtitle="Administrează utilizatori, moderatori și permisiuni"
    >
      <div className="space-y-6">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}

        {/* Filters and Actions */}
        <StandardCard>
          <div className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="flex flex-wrap items-center space-x-4 space-y-2 lg:space-y-0">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                    className="rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm"
                  >
                    <option value="all">Toate</option>
                    <option value="pending">În așteptare</option>
                    <option value="active">Activ</option>
                    <option value="inactive">Inactiv</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                  <select
                    value={filters.role}
                    onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value }))}
                    className="rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm"
                  >
                    <option value="all">Toate</option>
                    <option value="admin">Administrator</option>
                    <option value="moderator">Moderator</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Instituție</label>
                  <select
                    value={filters.institution}
                    onChange={(e) => setFilters(prev => ({ ...prev, institution: e.target.value }))}
                    className="rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm"
                  >
                    <option value="all">Toate</option>
                    {institutions.map(institution => (
                      <option key={institution.id} value={institution.id}>
                        {institution.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex space-x-2">
                <StandardButton
                  variant="primary"
                  onClick={() => setShowCreateModal(true)}
                >
                  <i className="fas fa-user-plus mr-2"></i>
                  Creează moderator
                </StandardButton>
                <StandardButton
                  variant="secondary"
                  onClick={() => window.location.href = '/admin/registration-links'}
                >
                  <i className="fas fa-link mr-2"></i>
                  Link-uri înregistrare
                </StandardButton>
              </div>
            </div>
          </div>
        </StandardCard>

        {/* Users Table */}
        <StandardCard>
          <div className="p-6">
            <StandardTable
              data={filteredUsers}
              columns={userColumns}
              loading={loading}
              emptyMessage="Nu există utilizatori"
            />
          </div>
        </StandardCard>
      </div>

      {/* Approval Modal */}
      {showApprovalModal && selectedUser && (
        <ApprovalModal
          user={selectedUser}
          institutions={institutions}
          onApprove={handleApproveUser}
          onReject={handleRejectUser}
          onClose={() => {
            setShowApprovalModal(false);
            setSelectedUser(null);
          }}
        />
      )}

      {/* Create Moderator Modal */}
      {showCreateModal && (
        <CreateModeratorModal
          institutions={institutions}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchUsers();
            setSuccess('Moderatorul a fost creat cu succes');
          }}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </AdminLayout>
  );
};

// Approval Modal Component
const ApprovalModal = ({ user, institutions, onApprove, onReject, onClose }) => {
  const [selectedInstitution, setSelectedInstitution] = useState(user.institution_id || '');
  const [role, setRole] = useState('moderator');

  const handleApprove = () => {
    onApprove(user.id, { institution_id: selectedInstitution, role });
  };

  const institution = institutions.find(inst => inst.id === user.institution_id);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Aprobă utilizatorul
          </h3>
          
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600">Utilizator:</p>
              <p className="font-medium">{user.name || user.email}</p>
            </div>
            
            {institution && (
              <div>
                <p className="text-sm text-gray-600">Instituția selectată:</p>
                <p className="font-medium">{institution.name}</p>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rol
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              >
                <option value="moderator">Moderator</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>
          
          <div className="flex space-x-3 mt-6">
            <StandardButton
              variant="success"
              onClick={handleApprove}
              className="flex-1"
            >
              <i className="fas fa-check mr-2"></i>
              Aprobă
            </StandardButton>
            <StandardButton
              variant="danger"
              onClick={() => onReject(user.id)}
              className="flex-1"
            >
              <i className="fas fa-times mr-2"></i>
              Respinge
            </StandardButton>
            <StandardButton
              variant="ghost"
              onClick={onClose}
            >
              Anulează
            </StandardButton>
          </div>
        </div>
      </div>
    </div>
  );
};

// Create Moderator Modal Component
const CreateModeratorModal = ({ institutions, onSuccess, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    institution_id: '',
    role: 'moderator'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.institution_id) {
      setError('Toate câmpurile sunt obligatorii');
      return;
    }

    setLoading(true);
    try {
      const response = await apiAdapter.createModerator(formData);
      if (response.success) {
        onSuccess();
      } else {
        setError(response.error || 'Eroare la crearea moderatorului');
      }
    } catch (err) {
      console.error('Error creating moderator:', err);
      setError('Eroare la crearea moderatorului');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Creează moderator
          </h3>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nume
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Instituție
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
            
            <div className="flex space-x-3 mt-6">
              <StandardButton
                type="submit"
                variant="primary"
                loading={loading}
                className="flex-1"
              >
                <i className="fas fa-user-plus mr-2"></i>
                Creează moderator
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

export default UserManagement;
