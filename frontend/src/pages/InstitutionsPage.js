import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import InstitutionForm from '../components/institutions/InstitutionForm.new';
import InstitutionDetailsPopup from '../components/institutions/InstitutionDetailsPopup';
import { 
  StandardCard, 
  StandardPagination, 
  StandardButton, 
  StandardAlert 
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const PAGE_SIZE = 10;

const InstitutionsPage = () => {
  const { user } = useAuth();
  const isAdmin = user && (user.role === 'admin' || user.role === 'moderator');
  
  // State matching PersonsPage exactly
  const [institutions, setInstitutions] = useState([]);
  const [types, setTypes] = useState([]);
  const [cities, setCities] = useState([]);
  const [foundedYears, setFoundedYears] = useState([]);
  const [filters, setFilters] = useState({ name: '', type: '', city: '', foundedYear: '' });
  const [sort, setSort] = useState('nameAsc');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');  
  const [showFilters, setShowFilters] = useState(false);
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editInstitution, setEditInstitution] = useState(null);
  
  // Institution details modal state
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [showInstitutionModal, setShowInstitutionModal] = useState(false);

  // Fetch institutions function matching PersonsPage pattern
  const fetchInstitutions = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.name ? { name: filters.name } : {}),
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.city ? { city: filters.city } : {}),
        ...(filters.foundedYear ? { foundedYear: filters.foundedYear } : {}),
        sort,
      };
      
      console.log('Fetching institutions with params:', params);
      const res = await apiClient.get('/api/institutions', { params });
      console.log('API Response:', res.data);
      
      const institutionsData = res.data.institutions || res.data.data || res.data || [];
      const paginationData = res.data.pagination || {};
      
      setInstitutions(institutionsData);
      setTotal(paginationData.total || institutionsData.length || 0);
      setPages(paginationData.pages || Math.ceil((paginationData.total || institutionsData.length) / PAGE_SIZE) || 1);
    } catch (err) {
      console.error('Error fetching institutions:', err);
      setError(err.response?.data?.message || 'Eroare la încărcarea instituțiilor. Vă rugăm încercați din nou.');
    }
    setLoading(false);
  };

  // Fetch filter options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [typeRes, cityRes, yearRes] = await Promise.all([
          apiClient.get('/api/institutions/types').catch(() => ({ data: [] })),
          apiClient.get('/api/institutions/cities').catch(() => ({ data: [] })),
          apiClient.get('/api/institutions/founded-years').catch(() => ({ data: [] })),
        ]);
        
        const typesData = typeRes.data || [];
        const citiesData = cityRes.data || [];
        const yearsData = yearRes.data || [];
        
        console.log('Filter options loaded:', { typesData, citiesData, yearsData });
        
        setTypes(Array.isArray(typesData) ? typesData : []);
        setCities(Array.isArray(citiesData) ? citiesData : []);
        setFoundedYears(Array.isArray(yearsData) ? yearsData : []);
      } catch (err) {
        console.warn('Error loading filter options:', err);
        // Set empty arrays as fallback
        setTypes([]);
        setCities([]);
        setFoundedYears([]);
      }
    };
    fetchOptions();
  }, []);

  // Fetch institutions
  useEffect(() => {
    fetchInstitutions();
    // eslint-disable-next-line
  }, [filters, page, sort]);

  // Admin functionality handlers
  const handleAdd = () => {
    setEditInstitution(null);
    setShowForm(true);
  };

  const handleEdit = (institution) => {
    setEditInstitution(institution);
    setShowForm(true);
  };
  
  const handleDelete = async (id) => {
    if (!isAdmin) return;
    
    if (!window.confirm('Sigur vrei să ștergi această instituție?')) return;
    try {
      await apiClient.delete(`/api/institutions/${id}`);
      setSuccess('Instituția a fost ștearsă cu succes.');
      fetchInstitutions();
      
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch {
      setError('Eroare la ștergere.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };  
  
  const handleFormSubmit = async (data) => {
    if (!isAdmin) return;
    
    try {       
      const formattedData = {
        name: data.name,
        type: data.type || 'other',
        city: data.city || '',
        country: data.country || 'România',
        address: data.address || '',
        county: data.county || '',
        foundedYear: data.foundedYear ? parseInt(data.foundedYear) : null,
        closedYear: data.closedYear ? parseInt(data.closedYear) : null,
        description: data.description || '',
        contact_email: data.contactEmail || '',
        contact_phone: data.contactPhone || '',
        website: data.website || ''
      };
      
      console.log('Submitting institution data:', formattedData);
      
      if (editInstitution) {
        await apiClient.put(`/api/institutions/${editInstitution.id}`, formattedData);
        setSuccess('Instituția a fost actualizată cu succes.');
      } else {
        await apiClient.post('/api/institutions', formattedData);
        setSuccess('Instituția a fost adăugată cu succes.');
      }
      setShowForm(false);
      setPage(1);
      fetchInstitutions();
      
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      console.error('Error saving institution:', err);
      setError('Eroare la salvare.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };
  
  // Handlers matching PersonsPage exactly
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };
  
  const handleResetFilters = () => {
    setFilters({ name: '', type: '', city: '', foundedYear: '' });
    setPage(1);
  };
  
  const handleSortChange = (e) => {
    setSort(e.target.value);
    setPage(1);
  };
  
  const handleViewInstitution = (institution, e) => {
    e.preventDefault();
    setSelectedInstitution(institution);
    setShowInstitutionModal(true);
  };
  
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Instituții', to: '/institutions' }
  ];

  return (
    <StandardPageLayout 
      className="bg-gradient-to-b from-primary-50 via-blue-50 to-white"
      title="Instituții"
      subtitle="Descoperă arta teatrală română"
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      headerActions={isAdmin ? (
        <StandardButton
          variant="primary"
          onClick={handleAdd}
          icon="fas fa-plus"
          size="small"
          className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
        >
          Adaugă instituție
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
                name="name"
                value={filters.name}
                onChange={handleFilterChange}
                placeholder="Caută instituții..."
                className="w-full py-2 pl-8 pr-8 text-sm rounded-md border border-gray-300 bg-white shadow-sm text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
              />
              <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                <i className="fas fa-search text-xs"></i>
              </div>
              {filters.name && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, name: '' })}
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
                    {/* Type Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-building mr-1 text-gray-500"></i>
                        Tip instituție
                      </label>
                      <select
                        name="type"
                        value={filters.type}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate tipurile</option>
                        {types.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    {/* Founded Year Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar-alt mr-1 text-gray-500"></i>
                        Anul înființării
                      </label>
                      <select
                        name="foundedYear"
                        value={filters.foundedYear}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate anii</option>
                        {foundedYears.map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>

                    {/* City Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-map-marker-alt mr-1 text-gray-500"></i>
                        Orașul
                      </label>
                      <select
                        name="city"
                        value={filters.city}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate orașele</option>
                        {cities.map(c => (
                          <option key={c} value={c}>{c}</option>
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
            </div>

            {/* Compact Main Content */}
            <div className="flex-1 min-w-0">
              {/* Compact Status Bar */}
              <StandardCard className="mb-4 p-4 shadow-md border border-primary-200 rounded-lg bg-white">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div className="flex items-center gap-3">
                    {total > 0 && (
                      <div className="text-sm text-primary-700 font-medium">
                        <i className="fas fa-building mr-2 text-primary-600 text-sm"></i>
                        <span className="font-semibold">{total.toLocaleString()}</span> {total === 1 ? 'instituție găsită' : 'instituții găsite'}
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
                          <option value="nameAsc">Nume (A-Z)</option>
                          <option value="nameDesc">Nume (Z-A)</option>
                          <option value="typeAsc">Tip (A-Z)</option>
                          <option value="typeDesc">Tip (Z-A)</option>
                          <option value="foundedYearAsc">Anul înființării (crescător)</option>
                          <option value="foundedYearDesc">Anul înființării (descrescător)</option>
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
              </StandardCard>

              {/* Compact Messages */}
              {success && (
                <StandardAlert 
                  variant="success" 
                  dismissible 
                  onDismiss={() => setSuccess('')} 
                  className="mb-4 border border-green-100 shadow-sm animate-fadeIn text-sm"
                  icon="fas fa-check-circle"
                >
                  {success}
                </StandardAlert>
              )}
              {error && (
                <StandardAlert 
                  variant="error" 
                  dismissible 
                  onDismiss={() => setError(null)} 
                  className="mb-4 border border-red-100 shadow-sm animate-fadeIn text-sm"
                  icon="fas fa-exclamation-circle"
                >
                  {error}
                </StandardAlert>
              )}

              {/* Compact Loading Skeletons */}
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  {Array(6).fill().map((_, i) => (
                    <div key={i} className="bg-white rounded-lg overflow-hidden border border-gray-100 shadow-md relative">
                      <div className="h-40 bg-gradient-to-r from-gray-100 to-gray-200 animate-pulse relative overflow-hidden">
                        <div className="absolute inset-0 bg-shimmer"></div>
                      </div>
                      <div className="p-3 space-y-2">
                        <div className="h-4 bg-gradient-to-r from-gray-200 to-gray-100 rounded animate-pulse relative overflow-hidden">
                          <div className="absolute inset-0 bg-shimmer"></div>
                        </div>
                        <div className="flex">
                          <div className="h-5 w-20 rounded-md bg-gradient-to-r from-primary-50 to-blue-50 animate-pulse relative overflow-hidden">
                            <div className="absolute inset-0 bg-shimmer"></div>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full bg-primary-100 animate-pulse relative overflow-hidden">
                              <div className="absolute inset-0 bg-shimmer"></div>
                            </div>
                            <div className="h-2 w-1/2 bg-gradient-to-r from-gray-200 to-gray-100 rounded animate-pulse relative overflow-hidden">
                              <div className="absolute inset-0 bg-shimmer"></div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full bg-primary-100 animate-pulse relative overflow-hidden">
                              <div className="absolute inset-0 bg-shimmer"></div>
                            </div>
                            <div className="h-2 w-2/3 bg-gradient-to-r from-gray-200 to-gray-100 rounded animate-pulse relative overflow-hidden">
                              <div className="absolute inset-0 bg-shimmer"></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
                  <div className="text-center py-12 px-6">
                    <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center rounded-full bg-red-50 shadow-inner border border-red-100">
                      <i className="fas fa-exclamation-triangle text-red-500 text-2xl"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">Nu am putut încărca instituțiile</h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">{error}</p>
                    <div className="flex justify-center gap-3">
                      <StandardButton 
                        variant="primary" 
                        onClick={fetchInstitutions}
                        icon="fas fa-sync"
                        size="small"
                        className="shadow-md hover:shadow-lg transition-all duration-300 px-4 py-2"
                      >
                        Încearcă din nou
                      </StandardButton>
                      <StandardButton 
                        variant="outline" 
                        onClick={handleResetFilters} 
                        icon="fas fa-eraser"
                        size="small"
                        className="shadow-sm hover:shadow-md transition-all duration-300 px-4 py-2 border-gray-300 hover:border-primary-500"
                      >
                        Resetează filtrele
                      </StandardButton>
                    </div>
                  </div>
                </div>
              ) : institutions.length === 0 ? (
                <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
                  <div className="text-center py-12 px-6">
                    <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center rounded-full bg-gray-50 shadow-inner border border-gray-100">
                      <i className="fas fa-building text-gray-300 text-2xl"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">Nu există instituții disponibile</h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                      {Object.values(filters).some(v => v) 
                        ? 'Nu am găsit instituții care să corespundă criteriilor de filtrare.' 
                        : 'Nu există încă instituții în baza de date.'
                      }
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      {Object.values(filters).some(v => v) && (
                        <StandardButton 
                          variant="primary" 
                          onClick={handleResetFilters} 
                          icon="fas fa-eraser"
                          size="small"
                          className="shadow-md hover:shadow-lg transition-all duration-300 px-4 py-2"
                        >
                          Resetează filtrele
                        </StandardButton>
                      )}
                      
                      {isAdmin && (
                        <StandardButton 
                          variant={Object.values(filters).some(v => v) ? "outline" : "primary"}
                          onClick={handleAdd} 
                          icon="fas fa-plus"
                          className={`shadow-md hover:shadow-lg transition-all duration-300 px-6 py-3 ${
                            Object.values(filters).some(v => v) 
                              ? "border-gray-300 hover:border-primary-500" 
                              : ""
                          }`}
                        >
                          Adaugă instituție nouă
                        </StandardButton>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  {institutions.map(institution => (
                    <div 
                      key={institution.id} 
                      className="group bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer transform hover:-translate-y-1 border border-gray-100"
                      onClick={(e) => handleViewInstitution(institution, e)}
                    >
                      <div className="relative h-40 bg-gradient-to-br from-gray-50 to-primary-50 overflow-hidden">
                        {/* Gradient overlay always visible for consistency */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10"></div>
                        
                        {institution.image ? (
                          <img 
                            src={institution.image} 
                            alt={institution.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                            loading="lazy"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentNode.classList.add('flex', 'justify-center', 'items-center');
                              const fallbackIcon = document.createElement('i');
                              fallbackIcon.className = 'fas fa-building text-4xl text-gray-200';
                              e.target.parentNode.appendChild(fallbackIcon);
                            }}
                          />
                        ) : (
                          <div className="flex justify-center items-center h-full bg-gradient-to-br from-gray-50 to-primary-50">
                            <i className="fas fa-building text-4xl text-gray-200 group-hover:text-primary-100 transition-colors duration-300"></i>
                          </div>
                        )}
                        
                        {/* Floating tag for type */}
                        {institution.type && (
                          <div className="absolute top-2 left-2 z-20">
                            <span className="inline-flex items-center px-2 py-1 text-xs rounded-md font-medium bg-white/90 text-primary-700 backdrop-blur-sm shadow-sm group-hover:bg-primary-50 transition-colors duration-300">
                              <i className="fas fa-building mr-1 text-xs"></i>
                              {institution.type}
                            </span>
                          </div>
                        )}
                        
                        {/* Admin actions */}
                        {isAdmin && (
                          <div className="absolute top-2 right-2 flex space-x-1 z-20 opacity-70 group-hover:opacity-100 transform scale-90 group-hover:scale-100 transition-all duration-300" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEdit(institution);
                              }}
                              title="Editează"
                              className="p-1.5 rounded-md bg-white/80 hover:bg-white text-primary-600 shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110"
                            >
                              <i className="fas fa-edit text-xs"></i>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(institution.id);
                              }}
                              title="Șterge"
                              className="p-1.5 rounded-md bg-white/80 hover:bg-white text-red-600 shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110"
                            >
                              <i className="fas fa-trash-alt text-xs"></i>
                            </button>
                          </div>
                        )}
                        
                        {/* Name in image overlay */}
                        <div className="absolute bottom-0 left-0 right-0 px-3 py-2 z-10">
                          <h3 className="text-sm font-semibold text-white drop-shadow-md line-clamp-2">
                            {institution.name}
                          </h3>
                        </div>
                      </div>
                      
                      <div className="p-3">
                        <div className="flex flex-col space-y-1 text-xs text-gray-600 mb-3">
                          {institution.foundedYear && (
                            <div className="flex items-center">
                              <i className="fas fa-calendar-alt text-primary-500 mr-2 w-3 text-center"></i>
                              <span>Înființată în {institution.foundedYear}</span>
                            </div>
                          )}
                          {(institution.city || institution.country) && (
                            <div className="flex items-start">
                              <i className="fas fa-map-marker-alt text-primary-500 mr-2 w-3 text-center mt-0.5"></i>
                              <span className="line-clamp-1">
                                {institution.city && <span>{institution.city}</span>}
                                {institution.city && institution.country && <span>, </span>}
                                {institution.country && <span>{institution.country}</span>}
                              </span>
                            </div>
                          )}
                          {institution.description && (
                            <div className="flex items-start">
                              <i className="fas fa-info-circle text-primary-500 mr-2 w-3 text-center mt-0.5"></i>
                              <span className="line-clamp-2 text-xs">
                                {institution.description.length > 80 
                                  ? `${institution.description.substring(0, 80)}...` 
                                  : institution.description}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {pages > 1 && (
                <div className="mt-6">
                  <StandardPagination
                    currentPage={page}
                    totalPages={pages}
                    onPageChange={setPage}
                  />
                </div>
              )}

              {/* Compact Form Modal */}
              {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
                  <StandardCard className="w-full max-w-4xl max-h-[90vh] overflow-auto shadow-2xl border-0 rounded-lg">
                    <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
                      <h3 className="text-lg font-semibold text-gray-800">
                        {editInstitution ? 'Editează instituție' : 'Adaugă instituție nouă'}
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
                    <InstitutionForm 
                      institution={editInstitution} 
                      onSubmit={handleFormSubmit} 
                      buttonText={editInstitution ? 'Salvează modificările' : 'Adaugă'} 
                    />
                  </StandardCard>
                </div>
              )}

              {/* Institution Details Modal */}
              {showInstitutionModal && selectedInstitution && (
                <InstitutionDetailsPopup
                  institution={selectedInstitution}
                  onClose={() => {
                    setShowInstitutionModal(false);
                    setSelectedInstitution(null);
                  }}
                  onEdit={isAdmin ? () => {
                    setShowInstitutionModal(false);
                    handleEdit(selectedInstitution);
                  } : null}
                  onDelete={isAdmin ? () => {
                    setShowInstitutionModal(false);
                    handleDelete(selectedInstitution.id);
                  } : null}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </StandardPageLayout>
  );
};

export default InstitutionsPage;
