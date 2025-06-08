import React, { useEffect, useState } from 'react';
import apiClient from '../../services/apiClient';
import { Routes, Route, Link } from 'react-router-dom';
import dayjs from 'dayjs';
import AdminUsersPage from './AdminUsersPage';
import AdminProductionGenresPage from './AdminProductionGenresPage';
import AdminProductionCategoriesPage from './AdminProductionCategoriesPage';
import AdminProductionTypesPage from './AdminProductionTypesPage';
import AdminLanguagesPage from './AdminLanguagesPage';

const AdminDashboard = () => {
  return (
    <div className="min-h-screen bg-[#f7f8fa] py-6 md:py-10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8">
        {/* Sidebar Navigation */}
        <aside className="w-full md:w-64 mb-6 md:mb-0 md:pr-6">          <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-5 sticky top-8">
            <h2 className="font-semibold text-xs text-gray-700 mb-4 pb-2 border-b border-gray-100 uppercase tracking-wider">Meniu Admin</h2>
            <nav className="space-y-1">
              <Link to="/admin" className="block py-2 px-4 rounded-lg text-xs font-medium text-gray-700 hover:bg-primary-50 transition">Dashboard</Link>
              <Link to="/admin/utilizatori" className="block py-2 px-4 rounded-lg text-xs font-medium text-gray-700 hover:bg-primary-50 transition">Utilizatori</Link>
              
              {/* Lookup Tables Section */}
              <div className="pt-4 pb-2">
                <h3 className="font-semibold text-xs text-gray-600 mb-2 uppercase tracking-wider">Tabele de Referință</h3>
              </div>
              <Link to="/admin/production-genres" className="block py-2 px-4 rounded-lg text-xs font-medium text-gray-700 hover:bg-primary-50 transition">Genuri Spectacole</Link>
              <Link to="/admin/production-categories" className="block py-2 px-4 rounded-lg text-xs font-medium text-gray-700 hover:bg-primary-50 transition">Categorii Spectacole</Link>
              <Link to="/admin/production-types" className="block py-2 px-4 rounded-lg text-xs font-medium text-gray-700 hover:bg-primary-50 transition">Tipuri Spectacole</Link>
              <Link to="/admin/languages" className="block py-2 px-4 rounded-lg text-xs font-medium text-gray-700 hover:bg-primary-50 transition">Limbi</Link>
            </nav>
          </div>
        </aside>
        {/* Main Content */}        <main className="flex-1">
          <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-6">
            <Routes>
              <Route path="/" element={<DashboardHome />} />
              <Route path="/utilizatori" element={<AdminUsersPage />} />
              <Route path="/production-genres" element={<AdminProductionGenresPage />} />
              <Route path="/production-categories" element={<AdminProductionCategoriesPage />} />
              <Route path="/production-types" element={<AdminProductionTypesPage />} />
              <Route path="/languages" element={<AdminLanguagesPage />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
};

// Dashboard Home Component
const DashboardHome = () => {
  const [counts, setCounts] = useState({ productions: 0, works: 0, persons: 0, institutions: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [insights, setInsights] = useState({});
  const [details, setDetails] = useState({});

  useEffect(() => {    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const [prodRes, workRes, persRes, instRes, prodRecent, workRecent, persRecent, instRecent] = await Promise.all([
          apiClient.get('/api/productions/count'),
          apiClient.get('/api/works/count'),
          apiClient.get('/api/persons/count'),
          apiClient.get('/api/institutions/count'),
          apiClient.get('/api/productions/recent?limit=30'),
          apiClient.get('/api/works/recent?limit=30'),
          apiClient.get('/api/persons/recent?limit=30'),
          apiClient.get('/api/institutions/recent?limit=30'),
        ]);
        setCounts({
          productions: prodRes.data.count,
          works: workRes.data.count,
          persons: persRes.data.count,
          institutions: instRes.data.count,
        });
        // Compose recent activity
        const recentItems = [];
        prodRecent.data.recent?.forEach(item => recentItems.push({
          type: 'Spectacol',
          text: `Spectacol nou/actualizat: "${item.title}"${item.institution?.name ? ` - ${item.institution.name}` : ''}`,
          updatedAt: item.updatedAt || item.createdAt
        }));
        workRecent.data.recent?.forEach(item => recentItems.push({
          type: 'Lucrare',
          text: `Lucrare nouă/actualizată: "${item.title}"${item.authors?.length ? ` - ${item.authors.map(a => a.name).join(', ')}` : ''}`,
          updatedAt: item.updatedAt || item.createdAt
        }));
        persRecent.data.recent?.forEach(item => recentItems.push({
          type: 'Persoană',
          text: `Persoană nouă/actualizată: ${item.firstName} ${item.lastName}`,
          updatedAt: item.updatedAt || item.createdAt
        }));
        instRecent.data.recent?.forEach(item => recentItems.push({
          type: 'Instituție',
          text: `Instituție nouă/actualizată: ${item.name}`,
          updatedAt: item.updatedAt || item.createdAt
        }));
        recentItems.sort((a, b) => (dayjs(b.updatedAt).valueOf() || 0) - (dayjs(a.updatedAt).valueOf() || 0));
        setRecent(recentItems.slice(0, 8));

        // Calculate insights
        const now = dayjs();
        const last30 = now.subtract(30, 'day');
        const prod30 = prodRecent.data.recent?.filter(item => dayjs(item.updatedAt || item.createdAt).isAfter(last30)).length || 0;
        const work30 = workRecent.data.recent?.filter(item => dayjs(item.updatedAt || item.createdAt).isAfter(last30)).length || 0;
        const pers30 = persRecent.data.recent?.filter(item => dayjs(item.updatedAt || item.createdAt).isAfter(last30)).length || 0;
        const inst30 = instRecent.data.recent?.filter(item => dayjs(item.updatedAt || item.createdAt).isAfter(last30)).length || 0;
        const growth = {
          productions: prod30,
          works: work30,
          persons: pers30,
          institutions: inst30
        };
        // Find most active category
        const maxGrowth = Math.max(...Object.values(growth));
        const mostActive = Object.keys(growth).find(key => growth[key] === maxGrowth);
        // Compose summary
        let summary = '';
        if (maxGrowth === 0) {
          summary = 'Nu au fost adăugate sau actualizate date noi în ultimele 30 de zile.';
        } else {
          summary = `Cea mai activă categorie în ultima lună: ${{
            productions: 'Spectacole',
            works: 'Lucrări',
            persons: 'Persoane',
            institutions: 'Instituții'
          }[mostActive]} (${maxGrowth} actualizări).`;
        }
        setInsights({ growth, summary });

        // Extra details for digital signage tiles
        setDetails({
          productions: {
            lastUpdate: prodRecent.data.recent?.[0]?.updatedAt || prodRecent.data.recent?.[0]?.createdAt || null,
            funFact: `Cel mai vechi spectacol: ${prodRes.data.oldestTitle || 'N/A'}`,
            percentGrowth: prodRes.data.prevCount ? Math.round(100 * (prodRes.data.count - prodRes.data.prevCount) / (prodRes.data.prevCount || 1)) : 0
          },
          works: {
            lastUpdate: workRecent.data.recent?.[0]?.updatedAt || workRecent.data.recent?.[0]?.createdAt || null,
            funFact: `Cel mai popular autor: ${workRes.data.topAuthor || 'N/A'}`,
            percentGrowth: workRes.data.prevCount ? Math.round(100 * (workRes.data.count - workRes.data.prevCount) / (workRes.data.prevCount || 1)) : 0
          },
          persons: {
            lastUpdate: persRecent.data.recent?.[0]?.updatedAt || persRecent.data.recent?.[0]?.createdAt || null,
            funFact: `Țara cu cei mai mulți artiști: ${persRes.data.topCountry || 'N/A'}`,
            percentGrowth: persRes.data.prevCount ? Math.round(100 * (persRes.data.count - persRes.data.prevCount) / (persRes.data.prevCount || 1)) : 0
          },
          institutions: {
            lastUpdate: instRecent.data.recent?.[0]?.updatedAt || instRecent.data.recent?.[0]?.createdAt || null,
            funFact: `Județ cu cele mai multe instituții: ${instRes.data.topCounty || 'N/A'}`,
            percentGrowth: instRes.data.prevCount ? Math.round(100 * (instRes.data.count - instRes.data.prevCount) / (instRes.data.prevCount || 1)) : 0
          }
        });
      } catch (err) {
        setError('Eroare la încărcarea datelor dashboard.');
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) return <div>Se încarcă datele...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  // Helper for pretty date
  const prettyDate = d => d ? dayjs(d).format('DD MMM YYYY, HH:mm') : 'N/A';
  // Helper for percent color
  const percentColor = p => p > 0 ? 'text-green-600' : p < 0 ? 'text-red-600' : 'text-gray-500';

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Main tiles + subtiles for each category */}
        {['productions','works','persons','institutions'].map((cat, idx) => (
          <div key={cat} className="flex flex-col gap-2">
            {/* Main tile */}
            <div className={`p-4 rounded-lg border shadow-card ${cat==='productions' ? 'bg-blue-50 border-blue-100' : cat==='works' ? 'bg-green-50 border-green-100' : cat==='persons' ? 'bg-purple-50 border-purple-100' : 'bg-yellow-50 border-yellow-100'}`}>
              <div className={`text-lg font-semibold ${cat==='productions' ? 'text-blue-500' : cat==='works' ? 'text-green-500' : cat==='persons' ? 'text-purple-500' : 'text-yellow-500'}`}>{{
                productions: 'Spectacole',
                works: 'Lucrări',
                persons: 'Persoane',
                institutions: 'Instituții'
              }[cat]}</div>
              <div className="text-2xl font-bold mt-2">{counts[cat]}</div>
              <div className={`text-xs mt-2 ${cat==='productions' ? 'text-blue-700' : cat==='works' ? 'text-green-700' : cat==='persons' ? 'text-purple-700' : 'text-yellow-700'}`}>+{insights.growth?.[cat] || 0} în ultimele 30 zile</div>
            </div>
            {/* Subtiles */}
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="bg-white border border-gray-100 rounded-lg p-2 flex flex-col items-start">
                <span className="text-xs text-gray-500 mb-1">Ultima actualizare</span>
                <span className="text-xs font-semibold">{prettyDate(details[cat]?.lastUpdate)}</span>
              </div>
              <div className="bg-white border border-gray-100 rounded-lg p-2 flex flex-col items-start">
                <span className="text-xs text-gray-500 mb-1">Evoluție față de luna trecută</span>
                <span className={`text-xs font-semibold ${percentColor(details[cat]?.percentGrowth)}`}>{details[cat]?.percentGrowth > 0 ? '+' : ''}{details[cat]?.percentGrowth}%</span>
              </div>
              <div className="bg-white border border-gray-100 rounded-lg p-2 flex flex-col items-start md:col-span-2">
                <span className="text-xs text-gray-500 mb-1">Info</span>
                <span className="text-xs font-semibold">{details[cat]?.funFact}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 mb-4">
        <div className="bg-primary-50 border border-primary-100 rounded-lg p-4 flex items-center gap-3">
          <i className="fas fa-lightbulb text-primary-400 text-2xl"></i>
          <div className="text-sm text-primary-900 font-medium">{insights.summary}</div>
        </div>
      </div>
      <h3 className="text-lg font-semibold mt-8 mb-4">Activitate recentă</h3>
      <div className="border rounded-lg divide-y">
        {recent.length === 0 && <div className="p-3 text-gray-500">Nu există activitate recentă.</div>}
        {recent.map((item, idx) => (
          <div key={idx} className="p-3">{item.text}</div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;