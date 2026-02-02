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
    };    const StatCard = ({ title, value, icon, color, subtitle, onClick }) => (
      <StandardCard 
        className={`shadow-sm border border-gray-100 cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${onClick ? '' : ''}`}
        onClick={onClick}
        hoverable
      >
      <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
              <p className={`text-2xl sm:text-3xl font-bold ${color || 'text-gray-900'} mb-1`}>{value}</p>
              {subtitle && (
                <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
              )}
            </div>
            <div className={`p-3 sm:p-4 rounded-xl flex-shrink-0 ml-4 ${color?.includes('blue') ? 'bg-gradient-to-br from-blue-50 to-blue-100' : 
                                                color?.includes('green') ? 'bg-gradient-to-br from-green-50 to-green-100' :
                                                color?.includes('yellow') ? 'bg-gradient-to-br from-amber-50 to-amber-100' :
                                                color?.includes('purple') ? 'bg-gradient-to-br from-purple-50 to-purple-100' :
                                                color?.includes('indigo') ? 'bg-gradient-to-br from-indigo-50 to-indigo-100' :
                                                color?.includes('cyan') ? 'bg-gradient-to-br from-cyan-50 to-cyan-100' :
                                                color?.includes('pink') ? 'bg-gradient-to-br from-pink-50 to-pink-100' :
                                                color?.includes('emerald') ? 'bg-gradient-to-br from-emerald-50 to-emerald-100' :
                                                color?.includes('red') ? 'bg-gradient-to-br from-red-50 to-red-100' : 'bg-gradient-to-br from-gray-50 to-gray-100'}`}>
              <i className={`${icon} text-xl sm:text-2xl ${color || 'text-gray-600'}`}></i>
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
    }    if (error) {
      return (
        <AdminLayout title="Dashboard">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 shadow-sm">
            <p className="text-red-600">{error}</p>
            <button 
              onClick={fetchDashboardStats}
              className="mt-2 text-sm text-red-500 hover:text-red-700 shadow-sm border border-gray-200 px-3 py-1 rounded"
            >
              Încearcă din nou
            </button>
          </div>
        </AdminLayout>
      );
    }    return (
      <AdminLayout title="Dashboard" subtitle="Prezentare generală a platformei">
        <div className="space-y-6 sm:space-y-8">{/* Welcome Section */}
          <div className="bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 rounded-2xl p-5 sm:p-6 text-white shadow-lg shadow-primary-500/20">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold mb-2">
                  Bună, {user?.name ? user.name.split(' ')[0] : user?.email}! 👋
                </h2>
                <p className="text-primary-100 text-sm sm:text-base">
                  Administrezi platforma STAR-CIMEC cu <span className="font-semibold text-white">{stats.content.persons + stats.content.institutions + stats.content.productions + stats.content.works}</span> înregistrări totale.
                </p>
              </div>
              <div className="hidden sm:block">
                <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <i className="fas fa-chart-line text-3xl text-white/80"></i>
                </div>
              </div>
            </div>
          </div>        {/* User Statistics */}
          <div>          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <span className="w-1 h-5 bg-blue-500 rounded-full mr-2"></span>
              Utilizatori
            </h3>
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
          <div>          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <span className="w-1 h-5 bg-indigo-500 rounded-full mr-2"></span>
              Conținut
            </h3>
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
          </div>          {/* Quick Actions */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <span className="w-1 h-5 bg-orange-500 rounded-full mr-2"></span>
              Acțiuni rapide
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"><StandardCard className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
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