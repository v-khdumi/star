import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProductionForm from '../components/productions/ProductionForm';
import { 
  StandardCard, 
  StandardInput, 
  StandardButton,
  StandardPagination,
  StandardAlert
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import StandardFilterPanel from '../components/common/StandardFilterPanel';

const PAGE_SIZE = 10;

const ProductionsPage = () => {
  const { user } = useAuth();
  const isAdmin = user && (user.role === 'admin' || user.role === 'moderator');
    // State for productions and filters
  const [productions, setProductions] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [types, setTypes] = useState([]);
  const [genres, setGenres] = useState([]);
  const [filters, setFilters] = useState({ title: '', institutionId: '', type: '', genre: '', year: '' });
  const [sort, setSort] = useState('premiereDateDesc');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showFilters, setShowFilters] = useState(false); // State for filter visibility on mobile
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editProduction, setEditProduction] = useState(null);
  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [instRes, typeRes, genreRes] = await Promise.all([
          axios.get('/api/institutions'),
          axios.get('/api/productions/types'),
          axios.get('/api/productions/genres'),
        ]);
        setInstitutions(instRes.data.institutions || []);
        setTypes(typeRes.data || []);
        setGenres(genreRes.data || []);
      } catch {}
    };
    fetchOptions();
  }, []);
  // Define fetchProductions function
  const fetchProductions = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.title ? { title: filters.title } : {}),
        ...(filters.institutionId ? { institutionId: filters.institutionId } : {}),
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.genre ? { genre: filters.genre } : {}),
        ...(filters.year ? { year: filters.year } : {}),
        sort,
      };
      const res = await axios.get('/api/productions', { params });
      setProductions(res.data.productions || res.data.productions?.productions || []);
      setTotal(res.data.pagination?.total || 0);
      setPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError('Eroare la încărcarea spectacolelor.');
    }
    setLoading(false);
  };
  // Fetch productions when filters/page/sort change
  useEffect(() => {
    fetchProductions();
    // eslint-disable-next-line
  }, [filters, page, sort]);

  // Handlers
  const handleFilterChange = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };  const handleResetFilters = () => {
    setFilters({ title: '', institutionId: '', type: '', genre: '', year: '' });
    setPage(1);
  };

  const handleSortChange = (e) => {
    setSort(e.target.value);
    setPage(1);
  };
  
  // Admin functionality handlers
  const handleAdd = () => {
    setEditProduction(null);
    setShowForm(true);
  };

  const handleEdit = (prod) => {
    setEditProduction(prod);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return;
    
    if (!window.confirm('Sigur vrei să ștergi acest spectacol?')) return;
    try {
      await axios.delete(`/api/productions/${id}`);
      setSuccess('Spectacolul a fost șters cu succes.');
      fetchProductions();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch {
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
      if (editProduction) {
        await axios.put(`/api/productions/${editProduction.id}`, data);
        setSuccess('Spectacolul a fost actualizat cu succes.');
      } else {
        await axios.post('/api/productions', data);
        setSuccess('Spectacolul a fost adăugat cu succes.');
      }
      setShowForm(false);
      setPage(1);
      fetchProductions();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch {
      setError('Eroare la salvare.');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }  };
  
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole' },
  ];
  // UI
  return (
    <StandardPageLayout 
      className="bg-gradient-to-b from-primary-50 via-blue-50 to-white"
      title="Spectacole"
      subtitle="Descoperă spectacolele și evenimentele din arta teatrală română"
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      headerActions={isAdmin ? (
        <StandardButton
          variant="primary"
          onClick={handleAdd}
          icon="fas fa-plus"
          size="small"
          className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
        >
          Adaugă spectacol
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
                placeholder="Caută spectacole..."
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
        </div>        {/* Content wrapper with better centering and responsive max-width */}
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
                    {/* Institution Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-university mr-1 text-gray-500"></i>
                        Instituție
                      </label>
                      <select
                        name="institutionId"
                        value={filters.institutionId}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate instituțiile</option>
                        {institutions.map(inst => (
                          <option key={inst.id} value={inst.id}>{inst.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Type Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-layer-group mr-1 text-gray-500"></i>
                        Tip spectacol
                      </label>
                      <select
                        name="type"
                        value={filters.type}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate tipurile</option>
                        {types.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>

                    {/* Genre Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-tags mr-1 text-gray-500"></i>
                        Gen
                      </label>
                      <select
                        name="genre"
                        value={filters.genre}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate genurile</option>
                        {genres.map(genre => (
                          <option key={genre} value={genre}>{genre}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar mr-1 text-gray-500"></i>
                        Anul premierei
                      </label>
                      <input
                        type="number"
                        name="year"
                        value={filters.year}
                        onChange={handleFilterChange}
                        placeholder="ex: 2020"
                        min="1800"
                        max={new Date().getFullYear()}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      />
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
            </div>

            {/* Compact Main Content */}
            <div className="flex-1 min-w-0">
              {/* Compact Status Bar */}
              <StandardCard className="mb-4 p-4 shadow-md border border-primary-200 rounded-lg bg-white">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div className="flex items-center gap-3">
                    {total > 0 && (
                      <div className="text-sm text-primary-700 font-medium">
                        <i className="fas fa-theater-masks mr-2 text-primary-600 text-sm"></i>
                        <span className="font-semibold">{total.toLocaleString()}</span> {total === 1 ? 'spectacol găsit' : 'spectacole găsite'}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col md:flex-row md:items-center gap-3 w-full md:w-auto">
                    <div className="relative">
                      <label className="block text-xs font-semibold text-primary-700 mb-1">Sortare</label>
                      <div className="flex items-center border border-primary-300 rounded-md overflow-hidden">
                        <div className="bg-primary-50 p-1.5 border-r border-primary-200">
                          <i className="fas fa-sort text-primary-600 text-xs"></i>
                        </div>
                        <select
                          value={sort}
                          onChange={handleSortChange}
                          className="appearance-none border-0 py-1.5 pl-2 pr-6 bg-white text-gray-700 focus:ring-0 focus:border-0 text-sm w-full"
                        >
                          <option value="premiereDateDesc">Dată premieră (desc)</option>
                          <option value="premiereDateAsc">Dată premieră (asc)</option>
                          <option value="titleAsc">Titlu (A-Z)</option>
                          <option value="titleDesc">Titlu (Z-A)</option>
                        </select>
                        <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-gray-500 top-5">
                          <i className="fas fa-chevron-down text-xs"></i>
                        </div>
                      </div>
                    </div>
                    
                    {total > 0 && (
                      <div className="text-xs text-white bg-primary-600 px-3 py-1.5 rounded-md shadow-sm border border-primary-700 font-medium">
                        {(page-1)*PAGE_SIZE+1} - {Math.min(page*PAGE_SIZE, total)} din {total}
                      </div>
                    )}
                  </div>
                </div>
              </StandardCard>              {/* Success and error messages */}
              {success && (
                <StandardAlert 
                  variant="success" 
                  dismissible 
                  onDismiss={() => setSuccess('')}
                  className="mb-3"
                >
                  {success}
                </StandardAlert>
              )}
              
              {error && (
                <StandardAlert 
                  variant="error" 
                  dismissible 
                  onDismiss={() => setError(null)}
                  className="mb-3"
                >
                  {error}
                </StandardAlert>              )}
              
              <StandardCard className="mb-8">
                {loading ? (
                  <div className="text-center text-gray-400 text-base font-medium py-8 animate-pulse">
                    Încărcăm conținutul...
                  </div>
                ) : productions.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Nu există spectacole disponibile.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {productions.map(prod => (
                      <StandardCard
                        key={prod.id}
                        className="overflow-hidden h-full"
                        hoverable
                        noPadding
                      >
                        <div className="relative h-40 bg-gradient-to-br from-gray-50 to-rose-50">
                          {prod.images && prod.images.length > 0 ? (
                            <img 
                              src={prod.images[0].url} 
                              alt={prod.title} 
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = '/images/profile-placeholder.jpg';
                                e.target.className = "w-full h-full object-cover opacity-50";
                              }}
                            />
                          ) : (
                            <div className="flex justify-center items-center h-full text-gray-300">
                              <i className="fas fa-theater-masks text-4xl"></i>
                            </div>
                          )}
                          {isAdmin && (
                            <div className="absolute top-2 right-2 flex space-x-1">
                              <StandardButton
                                onClick={() => handleEdit(prod)}
                                variant="ghost"
                                size="small"
                                className="bg-white bg-opacity-90 rounded-full"
                                icon="fas fa-edit"
                              />
                              <StandardButton
                                onClick={() => handleDelete(prod.id)}
                                variant="ghost"
                                size="small"
                                className="bg-white bg-opacity-90 rounded-full hover:text-red-600"
                                icon="fas fa-trash-alt"
                              />
                            </div>
                          )}
                        </div>
                        <div className="p-4">
                          <h3 className="text-sm font-semibold text-gray-900 leading-tight">
                            <Link
                              to={`/spectacole/${prod.id}`}
                              className="hover:text-primary-600"
                            >
                              {prod.title}
                            </Link>
                          </h3>
                          
                          <div className="mt-2 flex flex-wrap gap-1">
                            {prod.type && (
                              <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                {prod.type}
                              </span>
                            )}
                            {prod.genre && (
                              <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                {prod.genre}
                              </span>
                            )}
                          </div>
                          
                          <div className="text-xs text-gray-600 mt-2 space-y-1">
                            {prod.premiereDate && (
                              <p>Data premierei: {new Date(prod.premiereDate).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                            )}
                            {prod.institution?.name && (
                              <p>Instituție: {prod.institution.name}</p>
                            )}
                            {prod.season && (
                              <p>Stagiunea: {prod.season}</p>
                            )}
                          </div>
                          
                          {prod.work && (
                            <div className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-100">
                              <p>Lucrare: {prod.work.title}</p>
                              {prod.music && <p>Muzică: {prod.music}</p>}
                              {prod.libretto && <p>Libret: {prod.libretto}</p>}
                            </div>
                          )}
                        </div>
                      </StandardCard>
                    ))}
                  </div>
                )}
              </StandardCard>

              <StandardPagination
                currentPage={page}
                totalPages={pages}
                totalItems={total}
                onPageChange={setPage}
                itemsPerPage={PAGE_SIZE}
              />
            </div>
          </div>        </div>
      </div>      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4 overflow-auto backdrop-blur-sm">
          <StandardCard className="w-full max-w-4xl max-h-[95vh] overflow-auto shadow-2xl border-0 rounded-lg">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">
                {editProduction ? 'Editează spectacolul' : 'Adaugă spectacol nou'}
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
            <ProductionForm 
              production={editProduction} 
              onSubmit={handleFormSubmit} 
              buttonText={editProduction ? 'Salvează modificările' : 'Adaugă'} 
            />
          </StandardCard>
        </div>
      )}
    </StandardPageLayout>
  );
};

export default ProductionsPage;