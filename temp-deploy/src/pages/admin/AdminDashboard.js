import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();

  const [stats, setStats] = useState({
    users: { total: 0, admins: 0, editors: 0, pending: 0 },
    content: { persons: 0, institutions: 0, productions: 0, works: 0 },
    completeness: { 
      personsWithMissingInfo: 0, 
      institutionsWithMissingInfo: 0,
      productionsWithMissingInfo: 0,
      worksWithMissingInfo: 0
    },
    recent: { 
      newUsers: 0, 
      newContent: 0, 
      newPersons: 0,
      newInstitutions: 0,
      newProductions: 0,
      newWorks: 0
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching admin dashboard stats...');
      
      const response = await apiAdapter.getAdminStats();
      console.log('📊 Admin stats response:', response);
      
      if (response.success) {
        console.log('✅ Stats loaded successfully:', response.data);
        setStats(response.data);
      } else {
        console.error('❌ Stats response not successful:', response);
        setError('Nu s-au putut încărca statisticile');
      }
    } catch (err) {
      console.error('💥 Error fetching admin stats:', err);
      console.error('💥 Error details:', {
        message: err.message,
        stack: err.stack,
        response: err.response
      });
      setError('Eroare la încărcarea statisticilor');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon, color, subtitle, onClick }) => (
    <StandardCard 
      className={`cursor-pointer transition-all hover:shadow-lg ${onClick ? 'hover:scale-105' : ''}`}
      onClick={onClick}
    >      <div className="p-3 sm:p-4">
        <div className="flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
            <p className={`text-xl sm:text-2xl font-bold ${color || 'text-gray-900'} mb-1`}>{value}</p>
            {subtitle && (
              <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
            )}
          </div>
          <div className={`p-2 sm:p-3 rounded-full flex-shrink-0 ml-4 ${color?.includes('blue') ? 'bg-blue-50' : 
                                              color?.includes('green') ? 'bg-green-50' :
                                              color?.includes('yellow') ? 'bg-yellow-50' :
                                              color?.includes('red') ? 'bg-red-50' : 'bg-gray-50'}`}>
            <i className={`${icon} text-lg sm:text-xl ${color || 'text-gray-600'}`}></i>
          </div>
        </div>
      </div>
    </StandardCard>
  );

  if (loading) {
    return (
      <AdminLayout title="Dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout title="Dashboard">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={fetchDashboardStats}
            className="mt-2 text-sm text-red-500 hover:text-red-700"
          >
            Încearcă din nou
          </button>
        </div>
      </AdminLayout>
    );
  }
  return (
    <AdminLayout title="Dashboard" subtitle="Prezentare generală a platformei">
      <div className="space-y-4 sm:space-y-6">{/* Welcome Section */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg p-4 text-white">
          <h2 className="text-lg sm:text-xl font-bold mb-2">
            Bună, {user?.name ? user.name.split(' ')[0] : user?.email}!
          </h2>
          <p className="text-primary-100 text-sm sm:text-base">
            Administrezi platforma STAR-CIMEC cu {stats.content.persons + stats.content.institutions + stats.content.productions + stats.content.works} înregistrări totale.
          </p>
        </div>        {/* User Statistics */}
        <div>          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">Utilizatori</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              title="Total utilizatori"
              value={stats.users.total}
              icon="fas fa-users"
              color="text-blue-600"
            />
            <StatCard
              title="Administratori"
              value={stats.users.admins}
              icon="fas fa-crown"
              color="text-purple-600"
            />
            <StatCard
              title="Editori"
              value={stats.users.editors}
              icon="fas fa-user-shield"
              color="text-green-600"
            />
            <StatCard
              title="În așteptare"
              value={stats.users.pending}
              icon="fas fa-clock"
              color="text-yellow-600"
              subtitle="Necesită aprobat"
              onClick={() => window.location.href = '/admin/users?filter=pending'}
            />
          </div>
        </div>        {/* Content Statistics */}
        <div>          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">Conținut</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              title="Persoane"
              value={stats.content.persons}
              icon="fas fa-user"
              color="text-indigo-600"
              onClick={() => window.location.href = '/persoane'}
            />
            <StatCard
              title="Instituții"
              value={stats.content.institutions}
              icon="fas fa-building"
              color="text-cyan-600"
              onClick={() => window.location.href = '/institutii'}
            />
            <StatCard
              title="Spectacole"
              value={stats.content.productions}
              icon="fas fa-theater-masks"
              color="text-pink-600"
              onClick={() => window.location.href = '/spectacole'}
            />
            <StatCard
              title="Lucrări"
              value={stats.content.works}
              icon="fas fa-book"
              color="text-emerald-600"
              onClick={() => window.location.href = '/lucrari'}
            />
          </div>
        </div>

        {/* Incomplete Content List */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">Conținut incomplet</h3>
          <div className="bg-white rounded-lg border p-4">
            <div className="space-y-3">
              {stats.completeness.personsWithMissingInfo > 0 && (
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="flex items-center">
                    <i className="fas fa-user text-amber-500 w-4 text-sm mr-3"></i>
                    <span className="text-sm text-gray-700">Persoane cu informații lipsă</span>
                  </div>
                  <span className="text-sm font-medium text-amber-600">{stats.completeness.personsWithMissingInfo}</span>
                </div>
              )}
              {stats.completeness.institutionsWithMissingInfo > 0 && (
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="flex items-center">
                    <i className="fas fa-building text-amber-500 w-4 text-sm mr-3"></i>
                    <span className="text-sm text-gray-700">Instituții cu informații lipsă</span>
                  </div>
                  <span className="text-sm font-medium text-amber-600">{stats.completeness.institutionsWithMissingInfo}</span>
                </div>
              )}
              {stats.completeness.productionsWithMissingInfo > 0 && (
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="flex items-center">
                    <i className="fas fa-theater-masks text-amber-500 w-4 text-sm mr-3"></i>
                    <span className="text-sm text-gray-700">Spectacole cu informații lipsă</span>
                  </div>
                  <span className="text-sm font-medium text-amber-600">{stats.completeness.productionsWithMissingInfo}</span>
                </div>
              )}
              {stats.completeness.worksWithMissingInfo > 0 && (
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center">
                    <i className="fas fa-book text-amber-500 w-4 text-sm mr-3"></i>
                    <span className="text-sm text-gray-700">Lucrări cu informații lipsă</span>
                  </div>
                  <span className="text-sm font-medium text-amber-600">{stats.completeness.worksWithMissingInfo}</span>
                </div>
              )}
              {stats.completeness.personsWithMissingInfo === 0 && 
               stats.completeness.institutionsWithMissingInfo === 0 && 
               stats.completeness.productionsWithMissingInfo === 0 && 
               stats.completeness.worksWithMissingInfo === 0 && (
                <div className="text-center py-4">
                  <i className="fas fa-check-circle text-green-500 text-2xl mb-2"></i>
                  <p className="text-sm text-gray-600">Toate înregistrările sunt complete!</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div>          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">Acțiuni rapide</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">            <StandardCard className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
                         onClick={() => window.location.href = '/admin/users'}>
              <div className="flex items-center">
                <div className="p-2 bg-blue-50 rounded-full flex-shrink-0">
                  <i className="fas fa-users-cog text-blue-600 text-lg"></i>
                </div>
                <div className="ml-3 min-w-0 flex-1">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1">Gestionare utilizatori</h4>
                  <p className="text-xs text-gray-500">Administrează utilizatori și permisiuni</p>
                </div>
              </div>
            </StandardCard>

            <StandardCard className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
                         onClick={() => window.location.href = '/admin/homepage'}>
              <div className="flex items-center">
                <div className="p-2 bg-orange-50 rounded-full flex-shrink-0">
                  <i className="fas fa-home text-orange-600 text-lg"></i>
                </div>
                <div className="ml-3 min-w-0 flex-1">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1">Gestionare Homepage</h4>
                  <p className="text-xs text-gray-500">Configurează homepage și imagini</p>
                </div>
              </div>
            </StandardCard>

            <StandardCard className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
                         onClick={() => window.location.href = '/admin/registration-links'}>
              <div className="flex items-center">
                <div className="p-2 bg-green-50 rounded-full flex-shrink-0">
                  <i className="fas fa-link text-green-600 text-lg"></i>
                </div>
                <div className="ml-3 min-w-0 flex-1">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1">Link-uri de înregistrare</h4>
                  <p className="text-xs text-gray-500">Creează link-uri unice pentru editori</p>
                </div>
              </div>
            </StandardCard>

            <StandardCard className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
                         onClick={() => window.location.href = '/admin/reports'}>
              <div className="flex items-center">
                <div className="p-2 bg-purple-50 rounded-full flex-shrink-0">
                  <i className="fas fa-chart-bar text-purple-600 text-lg"></i>
                </div>
                <div className="ml-3 min-w-0 flex-1">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1">Rapoarte</h4>
                  <p className="text-xs text-gray-500">Vezi rapoarte detaliate și analize</p>
                </div>
              </div>
            </StandardCard>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;