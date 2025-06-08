import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import WorkForm from '../components/works/WorkForm.new';
import { 
  StandardCard, 
  StandardPagination, 
  StandardButton, 
  StandardInput, 
  StandardAlert,
  StandardModal
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const PAGE_SIZE = 10;

const WorksPage = () => {
  const { user, logout } = useAuth();
  const isAdmin = user && (user.role === 'admin' || user.role === 'moderator');
    // State
  const [works, setWorks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [years, setYears] = useState([]);
  
  const [filters, setFilters] = useState({ title: '', category: '', language: '', year: '' });
  const [sort, setSort] = useState('titleAsc');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editWork, setEditWork] = useState(null);
  
  // Fetch filter options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [catRes, langRes, yearRes] = await Promise.all([
          apiClient.get('/api/works/categories').catch(() => ({ data: [] })),
          apiClient.get('/api/works/languages').catch(() => ({ data: [] })),
          apiClient.get('/api/works/years').catch(() => ({ data: [] })),
        ]);
          const categoriesData = catRes.data || [];
        const languagesData = langRes.data || [];
        const yearsData = yearRes.data || [];
        
        console.log('Filter options loaded:', { categoriesData, languagesData, yearsData });
        
        setCategories(Array.isArray(categoriesData) ? categoriesData : []);
        setLanguages(Array.isArray(languagesData) ? languagesData : []);
        setYears(Array.isArray(yearsData) ? yearsData : []);
      } catch (err) {
        console.warn('Error loading filter options:', err);
        // Set empty arrays as fallback
        setCategories([]);
        setLanguages([]);
        setYears([]);
      }
    };
    fetchOptions();
  }, []);
  // Define fetchWorks function
  const fetchWorks = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.title ? { title: filters.title } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.language ? { language: filters.language } : {}),
        ...(filters.year ? { year: filters.year } : {}),
        sort,
      };
      
      console.log('Fetching works with params:', params);
      
      const res = await apiClient.get('/api/works', { params });
      
      console.log('Works fetch response:', res.data);
      
      const worksData = res.data.works || res.data.data || res.data || [];
      const paginationData = res.data.pagination || {};
      
      setWorks(worksData);
      setTotal(paginationData.total || worksData.length || 0);
      setPages(paginationData.pages || Math.ceil((paginationData.total || worksData.length) / PAGE_SIZE) || 1);
    } catch (err) {
      console.error('Error fetching works:', err);
      setError(err.response?.data?.message || 'Eroare la încărcarea lucrărilor. Vă rugăm încercați din nou.');
    }
    setLoading(false);
  };

  // Fetch works
  useEffect(() => {
    fetchWorks();
    // eslint-disable-next-line
  }, [filters, page, sort]);

  // Handlers
  const handleFilterChange = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };  
  const handleResetFilters = () => {
    setFilters({ title: '', category: '', language: '', year: '' });
    setPage(1);
  };

  const handleSortChange = (e) => {
    setSort(e.target.value);
    setPage(1);
  };
  
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
  };
  
  // Admin functionality handlers
  const handleAdd = () => {
    setEditWork(null);
    setShowForm(true);
  };

  const handleEdit = (work) => {
    setEditWork(work);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return;
    
    if (!window.confirm('Sigur vrei să ștergi această lucrare?')) return;
    try {
      await apiClient.delete(`/api/works/${id}`);
      setSuccess('Lucrarea a fost ștearsă cu succes.');
      fetchWorks();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      setError('Eroare la ștergere.');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };

  const handleFormSubmit = async (data) => {
    if (!isAdmin) return;
    
    try {
      // Verificăm dacă există un token valid înainte de a trimite cererea
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Nu sunteți autentificat. Vă rugăm să vă autentificați pentru a continua.');
      }
      
      // Verificăm dacă există probleme cu token-ul semnalate anterior
      if (localStorage.getItem('auth_issue') === 'token_problem') {
        localStorage.removeItem('auth_issue');
        if (window.confirm('S-ar putea să existe o problemă cu sesiunea dumneavoastră. Doriți să vă autentificați din nou?')) {
          logout();
          window.location.href = '/login';
          return;
        }
      }
      
      // Verificăm și pregătim datele pentru trimitere
      if (!data.title || data.title.trim() === '') {
        throw new Error('Titlul lucrării este obligatoriu');
      }
      
      console.log('Sending work data to backend:', JSON.stringify(data, null, 2));
      
      // Folosim apiClient pentru comunicarea cu backend-ul
      let response;
      if (editWork) {
        response = await apiClient.put(`/api/works/${editWork.id}`, data, {
          timeout: 15000 // 15 secunde timeout
        });
        setSuccess('Lucrarea a fost actualizată cu succes.');
      } else {
        response = await apiClient.post('/api/works', data, {
          timeout: 15000 // 15 secunde timeout
        });
        setSuccess('Lucrarea a fost adăugată cu succes.');
      }
      
      console.log('Work save response:', response.data);
      
      setShowForm(false);
      setPage(1);
      fetchWorks();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (error) {
      console.error('Error saving work:', error);
      
      // Extragem mesajul de eroare mai detaliat dacă există
      let detailedError = 'Eroare la salvare. Verificați consola pentru detalii.';
      
      if (error.response) {
        // Eroare de la server (4xx, 5xx)
        const status = error.response.status;
        let serverError;
        
        try {
          // Încercăm să parsăm mesajul de eroare în diferite formate
          if (error.response.data?.error) {
            serverError = error.response.data.error;
          } else if (error.response.data?.message) {
            serverError = error.response.data.message;
          } else if (typeof error.response.data === 'string') {
            serverError = error.response.data;
          } else {
            serverError = JSON.stringify(error.response.data);
          }
        } catch (e) {
          serverError = 'Eroare necunoscută';
          console.error('Eroare la parsarea răspunsului de eroare:', e);
        }
        
        detailedError = `Eroare server (${status}): ${serverError}`;
      } else if (error.request) {
        // Cererea a fost făcută dar nu am primit răspuns
        detailedError = 'Nu s-a primit răspuns de la server. Verificați conexiunea.';
      } else {
        // Eroare în pregătirea cererii
        detailedError = `Eroare la pregătirea cererii: ${error.message}`;
      }
      
      setError(detailedError);
      
      // Clear error message after 10 seconds
      setTimeout(() => {
        setError(null);
      }, 10000);
    }
  };    // UI
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări' },
  ];  return (
    <StandardPageLayout 
      className="bg-gradient-to-b from-primary-50 via-blue-50 to-white"
      title="Lucrări" 
      subtitle="Descoperă lucrările din literatura română și universală"
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      headerActions={isAdmin ? (
        <StandardButton
          variant="primary"
          onClick={handleAdd}
          icon="fas fa-plus"
          size="small"
          className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
        >
          Adaugă lucrare
        </StandardButton>
      ) : null}
    >
      <div className="pb-6">
        {/* Ultra compact search and filter bar */}
        <div className="mb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Search input - ultra compact */}
            <div className="flex-1 relative">
              <input
                type="text"
                name="title"
                value={filters.title}
                onChange={handleFilterChange}
                placeholder="Caută lucrări..."
                className="w-full py-2 pl-8 pr-8 text-sm rounded-md border border-gray-300 bg-white shadow-sm text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
              />
              <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                <i className="fas fa-search text-xs"></i>
              </div>
              {filters.title && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, title: '' })}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <i className="fas fa-times text-xs"></i>
                </button>
              )}
            </div>
            
            {/* Ultra compact filter toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center justify-center px-3 py-2 border border-gray-300 rounded-md bg-white hover:bg-gray-50 transition-colors shadow-sm text-sm"
            >
              <i className="fas fa-filter text-gray-500 text-xs mr-1.5"></i>
              <span className="text-gray-700 font-medium">Filtre</span>
              <i className={`fas fa-chevron-${showFilters ? 'up' : 'down'} text-gray-400 text-xs ml-1.5`}></i>
            </button>
          </div>
        </div>

        {/* Content wrapper with better centering and responsive max-width */}
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Better positioned Filters Sidebar - reduced width */}
            <div className={`${!showFilters && 'hidden'} transition-all duration-300 lg:w-64 flex-shrink-0`}>
              <div className="sticky top-4">
                <StandardCard className="shadow-lg border border-primary-200 rounded-lg bg-white overflow-hidden">
                  <div className="bg-primary-50 -mx-4 -mt-4 px-4 py-3 mb-4 border-b border-primary-100">
                    <h3 className="text-base font-semibold text-primary-800 flex items-center gap-2">
                      <i className="fas fa-sliders-h text-primary-600 text-sm"></i>
                      <span>Filtre avansate</span>
                    </h3>
                  </div>
                  
                  {/* Manual compact filters implementation */}
                  <div className="space-y-3">
                    {/* Category Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-tags mr-1 text-gray-500"></i>
                        Categoria
                      </label>
                      <select
                        name="category"
                        value={filters.category}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate categoriile</option>
                        {categories.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    {/* Language Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-language mr-1 text-gray-500"></i>
                        Limba
                      </label>
                      <select
                        name="language"
                        value={filters.language}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate limbile</option>
                        {languages.map(l => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar-alt mr-1 text-gray-500"></i>
                        Anul publicării
                      </label>
                      <select
                        name="year"
                        value={filters.year}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate anii</option>
                        {years.map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>

                    {/* Reset Button */}
                    <button
                      onClick={handleResetFilters}
                      className="w-full bg-primary-50 hover:bg-primary-100 text-primary-700 font-medium mt-4 py-2 rounded-md transition-colors duration-300 border border-primary-200 text-sm"
                    >
                      <i className="fas fa-eraser mr-1"></i>
                      Resetează filtrele
                    </button>
                  </div>
                </StandardCard>
              </div>
            </div>            {/* Main Content Area - matching PersonsPage */}
            <div className="flex-1 min-w-0">
              {/* Status Bar */}
              <StandardCard className="mb-4 p-3 shadow-sm border border-primary-200 rounded-lg bg-white">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div className="flex items-center gap-3">
                    {total > 0 && (
                      <div className="text-sm text-primary-700 font-medium">
                        <i className="fas fa-book mr-2 text-primary-600 text-sm"></i>
                        <span className="font-semibold">{total.toLocaleString()}</span> {total === 1 ? 'lucrare găsită' : 'lucrări găsite'}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <label className="block text-xs font-semibold text-primary-700 mb-1">Sortare</label>
                      <div className="flex items-center border border-primary-300 rounded-md overflow-hidden">
                        <div className="bg-primary-50 p-1.5 border-r border-primary-200">
                          <i className="fas fa-sort text-primary-600 text-xs"></i>
                        </div>
                        <select
                          value={sort}
                          onChange={handleSortChange}
                          className="text-sm border-0 rounded-r-md px-3 py-1.5 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all"
                        >
                          <option value="titleAsc">Titlu (A-Z)</option>
                          <option value="titleDesc">Titlu (Z-A)</option>
                          <option value="yearAsc">An (crescător)</option>
                          <option value="yearDesc">An (descrescător)</option>
                          <option value="authorAsc">Autor (A-Z)</option>
                          <option value="authorDesc">Autor (Z-A)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </StandardCard>              
              {/* Works Grid - matching PersonsPage layout */}
              {loading ? (
                <div className="flex justify-center items-center py-32">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
                </div>
              ) : works.length === 0 ? (
                <StandardCard className="p-12 text-center border-gray-100 shadow-sm">
                  <div className="text-gray-300 text-6xl mb-6">
                    <i className="fas fa-book"></i>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-700 mb-3">Nicio lucrare găsită</h3>
                  <p className="text-gray-500 text-sm max-w-md mx-auto leading-relaxed">
                    Nu există lucrări care să corespundă criteriilor de filtrare. 
                    Încearcă să modifici filtrele sau să cauți după alți termeni.
                  </p>
                  {(filters.title || filters.category || filters.language || filters.year) && (
                    <StandardButton
                      variant="outline"
                      size="small"
                      onClick={handleResetFilters}
                      className="mt-4"
                    >
                      <i className="fas fa-undo mr-2"></i>
                      Resetează filtrele
                    </StandardButton>
                  )}
                </StandardCard>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {works.map(work => (
                    <StandardCard 
                      key={work.id} 
                      className="group overflow-hidden hover:shadow-lg transition-all duration-300 border-gray-100 hover:border-gray-200 relative"
                    >
                      {/* Image section */}
                      <div className="relative h-40 bg-gradient-to-br from-primary-50 to-blue-100 overflow-hidden">
                        {work.coverImage ? (
                          <img 
                            src={work.coverImage} 
                            alt={work.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="flex justify-center items-center h-full text-primary-300">
                            <i className="fas fa-book text-4xl"></i>
                          </div>
                        )}
                        
                        {/* Admin controls overlay */}
                        {isAdmin && (
                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-all duration-300 flex gap-1">
                            <StandardButton
                              variant="light"
                              size="icon"
                              onClick={() => handleEdit(work)}
                              className="bg-white/90 backdrop-blur-sm shadow-sm hover:bg-white border border-white/50"
                              title="Editează lucrarea"
                            >
                              <i className="fas fa-edit text-xs text-gray-600"></i>
                            </StandardButton>
                            <StandardButton
                              variant="light"
                              size="icon"
                              onClick={() => handleDelete(work.id)}
                              className="bg-white/90 backdrop-blur-sm shadow-sm hover:bg-red-50 hover:text-red-600 border border-white/50"
                              title="Șterge lucrarea"
                            >
                              <i className="fas fa-trash-alt text-xs"></i>
                            </StandardButton>
                          </div>
                        )}
                        
                        {/* Year badge */}
                        {work.publicationYear && (
                          <div className="absolute bottom-2 left-2">
                            <span className="inline-block px-2 py-1 text-xs font-medium bg-white/90 backdrop-blur-sm text-gray-700 rounded-lg shadow-sm">
                              {work.publicationYear}
                            </span>
                          </div>
                        )}
                      </div>
                      
                      {/* Content section */}
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex-1">
                          {/* Title and subtitle */}
                          <div className="mb-3">
                            <h3 className="text-sm font-semibold text-gray-900 leading-tight mb-1 group-hover:text-primary-700 transition-colors">
                              <a href={`/work/${work.id}`} className="block">
                                {work.title}
                              </a>
                            </h3>
                            {work.originalTitle && (
                              <p className="text-xs text-gray-500 italic font-medium">
                                {work.originalTitle}
                              </p>
                            )}
                          </div>
                          
                          {/* Author */}
                          {work.author && (
                            <div className="mb-3">
                              <a 
                                href={`/person/${work.author.id}`} 
                                className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 transition-colors"
                              >
                                <i className="fas fa-user text-primary-400"></i>
                                {work.author.firstName} {work.author.lastName}
                              </a>
                            </div>
                          )}
                          
                          {/* Literary type */}
                          {work.literaryType && (
                            <div className="mb-3">
                              <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-primary-50 text-primary-700 rounded-full border border-primary-100">
                                <i className="fas fa-tag mr-1 text-primary-400"></i>
                                {work.literaryType}
                              </span>
                            </div>
                          )}
                          
                          {/* Description */}
                          {work.description && (
                            <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                              {work.description.length > 120 
                                ? `${work.description.substring(0, 120)}...` 
                                : work.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </StandardCard>
                  ))}
                </div>
              )}
                {/* Pagination */}
              {pages > 1 && (
                <div className="mt-8 flex justify-center">
                  <StandardPagination
                    currentPage={page}
                    totalPages={pages}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <StandardCard className="w-full max-w-4xl max-h-[90vh] overflow-auto shadow-2xl border-0 rounded-lg">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">
                {editWork ? 'Editează lucrarea' : 'Adaugă lucrare nouă'}
              </h3>
              <StandardButton
                variant="ghost"
                size="small"
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
              >
                <i className="fas fa-times"></i>
              </StandardButton>
            </div>
            <WorkForm 
              work={editWork} 
              onSubmit={handleFormSubmit} 
              buttonText={editWork ? 'Salvează modificările' : 'Adaugă'} 
            />
          </StandardCard>
        </div>
      )}
    </StandardPageLayout>
  );
};

export default WorksPage;