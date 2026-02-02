import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert, DateInput } from '../../components/common';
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
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // Registration Links State
  const [showRegistrationLinks, setShowRegistrationLinks] = useState(false);
  const [registrationLinks, setRegistrationLinks] = useState([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [showCreateLinkModal, setShowCreateLinkModal] = useState(false);

  const fetchUsers = useCallback(async () => {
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
  }, [filters]);

  const fetchInstitutions = useCallback(async () => {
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
  }, []);
  const fetchRegistrationLinks = useCallback(async () => {
    try {
      setLinksLoading(true);
      console.log('📥 Fetching registration links...');
      const response = await apiAdapter.getRegistrationLinks();
      console.log('📥 Registration links response:', response);
      
      if (response.success) {
        const links = response.data || [];
        console.log('✅ Registration links loaded:', links.length, links);
        setRegistrationLinks(links);
      } else {
        console.error('❌ Failed to load registration links:', response.error);
        setError('Nu s-au putut încărca link-urile de înregistrare');
      }
    } catch (err) {
      console.error('❌ Error fetching registration links:', err);
      setError('Eroare la încărcarea link-urilor');
    } finally {
      setLinksLoading(false);
    }
  }, []);

  const handleToggleRegistrationLinks = () => {
    if (!showRegistrationLinks) {
      fetchRegistrationLinks();
    }
    setShowRegistrationLinks(!showRegistrationLinks);
  };
  const handleCreateRegistrationLink = () => {
    setShowCreateLinkModal(true);
  };
  const handleCreateLink = async (linkData) => {
    try {
      setSuccess('');
      setError('');
      
      const response = await apiAdapter.createRegistrationLink(linkData);
      
      if (response.success) {
        setSuccess('Link-ul de înregistrare a fost creat cu succes');
        setShowCreateLinkModal(false);
        fetchRegistrationLinks();
      } else {
        setError(response.error || 'Eroare la crearea link-ului');
      }
    } catch (err) {
      console.error('Error in handleCreateLink:', err);
      setError('Eroare la crearea link-ului de înregistrare');
    }
  };

  const handleDeleteLink = async (linkId) => {
    if (!window.confirm('Sigur doriți să ștergeți acest link de înregistrare?')) {
      return;
    }

    try {
      const response = await apiAdapter.deleteRegistrationLink(linkId);
      if (response.success) {
        setSuccess('Link-ul de înregistrare a fost șters cu succes');
        fetchRegistrationLinks();
      } else {
        setError(response.error || 'Eroare la ștergerea link-ului');
      }
    } catch (err) {
      console.error('Error deleting link:', err);
      setError('Eroare la ștergerea link-ului');
    }
  };

  const handleToggleLinkStatus = async (linkId, currentStatus) => {
    try {
      const newStatus = !currentStatus;
      const response = await apiAdapter.updateRegistrationLink(linkId, { is_active: newStatus });
      if (response.success) {
        setSuccess(`Link-ul a fost ${newStatus ? 'activat' : 'dezactivat'} cu succes`);
        fetchRegistrationLinks();
      } else {
        setError(response.error || 'Eroare la actualizarea link-ului');
      }
    } catch (err) {
      console.error('Error toggling link status:', err);
      setError('Eroare la actualizarea statutului link-ului');
    }
  };

  // Fetch data when component mounts or filters change
  useEffect(() => {
    if (isAdmin()) {
      fetchUsers();
      fetchInstitutions();
      fetchAdminConfig();
      fetchRegistrationLinks();
    }
  }, [isAdmin, fetchUsers, fetchInstitutions, fetchAdminConfig, fetchRegistrationLinks]);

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
    }
  };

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
  };

  // Helper function to check if user can have password reset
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
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${badge.color}`}>
        <i className={`${badge.icon} mr-0.5 text-[10px]`}></i>
        {badge.text}
      </span>
    );
  };

  const getRoleBadge = (role_name) => {
    const badges = {
      'Administrator': { color: 'bg-purple-100 text-purple-800', text: 'Administrator', icon: 'fas fa-crown' },
      'admin': { color: 'bg-purple-100 text-purple-800', text: 'Administrator', icon: 'fas fa-crown' },
      'editor': { color: 'bg-blue-100 text-blue-800', text: 'Editor', icon: 'fas fa-user-shield' },
      'user': { color: 'bg-gray-100 text-gray-800', text: 'Utilizator', icon: 'fas fa-user' }
    };
    const badge = badges[role_name] || badges.user;
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${badge.color}`}>
        <i className={`${badge.icon} mr-0.5 text-[10px]`}></i>
        {badge.text}
      </span>
    );
  };

  const filteredUsers = users.filter(user => {
    if (filters.status !== 'all' && user.status !== filters.status) return false;
    
    // Fix role filtering to work with role_name from backend
    if (filters.role !== 'all') {
      if (filters.role === 'admin' && !['Administrator', 'admin'].includes(user.role_name)) return false;
      if (filters.role === 'editor' && user.role_name !== 'editor') return false;
    }
    if (filters.institution !== 'all' && String(user.institution_id) !== String(filters.institution)) return false;
    return true;
  });
  return (
    <AdminLayout 
      title="Gestionare utilizatori" 
      subtitle="Administrează utilizatori, editori și permisiuni"
    >
      <div className="space-y-4 sm:space-y-6 max-w-full overflow-hidden pb-8">
        {/* Guidance Card - Quick Help */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3 sm:p-4 text-left">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <i className="fas fa-info-circle text-blue-500 text-lg"></i>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <h4 className="text-sm font-semibold text-blue-800 mb-1 text-left">Ghid rapid</h4>
              <ul className="text-xs sm:text-sm text-blue-700 space-y-1 text-left">
                <li className="flex items-start text-left">
                  <i className="fas fa-user-plus text-blue-400 mr-2 w-4 flex-shrink-0 mt-0.5"></i>
                  <span className="text-left"><strong>Editor nou</strong> - creează un utilizator cu acces limitat la editare</span>
                </li>
                <li className="flex items-start text-left">
                  <i className="fas fa-crown text-yellow-500 mr-2 w-4 flex-shrink-0 mt-0.5"></i>
                  <span className="text-left"><strong>Admin nou</strong> - creează un administrator cu acces complet</span>
                </li>
                <li className="flex items-start text-left">
                  <i className="fas fa-link text-blue-400 mr-2 w-4 flex-shrink-0 mt-0.5"></i>
                  <span className="text-left"><strong>Link-uri înregistrare</strong> - generează link-uri pentru auto-înregistrare</span>
                </li>
                <li className="flex items-start text-left">
                  <i className="fas fa-hourglass-half text-orange-400 mr-2 w-4 flex-shrink-0 mt-0.5"></i>
                  <span className="text-left"><strong>În așteptare</strong> - utilizatori care așteaptă aprobarea ta</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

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
              {/* Header - Titlu și descriere */}
              <div className="border-b border-gray-100 pb-3 text-left">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 text-left">
                  Utilizatori ({filteredUsers.length})
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 mt-1 text-left">Gestionează utilizatorii platformei</p>
              </div>
              
              {/* Butoane acțiuni - separate pentru mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <StandardButton
                  variant="primary"
                  onClick={() => setShowCreateModal({ type: 'editor', show: true })}
                  className="w-full text-xs sm:text-sm px-3 py-2.5"
                >
                  <i className="fas fa-user-plus mr-2"></i>
                  <span className="hidden sm:inline">Creează editor</span>
                  <span className="sm:hidden">Editor nou</span>
                </StandardButton>
                <StandardButton
                  variant="success"
                  onClick={() => setShowCreateModal({ type: 'admin', show: true })}
                  className="w-full text-xs sm:text-sm px-3 py-2.5"
                >
                  <i className="fas fa-crown mr-2"></i>
                  <span className="hidden sm:inline">Creează admin</span>
                  <span className="sm:hidden">Admin nou</span>
                </StandardButton>
                <StandardButton
                  variant="secondary"
                  onClick={handleToggleRegistrationLinks}
                  className="w-full text-xs sm:text-sm px-3 py-2.5"
                >
                  <i className="fas fa-link mr-2"></i>
                  <span className="hidden sm:inline">Link-uri înregistrare</span>
                  <span className="sm:hidden">Link-uri</span>
                </StandardButton>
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
        </StandardCard>        {/* Registration Links Section */}
        {showRegistrationLinks && (
          <StandardCard>
            <div className="p-3 sm:p-4 md:p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 text-left">
                    Link-uri de înregistrare
                  </h3>
                  <StandardButton
                    variant="primary"
                    onClick={handleCreateRegistrationLink}
                    className="text-xs sm:text-sm px-3 py-2"
                  >
                    <i className="fas fa-plus mr-1 sm:mr-2"></i>
                    Creează link
                  </StandardButton>
                </div>                {/* Info Banner */}
                <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg text-left">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <i className="fas fa-info-circle text-blue-400 text-lg"></i>
                    </div>
                    <div className="ml-3 text-left">
                      <h4 className="text-sm font-semibold text-blue-800 mb-2 text-left">
                        Despre link-urile de înregistrare
                      </h4>
                      <p className="text-sm text-blue-700 mb-2 text-left">
                        Link-urile de înregistrare permit crearea de conturi de editor fără necesitatea aprobării manuale. 
                        Utilizatorii care se înregistrează folosind aceste link-uri vor fi automat aprobați și atribuiți 
                        instituției specificate.
                      </p>
                      <div className="bg-yellow-50 border-l-2 border-yellow-400 pl-3 py-2 mt-2 rounded text-left">
                        <p className="text-xs font-medium text-yellow-800 text-left">
                          <i className="fas fa-exclamation-triangle mr-1"></i>
                          <strong>Important:</strong> Distribuiți aceste link-uri doar persoanelor de încredere, 
                          deoarece oricine are acces la link poate crea un cont de editor pentru instituția specificată.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>{linksLoading ? (
                  <div className="text-center py-4">
                    <i className="fas fa-spinner fa-spin text-primary-500 text-2xl"></i>
                    <p className="text-sm text-gray-500 mt-2">Se încarcă link-urile...</p>
                  </div>
                ) : registrationLinks.length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <i className="fas fa-link text-gray-400 text-3xl mb-2"></i>
                    <p className="text-gray-500 font-medium">Nu există link-uri de înregistrare</p>
                    <p className="text-xs text-gray-400 mt-1">Creează primul link pentru a începe</p>
                  </div>
                ) : (                  <div className="space-y-3">                    {registrationLinks.map((link) => {
                      const isExpired = link.expires_at && new Date(link.expires_at) < new Date();
                      const fullLink = `${window.location.origin}/register?token=${link.token}`;
                        return (
                        <div key={link.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0 text-left">
                              <div className="flex flex-wrap items-center gap-2 mb-2">
                                <h4 className="font-semibold text-gray-900 text-left">
                                  {link.institution_name || 'Instituție necunoscută'}
                                </h4>
                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                  link.role === 'admin' 
                                    ? 'bg-purple-100 text-purple-800' 
                                    : 'bg-blue-100 text-blue-800'
                                }`}>
                                  <i className={`fas ${link.role === 'admin' ? 'fa-crown' : 'fa-user-shield'} mr-1`}></i>
                                  {link.role === 'admin' ? 'Admin' : 'Editor'}
                                </span>
                                {link.is_active ? (
                                  isExpired ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                                      <i className="fas fa-clock mr-1"></i>
                                      Expirat
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                      <i className="fas fa-check-circle mr-1"></i>
                                      Activ
                                    </span>
                                  )
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                                    <i className="fas fa-times-circle mr-1"></i>
                                    Inactiv
                                  </span>
                                )}
                              </div>                              
                              <div className="space-y-1 text-sm text-gray-600 text-left">
                                <div className="flex items-start gap-2">
                                  <i className="fas fa-link text-gray-400 w-4 mt-1"></i>
                                  <div className="flex-1 flex items-center gap-2">
                                    <code className="text-xs bg-gray-100 px-2 py-1 rounded break-all flex-1">
                                      {fullLink}
                                    </code>
                                    <button
                                      onClick={() => {
                                        navigator.clipboard.writeText(fullLink);
                                        setSuccess('Link-ul a fost copiat în clipboard');
                                      }}
                                      className="text-primary-600 hover:text-primary-800 flex-shrink-0"
                                      title="Copiază link"
                                    >
                                      <i className="fas fa-copy"></i>
                                    </button>
                                  </div>
                                </div>
                                
                                <div className="flex items-start gap-2">
                                  <i className="fas fa-chart-bar text-gray-400 w-4 mt-1"></i>
                                  <span className="text-left">Utilizări: {link.current_uses || 0} / {link.max_uses || '∞'}</span>
                                </div>
                                
                                {link.expires_at && (
                                  <div className="flex items-start gap-2">
                                    <i className="fas fa-calendar text-gray-400 w-4 mt-1"></i>
                                    <span className="text-left">Expiră: {new Date(link.expires_at).toLocaleDateString('ro-RO')}</span>
                                  </div>
                                )}
                                
                                {link.description && (
                                  <div className="flex items-start gap-2">
                                    <i className="fas fa-info-circle text-gray-400 w-4 mt-1"></i>
                                    <span className="italic text-left">{link.description}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex flex-col gap-2">
                              <StandardButton
                                variant={link.is_active ? "warning" : "success"}
                                size="sm"
                                onClick={() => handleToggleLinkStatus(link.id, link.is_active)}
                                icon={link.is_active ? "fas fa-pause" : "fas fa-play"}
                                title={link.is_active ? "Dezactivează link" : "Activează link"}
                              />
                              <StandardButton
                                variant="danger"
                                size="sm"
                                onClick={() => handleDeleteLink(link.id)}
                                icon="fas fa-trash"
                                title="Șterge link"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </StandardCard>
        )}

        {/* Users List - Compact Card Design */}
        <div className="space-y-3">
          {loading ? (
            <div className="grid grid-cols-1 gap-3">
              {[...Array(3)].map((_, i) => (
                <StandardCard key={i}>
                  <div className="animate-pulse flex items-center space-x-3 p-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex-shrink-0"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                      <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                </StandardCard>
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <StandardCard>
              <div className="text-center py-8">
                <i className="fas fa-users text-gray-300 text-4xl mb-3"></i>
                <p className="text-gray-500">Nu există utilizatori</p>
              </div>
            </StandardCard>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {filteredUsers.map((user, index) => (
                <StandardCard key={index} className="hover:shadow-md transition-shadow duration-200">
                  <div className="p-2.5">
                    <div className="flex items-start justify-between gap-3">
                      {/* User Info - Ultra Slim */}
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                          <span className="text-sm font-bold text-white">
                            {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5 justify-start">
                            <h3 className="text-sm font-semibold text-gray-900 truncate text-left">
                              {user.name || user.email}
                            </h3>
                            {getRoleBadge(user.role_name)}
                            {getStatusBadge(user.status)}
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-600 justify-start text-left">
                            <span className="truncate">{user.email}</span>
                            
                            {(() => {
                              const institution = institutions.find(inst => inst.id === user.institution_id);
                              return institution && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span className="inline-flex items-center truncate">
                                    <i className="fas fa-building mr-1 text-gray-400 text-[10px]"></i>
                                    {institution.name}
                                  </span>
                                </>
                              );
                            })()}
                            
                            {user.created_at && (
                              <>
                                <span className="text-gray-300">•</span>
                                <span className="inline-flex items-center">
                                  <i className="fas fa-calendar mr-1 text-gray-400 text-[10px]"></i>
                                  {new Date(user.created_at).toLocaleDateString('ro-RO')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions - Ultra Slim */}
                      <div className="flex items-start gap-1 flex-shrink-0 pt-0.5">
                        {user.status === 'pending' ? (
                          <>
                            <StandardButton
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(user);
                                setShowApprovalModal(true);
                              }}
                              icon="fas fa-check"
                              title="Aprobă utilizator"
                            />
                            <StandardButton
                              variant="danger"
                              size="sm"
                              onClick={() => handleRejectUser(user.id)}
                              icon="fas fa-times"
                              title="Respinge utilizator"
                            />
                          </>
                        ) : (
                          <>
                            {user.status === 'active' && user.role !== 'admin' && (
                              <StandardButton
                                variant="warning"
                                size="sm"
                                onClick={() => handleDeactivateUser(user.id)}
                                icon="fas fa-pause"
                                title="Dezactivează utilizator"
                              />
                            )}
                            {user.status === 'inactive' && (
                              <StandardButton
                                variant="success"
                                size="sm"
                                onClick={() => handleActivateUser(user.id)}
                                icon="fas fa-play"
                                title="Activează utilizator"
                              />
                            )}
                            {canResetPassword(user) && (
                              <StandardButton
                                variant="secondary"
                                size="sm"
                                onClick={() => handleResetUserPassword(user.id, user.email, user)}
                                icon="fas fa-key"
                                title="Resetează parola"
                              />
                            )}
                            {canDeleteUser(user) && (
                              <StandardButton
                                variant="danger"
                                size="sm"
                                onClick={() => handleDeleteUser(user.id, user.email, user)}
                                icon="fas fa-trash"
                                title="Șterge utilizator"
                              />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </StandardCard>
              ))}
            </div>
          )}
        </div>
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

      {/* Create Registration Link Modal */}
      {showCreateLinkModal && (
        <CreateLinkModal
          institutions={institutions}
          onSubmit={handleCreateLink}
          onClose={() => setShowCreateLinkModal(false)}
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
              </label>
              <select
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
  };
  return (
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
    </div>  );
};

// Create Registration Link Modal Component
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
    setError('');
    
    try {
      const payload = {
        ...formData,
        max_uses: formData.max_uses ? parseInt(formData.max_uses) : null
      };
      
      await onSubmit(payload);
    } catch (err) {
      console.error('Error creating link:', err);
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
                <option value="editor">Editor</option>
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
              <DateInput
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

export default UserManagement;
