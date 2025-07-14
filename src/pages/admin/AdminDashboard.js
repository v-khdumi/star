import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';
import DatabaseVisualization from './DatabaseVisualization';

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');  const [stats, setStats] = useState({
    users: { total: 0, admins: 0, moderators: 0, pending: 0 },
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
    >
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <p className={`text-3xl font-bold ${color || 'text-gray-900'}`}>{value}</p>
            {subtitle && (
              <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
            )}
          </div>
          <div className={`p-3 rounded-full ${color?.includes('blue') ? 'bg-blue-50' : 
                                              color?.includes('green') ? 'bg-green-50' :
                                              color?.includes('yellow') ? 'bg-yellow-50' :
                                              color?.includes('red') ? 'bg-red-50' : 'bg-gray-50'}`}>
            <i className={`${icon} text-2xl ${color || 'text-gray-600'}`}></i>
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
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          <div className="text-sm text-gray-500">
            {new Date().toLocaleDateString('ro-RO', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'dashboard' 
                  ? 'border-primary-500 text-primary-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-chart-line mr-2"></i>
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('database')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'database' 
                  ? 'border-primary-500 text-primary-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-database mr-2"></i>
              Database Visualization
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="mt-6">
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              {/* Welcome Section */}
              <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg p-6 text-white">
                <h2 className="text-2xl font-bold mb-2">
                  Bun venit, {user?.name || user?.email}!
                </h2>
                <p className="text-primary-100">
                  Administrezi platforma STAR-CEMEC cu {stats.content.persons + stats.content.institutions + stats.content.productions + stats.content.works} înregistrări totale.
                </p>
              </div>

              {/* User Statistics */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Utilizatori</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
                    title="Moderatori"
                    value={stats.users.moderators}
                    icon="fas fa-user-shield"
                    color="text-green-600"
                  />
                  <StatCard
                    title="În așteptare"
                    value={stats.users.pending}
                    icon="fas fa-clock"
                    color="text-yellow-600"
                    subtitle="Necesită aprobare"
                    onClick={() => window.location.href = '/admin/users?filter=pending'}
                  />
                </div>
              </div>

              {/* Content Statistics */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Conținut</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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

              {/* Quick Actions */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Acțiuni rapide</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <StandardCard className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                               onClick={() => window.location.href = '/admin/users'}>
                    <div className="flex items-center">
                      <div className="p-3 bg-blue-50 rounded-full">
                        <i className="fas fa-users-cog text-blue-600 text-xl"></i>
                      </div>
                      <div className="ml-4">
                        <h4 className="font-semibold text-gray-900">Gestionare utilizatori</h4>
                        <p className="text-sm text-gray-500">Administrează utilizatori și permisiuni</p>
                      </div>
                    </div>
                  </StandardCard>

                  <StandardCard className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                               onClick={() => window.location.href = '/admin/registration-links'}>
                    <div className="flex items-center">
                      <div className="p-3 bg-green-50 rounded-full">
                        <i className="fas fa-link text-green-600 text-xl"></i>
                      </div>
                      <div className="ml-4">
                        <h4 className="font-semibold text-gray-900">Link-uri de înregistrare</h4>
                        <p className="text-sm text-gray-500">Creează link-uri unice pentru moderatori</p>
                      </div>
                    </div>
                  </StandardCard>

                  <StandardCard className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                               onClick={() => window.location.href = '/admin/reports'}>
                    <div className="flex items-center">
                      <div className="p-3 bg-purple-50 rounded-full">
                        <i className="fas fa-chart-bar text-purple-600 text-xl"></i>
                      </div>
                      <div className="ml-4">
                        <h4 className="font-semibold text-gray-900">Rapoarte</h4>
                        <p className="text-sm text-gray-500">Vezi rapoarte detaliate și analize</p>
                      </div>
                    </div>
                  </StandardCard>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'database' && (
            <DatabaseVisualization />
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;