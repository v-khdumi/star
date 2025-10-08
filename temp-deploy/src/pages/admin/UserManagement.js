import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert, StandardTable } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

const UserManagement = () => {
  const { isAdmin, user: currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [adminConfig, setAdminConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  
  const [filters, setFilters] = useState({
    status: searchParams.get('filter') || 'all', // all, pending, active, inactive
    role: 'all', // all, admin, editor
    institution: 'all'
  });
  
  const [showCreateModal, setShowCreateModal] = useState({ type: 'editor', show: false });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      
      // Map frontend filter names to backend parameter names
      const apiFilters = {
        ...filters,
        institution_id: filters.institution !== 'all' ? filters.institution : undefined
      };
      
      // Remove the old 'institution' key
      delete apiFilters.institution;
      
      console.log('🔍 UserManagement - Sending filters to API:', apiFilters);
      
      const response = await apiAdapter.getUsers(apiFilters);
      if (response.success) {
        console.log('🔍 UserManagement - Received users:', response.data?.length);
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
  }, [filters]);  const fetchInstitutions = useCallback(async () => {
    try {
      const response = await apiAdapter.getInstitutions({ limit: 1000 });
      if (response.success) {
        // Handle different API response structures
        let allInstitutions = [];
        if (Array.isArray(response.data)) {
          allInstitutions = response.data;
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          allInstitutions = response.data.data; // Backend structure: {success: true, data: [...]}
        } else if (response.data?.institutions && Array.isArray(response.data.institutions)) {
          allInstitutions = response.data.institutions; // Alternative structure
        } else {
          allInstitutions = [];
        }
        
        console.log('🏛️ UserManagement - Fetched institutions:', allInstitutions.length);
        setInstitutions(allInstitutions);
      }
    } catch (err) {
      console.error('Error fetching institutions:', err);
      setInstitutions([]); // Ensure it's always an array
    }
  }, []);

  const fetchAdminConfig = useCallback(async () => {
    try {
      const response = await apiAdapter.getAdminConfig();
      if (response.success) {
        setAdminConfig(response.data);
        console.log('⚙️ Admin config fetched:', response.data);
      }
    } catch (err) {
      console.error('Error fetching admin config:', err);
      // Set fallback config
      setAdminConfig({ defaultAdminEmail: 'test@admin.com' });
    }
  }, []);  // Fetch data when component mounts or filters change
  useEffect(() => {
    if (isAdmin()) {
      fetchUsers();
      fetchInstitutions();
      fetchAdminConfig();
    }
  }, [isAdmin, fetchUsers, fetchInstitutions, fetchAdminConfig]);
  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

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
    }  };

  // Helper function to check if user can be deleted
  const canDeleteUser = (user) => {
    console.log('🔍 canDeleteUser check:', {
      user: { email: user?.email, status: user?.status, role_name: user?.role_name },
      hasAdminConfig: !!adminConfig,
      hasCurrentUser: !!currentUser,
      mainAdminEmail: adminConfig?.defaultAdminEmail,
      isCurrentUserMainAdmin: currentUser?.email === adminConfig?.defaultAdminEmail
    });
    
    if (!adminConfig || !currentUser) {
      console.log('❌ No adminConfig or currentUser');
      return false;
    }
    
    const mainAdminEmail = adminConfig.defaultAdminEmail;
    const isCurrentUserMainAdmin = currentUser.email === mainAdminEmail;
    
    // Cannot delete the main admin
    if (user.email === mainAdminEmail) {
      console.log('❌ Cannot delete main admin');
      return false;
    }
    
    // Main admin can delete anyone except themselves
    if (isCurrentUserMainAdmin) {
      console.log('✅ Main admin can delete anyone');
      return true;
    }
    
    // Non-main admins can delete rejected users and editors, but not administrators
    if (user.status === 'rejected') {
      console.log('✅ Can delete rejected user');
      return true;
    }
    
    if (user.role_name && user.role_name.toLowerCase() === 'editor') {
      console.log('✅ Can delete editor');
      return true;
    }
    
    console.log('❌ Cannot delete this user');
    // Cannot delete administrators if not main admin
    return false;
  };// Helper function to check if user can have password reset
  const canResetPassword = (user) => {
    if (!adminConfig) return false;
    
    // Cannot reset password for the initial admin from environment variables
    const mainAdminEmail = adminConfig.defaultAdminEmail;
    return user.email !== mainAdminEmail;
  };

  const handleDeleteUser = async (userId, userEmail, user) => {
    // Additional safety check
    if (!canDeleteUser(user)) {
      alert('❌ Nu puteți șterge acest utilizator din motive de securitate.');
      return;
    }

    if (!window.confirm(`⚠️ ATENȚIE: Această acțiune este PERMANENTĂ!\n\nSigur doriți să ștergeți complet utilizatorul "${userEmail}"?\n\nToate datele asociate vor fi pierdute definitiv.`)) {
      return;
    }

    try {
      const response = await apiAdapter.deleteUser(userId);
      if (response.success) {
        setSuccess(`Utilizatorul ${userEmail} a fost șters cu succes`);
        fetchUsers();
      } else {
        setError(response.error || 'Eroare la ștergerea utilizatorului');
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      setError('Eroare la ștergerea utilizatorului');
    }
  };

  const handleResetUserPassword = async (userId, userEmail, user) => {
    // Don't allow password reset for the initial admin user
    if (!canResetPassword(user)) {
      alert('❌ Nu puteți reseta parola administratorului inițial din motive de securitate.');
      return;
    }

    if (!window.confirm(`Sigur doriți să resetați parola pentru utilizatorul ${userEmail}?`)) {
      return;
    }

    try {
      const response = await apiAdapter.resetUserPassword(userId);
      if (response.success) {
        // Display the temporary password to the admin
        const tempPassword = response.data?.temporaryPassword;
        if (tempPassword) {
          alert(`✅ Parola a fost resetată cu succes!\n\n🔑 Parola temporară nouă: ${tempPassword}\n\n📧 Email utilizator: ${userEmail}\n\n⚠️ Utilizatorul trebuie să-și schimbe parola la prima autentificare.\n\n🔒 Vă rugăm să comunicați această parolă în siguranță utilizatorului.`);
        } else {
          alert('✅ Parola a fost resetată cu succes! Verificați logurile pentru parola temporară.');
        }
        setSuccess(`Parola pentru ${userEmail} a fost resetată cu succes`);
        fetchUsers();
      } else {
        setError(response.error || 'Eroare la resetarea parolei');
      }
    } catch (err) {
      console.error('Error resetting user password:', err);
      setError('Eroare la resetarea parolei utilizatorului');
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
  };  const getRoleBadge = (role_name) => {
    const badges = {
      'Administrator': { color: 'bg-purple-100 text-purple-800', text: 'Administrator', icon: 'fas fa-crown' },
      'admin': { color: 'bg-purple-100 text-purple-800', text: 'Administrator', icon: 'fas fa-crown' },
      'editor': { color: 'bg-blue-100 text-blue-800', text: 'Editor', icon: 'fas fa-user-shield' },
      'user': { color: 'bg-gray-100 text-gray-800', text: 'Utilizator', icon: 'fas fa-user' }
    };
    const badge = badges[role_name] || badges.user;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        <i className={`${badge.icon} mr-1`}></i>
        {badge.text}
      </span>
    );
  };  const filteredUsers = users.filter(user => {
    if (filters.status !== 'all' && user.status !== filters.status) return false;
    
    // Fix role filtering to work with role_name from backend
    if (filters.role !== 'all') {
      if (filters.role === 'admin' && !['Administrator', 'admin'].includes(user.role_name)) return false;
      if (filters.role === 'editor' && user.role_name !== 'editor') return false;
    }
    
    if (filters.institution !== 'all' && String(user.institution_id) !== String(filters.institution)) return false;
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
    },    {
      key: 'role',
      header: 'Rol',
      render: (value, user) => getRoleBadge(user.role_name)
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
    },    {
      key: 'actions',
      header: 'Acțiuni',
      render: (value, user) => (
        <div className="flex flex-col space-y-1 min-w-0">
          {user.status === 'pending' && (
            <div className="flex space-x-1">
              <StandardButton
                size="sm"
                variant="success"
                onClick={() => {
                  setSelectedUser(user);
                  setShowApprovalModal(true);
                }}
                className="px-2 py-1 text-xs"
              >
                <i className="fas fa-check mr-1"></i>
                <span className="hidden xl:inline">Aprobă</span>
                <span className="xl:hidden">✓</span>
              </StandardButton>
              <StandardButton
                size="sm"
                variant="danger"
                onClick={() => handleRejectUser(user.id)}
                className="px-2 py-1 text-xs"
              >
                <i className="fas fa-times mr-1"></i>
                <span className="hidden xl:inline">Respinge</span>
                <span className="xl:hidden">✕</span>
              </StandardButton>
            </div>
          )}
          
          {user.status === 'active' && user.role !== 'admin' && (
            <div className="flex space-x-1">
              <StandardButton
                size="sm"
                variant="warning"
                onClick={() => handleDeactivateUser(user.id)}
                className="px-2 py-1 text-xs"
              >
                <i className="fas fa-pause mr-1"></i>
                <span className="hidden xl:inline">Dezactivează</span>
                <span className="xl:hidden">⏸</span>
              </StandardButton>
              {canResetPassword(user) && (
                <StandardButton
                  size="sm"
                  variant="secondary"
                  onClick={() => handleResetUserPassword(user.id, user.email, user)}
                  className="px-2 py-1 text-xs"
                >
                  <i className="fas fa-key mr-1"></i>
                  <span className="hidden xl:inline">Reset</span>
                  <span className="xl:hidden">🔑</span>
                </StandardButton>
              )}
            </div>
          )}
          
          {user.status === 'inactive' && (
            <div className="flex flex-col space-y-1">
              <StandardButton
                size="sm"
                variant="success"
                onClick={() => handleActivateUser(user.id)}
                className="px-2 py-1 text-xs w-full"
              >
                <i className="fas fa-play mr-1"></i>
                <span className="hidden xl:inline">Activează</span>
                <span className="xl:hidden">▶</span>
              </StandardButton>
              {canResetPassword(user) && (
                <StandardButton
                  size="sm"
                  variant="secondary"
                  onClick={() => handleResetUserPassword(user.id, user.email, user)}
                  className="px-2 py-1 text-xs w-full"
                >
                  <i className="fas fa-key mr-1"></i>
                  <span className="hidden xl:inline">Reset parolă</span>
                  <span className="xl:hidden">🔑</span>
                </StandardButton>
              )}
            </div>
          )}
          
          {user.status === 'active' && user.role === 'admin' && canResetPassword(user) && (
            <StandardButton
              size="sm"
              variant="secondary"
              onClick={() => handleResetUserPassword(user.id, user.email, user)}
              className="px-2 py-1 text-xs w-full"
            >
              <i className="fas fa-key mr-1"></i>
              <span className="hidden xl:inline">Reset parolă</span>
              <span className="xl:hidden">🔑</span>
            </StandardButton>
          )}
          
          {(user.status === 'active' || user.status === 'inactive' || user.status === 'rejected') && canDeleteUser(user) && (
            <StandardButton
              size="sm"
              variant="danger"
              onClick={() => handleDeleteUser(user.id, user.email, user)}
              className="px-2 py-1 text-xs w-full"
            >
              <i className="fas fa-trash mr-1"></i>
              <span className="hidden xl:inline">Șterge</span>
              <span className="xl:hidden">🗑</span>
            </StandardButton>
          )}
        </div>
      )
    }
  ];
  return (
    <AdminLayout 
      title="Gestionare utilizatori" 
      subtitle="Administrează utilizatori, editori și permisiuni"
    >
      <div className="space-y-4 sm:space-y-6 max-w-full overflow-hidden">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}        {/* Filters and Actions - Mobile Optimized */}
        <StandardCard>
          <div className="p-3 sm:p-4 md:p-6">
            <div className="space-y-4">
              {/* Header */}
              <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                    Utilizatori ({filteredUsers.length})
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">Gestionează utilizatorii platformei</p>
                </div>                
                <div className="flex flex-col space-y-2 sm:space-y-0 sm:flex-row sm:space-x-2 flex-shrink-0">
                  <StandardButton
                    variant="primary"
                    onClick={() => setShowCreateModal({ type: 'editor', show: true })}
                    className="w-full sm:w-auto text-xs sm:text-sm px-3 py-2"
                  >
                    <i className="fas fa-user-plus mr-1 sm:mr-2"></i>
                    <span className="hidden sm:inline">Creează editor</span>
                    <span className="sm:hidden">Editor nou</span>
                  </StandardButton>
                  <StandardButton
                    variant="success"
                    onClick={() => setShowCreateModal({ type: 'admin', show: true })}
                    className="w-full sm:w-auto text-xs sm:text-sm px-3 py-2"
                  >
                    <i className="fas fa-crown mr-1 sm:mr-2"></i>
                    <span className="hidden sm:inline">Creează admin</span>
                    <span className="sm:hidden">Admin nou</span>
                  </StandardButton>
                  <StandardButton
                    variant="secondary"
                    onClick={() => window.location.href = '/admin/registration-links'}
                    className="w-full sm:w-auto text-xs sm:text-sm px-3 py-2"
                  >
                    <i className="fas fa-link mr-1 sm:mr-2"></i>
                    <span className="hidden sm:inline">Link-uri înregistrare</span>
                    <span className="sm:hidden">Link-uri</span>
                  </StandardButton>
                </div>
              </div>

              {/* Filters - Mobile Responsive */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="min-w-0">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
                  >
                    <option value="all">Toate</option>
                    <option value="pending">În așteptare</option>
                    <option value="active">Activ</option>
                    <option value="inactive">Inactiv</option>
                  </select>
                </div>
                
                <div className="min-w-0">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Rol</label>
                  <select
                    value={filters.role}
                    onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
                  >
                    <option value="all">Toate</option>
                    <option value="admin">Administrator</option>
                    <option value="editor">Editor</option>
                  </select>
                </div>
                
                <div className="min-w-0">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Instituție</label>
                  <select
                    value={filters.institution}
                    onChange={(e) => setFilters(prev => ({ ...prev, institution: e.target.value }))}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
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
            </div>
          </div>
        </StandardCard>        {/* Users Table - Desktop & Mobile Responsive */}        <StandardCard>
          <div className="p-3 sm:p-4 md:p-6 max-w-full overflow-hidden">
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <StandardTable
                data={filteredUsers}
                columns={userColumns}
                loading={loading}
                emptyMessage="Nu există utilizatori"
              />
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden max-w-full overflow-hidden">              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="border border-gray-200 rounded-lg p-3 animate-pulse">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex-shrink-0"></div>
                        <div className="flex-1 min-w-0">
                          <div className="h-3 bg-gray-200 rounded w-3/4 mb-1"></div>
                          <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 bg-gray-200 rounded w-full"></div>
                        <div className="h-2 bg-gray-200 rounded w-2/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-users text-gray-300 text-3xl mb-3"></i>
                  <p className="text-gray-500">Nu există utilizatori</p>
                </div>
              ) : (                <div className="space-y-3 max-w-full">
                  {filteredUsers.map((user, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow max-w-full overflow-hidden">
                      {/* User Header */}
                      <div className="flex items-center space-x-3 mb-2 min-w-0">
                        <div className="flex-shrink-0">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-primary-500 to-primary-600 flex items-center justify-center">
                            <span className="text-xs font-medium text-white">
                              {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {user.name || user.email}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {user.email}
                          </div>
                        </div>                        <div className="flex-shrink-0">
                          {getRoleBadge(user.role_name)}
                        </div>
                      </div>

                      {/* User Details */}
                      <div className="space-y-1 mb-3 max-w-full">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-500 flex-shrink-0">Status:</span>
                          <span className="flex-shrink-0">{getStatusBadge(user.status)}</span>
                        </div>
                        <div className="flex justify-between items-start text-xs">
                          <span className="text-gray-500 flex-shrink-0">Instituție:</span>
                          <span className="text-gray-900 text-right flex-1 min-w-0 ml-2">
                            {(() => {
                              const institution = institutions.find(inst => inst.id === user.institution_id);
                              return institution ? (
                                <span className="truncate block text-right">{institution.name}</span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              );
                            })()}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500 flex-shrink-0">Înregistrat:</span>
                          <span className="text-gray-900 flex-shrink-0">
                            {user.created_at ? new Date(user.created_at).toLocaleDateString('ro-RO') : '-'}
                          </span>
                        </div>
                      </div>                      {/* Actions */}
                      <div className="space-y-2">
                        {user.status === 'pending' && (
                          <div className="grid grid-cols-2 gap-2">
                            <StandardButton
                              size="sm"
                              variant="success"
                              onClick={() => {
                                setSelectedUser(user);
                                setShowApprovalModal(true);
                              }}
                              className="w-full text-xs px-2 py-1"
                            >
                              <i className="fas fa-check mr-1"></i>
                              <span className="hidden xs:inline">Aprobă</span>
                              <span className="xs:hidden">✓</span>
                            </StandardButton>
                            <StandardButton
                              size="sm"
                              variant="danger"
                              onClick={() => handleRejectUser(user.id)}
                              className="w-full text-xs px-2 py-1"
                            >
                              <i className="fas fa-times mr-1"></i>
                              <span className="hidden xs:inline">Respinge</span>
                              <span className="xs:hidden">✕</span>
                            </StandardButton>
                          </div>
                        )}                        {user.status === 'active' && user.role !== 'admin' && (
                          <div className="grid grid-cols-2 gap-2">
                            <StandardButton
                              size="sm"
                              variant="warning"
                              onClick={() => handleDeactivateUser(user.id)}
                              className="w-full text-xs px-2 py-1"
                            >
                              <i className="fas fa-pause mr-1"></i>
                              <span className="truncate">Dezactivează</span>
                            </StandardButton>
                            {canResetPassword(user) && (
                              <StandardButton
                                size="sm"
                                variant="secondary"
                                onClick={() => handleResetUserPassword(user.id, user.email, user)}
                                className="w-full text-xs px-2 py-1"
                              >
                                <i className="fas fa-key mr-1"></i>
                                <span className="truncate">Reset parolă</span>
                              </StandardButton>
                            )}
                          </div>
                        )}
                          {user.status === 'inactive' && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">                              <StandardButton
                                size="sm"
                                variant="success"
                                onClick={() => handleActivateUser(user.id)}
                                className="w-full text-xs px-2 py-1"
                              >
                                <i className="fas fa-play mr-1"></i>
                                <span className="truncate">Activează</span>
                              </StandardButton>
                              {canResetPassword(user) && (
                                <StandardButton
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleResetUserPassword(user.id, user.email, user)}
                                  className="w-full text-xs px-2 py-1"
                                >
                                  <i className="fas fa-key mr-1"></i>
                                  <span className="truncate">Reset parolă</span>
                                </StandardButton>
                              )}
                            </div>
                            {canDeleteUser(user) && (
                              <StandardButton
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeleteUser(user.id, user.email, user)}
                                className="w-full text-xs px-2 py-1"
                              >
                                <i className="fas fa-trash mr-1"></i>
                                <span className="truncate">Șterge utilizator</span>
                              </StandardButton>
                            )}
                          </div>
                        )}

                        {user.status === 'rejected' && (
                          <div className="space-y-2">
                            {canDeleteUser(user) && (
                              <StandardButton
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeleteUser(user.id, user.email, user)}
                                className="w-full text-xs px-2 py-1"
                              >
                                <i className="fas fa-trash mr-1"></i>
                                <span className="truncate">Șterge utilizator</span>
                              </StandardButton>
                            )}
                          </div>
                        )}{user.status === 'active' && user.role === 'admin' && (
                          <>
                            {canResetPassword(user) && (
                              <StandardButton
                                size="sm"
                                variant="secondary"
                                onClick={() => handleResetUserPassword(user.id, user.email, user)}
                                className="w-full text-xs px-2 py-1"
                              >
                                <i className="fas fa-key mr-1"></i>
                                <span className="truncate">Reset parolă</span>
                              </StandardButton>
                            )}
                          </>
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
      )}      {/* Create User Modal */}
      {showCreateModal.show && (
        <CreateUserModal
          userType={showCreateModal.type}
          institutions={institutions}
          onSuccess={() => {
            setShowCreateModal({ type: 'editor', show: false });
            fetchUsers();
            setSuccess(`${showCreateModal.type === 'admin' ? 'Administratorul' : 'Editorul'} a fost creat cu succes`);
          }}
          onClose={() => setShowCreateModal({ type: 'editor', show: false })}
        />
      )}
    </AdminLayout>
  );
};

// Approval Modal Component
const ApprovalModal = ({ user, institutions, onApprove, onReject, onClose }) => {
  const [selectedInstitution, setSelectedInstitution] = useState(user.institution_id || '');
  const [role, setRole] = useState('editor');
  const handleApprove = () => {
    onApprove(user.id, { institution_id: selectedInstitution, role });
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[95vh] overflow-y-auto">
        <div className="p-3 sm:p-4 md:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
            Aprobă utilizatorul
          </h3>
          
          <div className="space-y-3 sm:space-y-4">
            <div>
              <p className="text-xs sm:text-sm text-gray-600">Utilizator:</p>
              <p className="font-medium text-sm sm:text-base truncate">{user.name || user.email}</p>
            </div>
              <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Instituție
              </label>
              <select
                value={selectedInstitution}
                onChange={(e) => setSelectedInstitution(e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
                required
              >
                <option value="">Selectează instituția</option>
                {institutions.map(inst => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Rol
              </label>              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
              >
                <option value="editor">Editor</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>
            <div className="flex flex-col space-y-2 sm:space-y-0 sm:flex-row sm:space-x-3 mt-4 sm:mt-6">
            <StandardButton
              variant="success"
              onClick={handleApprove}
              className="w-full sm:flex-1 text-xs sm:text-sm px-3 py-2"
            >
              <i className="fas fa-check mr-1 sm:mr-2"></i>
              Aprobă
            </StandardButton>
            <StandardButton
              variant="danger"
              onClick={() => onReject(user.id)}
              className="w-full sm:flex-1 text-xs sm:text-sm px-3 py-2"
            >
              <i className="fas fa-times mr-1 sm:mr-2"></i>
              Respinge
            </StandardButton>
            <StandardButton
              variant="ghost"
              onClick={onClose}
              className="w-full sm:w-auto text-xs sm:text-sm px-3 py-2"
            >
              Anulează
            </StandardButton>
          </div>
        </div>
      </div>
    </div>
  );
};

// Create User Modal Component (Admin or Editor)
const CreateUserModal = ({ userType, institutions, onSuccess, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    institution_id: userType === 'admin' ? '' : '', // Admins may not need institution
    role: userType
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation - institution required for editors but optional for admins
    if (!formData.name || !formData.email || (userType === 'editor' && !formData.institution_id)) {
      setError(userType === 'admin' 
        ? 'Numele și emailul sunt obligatorii' 
        : 'Toate câmpurile sunt obligatorii'
      );
      return;
    }

    setLoading(true);
    try {
      // Transform name to first_name and last_name for backend
      const nameParts = formData.name.trim().split(' ');
      const transformedData = {
        ...formData,
        first_name: nameParts[0] || '',
        last_name: nameParts.length > 1 ? nameParts.slice(1).join(' ') : nameParts[0] || ''
      };
      delete transformedData.name; // Remove the name field
        const response = userType === 'admin' 
        ? await apiAdapter.createAdmin(transformedData)
        : await apiAdapter.createEditor(transformedData);
        
      if (response.success) {
        // Check if temporary password is provided
        if (response.data && response.data.temporaryPassword) {
          alert(`✅ ${userType === 'admin' ? 'Administrator' : 'Editor'} creat cu succes!\n\n🔑 Parola temporară: ${response.data.temporaryPassword}\n\n📧 Email: ${formData.email}\n\n⚠️  Utilizatorul trebuie să-și schimbe parola la prima autentificare.`);
        }
        onSuccess();
      } else {
        setError(response.error || `Eroare la crearea ${userType === 'admin' ? 'administratorului' : 'editorului'}`);
      }
    } catch (err) {
      console.error(`Error creating ${userType}:`, err);
      setError(`Eroare la crearea ${userType === 'admin' ? 'administratorului' : 'editorului'}`);
    } finally {
      setLoading(false);
    }
  };  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[95vh] overflow-y-auto">
        <div className="p-3 sm:p-4 md:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
            {userType === 'admin' ? 'Creează administrator' : 'Creează editor'}
          </h3>
          
          {error && (
            <div className="mb-3 sm:mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-xs sm:text-sm text-red-600">{error}</p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Nume
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
                required
              />
            </div>
            
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
                required
              />
            </div>
            
            {userType === 'editor' && (
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                  Instituție
                </label>
                <select
                  value={formData.institution_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, institution_id: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-xs sm:text-sm"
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
            )}
              <div className="flex flex-col space-y-2 sm:space-y-0 sm:flex-row sm:space-x-3 mt-4 sm:mt-6">
              <StandardButton
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full sm:flex-1 text-xs sm:text-sm px-3 py-2"
              >
                <i className={`fas ${userType === 'admin' ? 'fa-crown' : 'fa-user-plus'} mr-1 sm:mr-2`}></i>
                <span className="hidden sm:inline">
                  {userType === 'admin' ? 'Creează administrator' : 'Creează editor'}
                </span>
                <span className="sm:hidden">
                  {userType === 'admin' ? 'Creează admin' : 'Creează editor'}
                </span>
              </StandardButton>
              <StandardButton
                type="button"
                variant="ghost"
                onClick={onClose}
                disabled={loading}
                className="w-full sm:w-auto text-xs sm:text-sm px-3 py-2"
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
