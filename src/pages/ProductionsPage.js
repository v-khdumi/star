import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useContentAccess } from '../hooks/useContentAccess';
import ProductionForm from '../components/productions/ProductionForm';
import ProfileModal from '../components/productions/ProfileModal';
import apiAdapter from '../services/apiAdapter';
import { 
  StandardCard, 
  StandardButton,
  StandardAlert
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const ProductionsPage = () => {
  const { user, getUserInstitution } = useAuth();
  const { canManageContent, canEditContent } = useContentAccess();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Helper function to normalize text for search (remove diacritics)
  const normalizeText = (text) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
      .replace(/ă/g, 'a')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/ș/g, 's')
      .replace(/ț/g, 't');
  };
  
  // State for productions and filters
  const [productions, setProductions] = useState([]);
  const [genres, setGenres] = useState([]);
  const [types, setTypes] = useState([]);
  const [cities, setCities] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [sort, setSort] = useState('idDesc');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'list'
  
  // Updated filters state to match search field name
  const [filters, setFilters] = useState({
    search: '',
    genre: '',
    type: '',
    city: '',
    year: '',
    institution: ''
  });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editProduction, setEditProduction] = useState(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  
  // Profile modal state
  const [selectedProduction, setSelectedProduction] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        console.log('🔍 Setting up filter options...');
        // Try to load filter options from API
        try {
          const response = await apiAdapter.getProductions({ limit: 1000 });
          if (response.success && response.data.length > 0) {
            const uniqueGenres = [...new Set(response.data.map(p => p.genre).filter(Boolean))];
            const uniqueTypes = [...new Set(response.data.map(p => p.type).filter(Boolean))];
            const uniqueCities = [...new Set(response.data.map(p => p.city).filter(Boolean))];
            const uniqueInstitutions = [...new Set(response.data.map(p => p.institution_name).filter(Boolean))];
            
            setGenres(uniqueGenres.sort());
            setTypes(uniqueTypes.sort());
            setCities(uniqueCities.sort());
            setInstitutions(uniqueInstitutions.sort());
            
            console.log('✅ Filter options set from API:', {
              genres: uniqueGenres.length,
              types: uniqueTypes.length,
              cities: uniqueCities.length,
              institutions: uniqueInstitutions.length
            });
            return;
          }
        } catch (apiError) {
          console.warn('⚠️ Could not load filter options from API:', apiError.message);
        }
        
        // Fallback filter options
        setGenres(['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet']);
        setTypes(['Spectacol teatral', 'Operă', 'Balet', 'Concert', 'Recital']);
        setCities(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
        setInstitutions(['Teatrul Național', 'Opera Națională', 'Teatrul Bulandra']);
        
        console.log('✅ Using fallback filter options');
      } catch (error) {
        console.error('❌ Error setting up filter options:', error);
      }
    };
    fetchOptions();
  }, []);
  
  // Load productions
  const loadProductions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Loading productions...', { filters, sort });
      
      // Check if user is moderator and get their institution
      const userInstitution = getUserInstitution();
      const isModerator = user && (user.role === 'moderator' || user.role === 'Moderator') && userInstitution;
      
      if (isModerator) {
        console.log('🔒 User is moderator for institution:', userInstitution);
      }
      
      const response = await apiAdapter.getProductions({
        page: currentPage,
        limit: itemsPerPage,
        sort,
        ...filters
      });
      
      if (response.success) {
        let filteredProductions = [...response.data];
        
        // Apply moderator filtering - moderators can only see their own institution's productions
        if (isModerator) {
          filteredProductions = filteredProductions.filter(production => 
            production.institution_id === userInstitution
          );
          console.log(`🔒 Moderator filtering applied: ${filteredProductions.length} productions`);
        }
        
        // Apply client-side filtering for search with diacritics
        if (filters.search && filters.search.trim()) {
          const searchTerm = normalizeText(filters.search.trim());
          filteredProductions = filteredProductions.filter(production => {
            const title = normalizeText(production.title || '');
            const description = normalizeText(production.description || '');
            return title.includes(searchTerm) || description.includes(searchTerm);
          });
        }
        
        setProductions(filteredProductions);
        setTotal(response.total || filteredProductions.length);
        console.log(`✅ Set ${filteredProductions.length} productions`);
      }
    } catch (err) {
      console.error('❌ Error loading productions:', err);
      setError('Eroare la încărcarea spectacolelor');
      setProductions([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, sort, filters, user, getUserInstitution]);
  
  // Initial load and reload when dependencies change
  useEffect(() => {
    loadProductions();
  }, [loadProductions]);
  
  // Handle filter changes
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1); // Reset to first page when filters change
  };
  
  // Handle reset filters
  const handleResetFilters = () => {
    setFilters({
      search: '',
      genre: '',
      type: '',
      city: '',
      year: '',
      institution: ''
    });
    setCurrentPage(1);
  };
  
  // Handle view production
  const handleViewProduction = (production, e) => {
    e.preventDefault();
    setSelectedProduction(production);
    setShowProfileModal(true);
  };
  
  // Handle add production
  const handleAdd = () => {
    setEditProduction(null);
    setIsFormModalOpen(true);
  };
  
  // Handle edit production
  const handleEdit = (production) => {
    setEditProduction(production);
    setIsFormModalOpen(true);
  };
  
  // Handle delete production
  const handleDelete = async (id) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sigur doriți să ștergeți acest spectacol?')) {
      return;
    }
    
    try {
      console.log('🗑️ Deleting production:', id);
      const response = await apiAdapter.deleteProduction(id);
      if (response.success) {
        setSuccess('Spectacol șters cu succes');
        setCurrentPage(1);
        loadProductions();
        
        // Clear success message after 5 seconds
        setTimeout(() => {
          setSuccess('');
        }, 5000);
      }
    } catch (err) {
      console.error('❌ Error deleting production:', err);
      setError('Eroare la ștergerea spectacolului');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError('');
      }, 3000);
    }
  };
  
  // Handle form submit
  const handleFormSubmit = async (formData) => {
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Form submitted:', formData);
      let response;
      if (editProduction) {
        response = await apiAdapter.updateProduction(editProduction.id, formData);
        setSuccess('Spectacol actualizat cu succes');
      } else {
        response = await apiAdapter.createProduction(formData);
        setSuccess('Spectacol adăugat cu succes');
      }
      
      if (response.success) {
        setIsFormModalOpen(false);
        setEditProduction(null);
        setCurrentPage(1);
        loadProductions();
        
        // Clear success message after 5 seconds
        setTimeout(() => {
          setSuccess('');
        }, 5000);
      }
    } catch (err) {
      console.error('❌ Error saving production:', err);
      setError(err.response?.data?.message || 'Eroare la salvare');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError('');
      }, 3000);
      
      throw err;
    }
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole', to: '/spectacole' }
  ];
  
  return (
    <StandardPageLayout
      className="bg-gradient-to-b from-primary-50 via-blue-50 to-white"
      title="Spectacole"
      subtitle="Explorează spectacolele din baza de date"
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      headerActions={canManageContent() ? (
        <StandardButton
          onClick={handleAdd}
          className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
        >
          <i className="fas fa-plus mr-1"></i>
          Adaugă spectacol
        </StandardButton>
      ) : null}
    >
      <div className="pb-6">
        {/* Ultra compact search bar */}
        <div className="mb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Search input - ultra compact */}
            <div className="flex-1 relative">
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Caută spectacole..."
                className="w-full py-2 pl-8 pr-8 text-sm rounded-md border border-gray-300 bg-white shadow-sm text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
              />
              <div className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                <i className="fas fa-search text-xs"></i>
              </div>
              {filters.search && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, search: '' })}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <i className="fas fa-times text-xs"></i>
                </button>
              )}
            </div>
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
                    {/* Genre Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-masks-theater mr-1 text-gray-500"></i>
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

                    {/* Type Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-theater-masks mr-1 text-gray-500"></i>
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

                    {/* City Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-map-marker-alt mr-1 text-gray-500"></i>
                        Oraș
                      </label>
                      <select
                        name="city"
                        value={filters.city}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate orașele</option>
                        {cities.map(city => (
                          <option key={city} value={city}>{city}</option>
                        ))}
                      </select>
                    </div>

                    {/* Institution Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-building mr-1 text-gray-500"></i>
                        Instituție
                      </label>
                      <select
                        name="institution"
                        value={filters.institution}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate instituțiile</option>
                        {institutions.map(institution => (
                          <option key={institution} value={institution}>{institution}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar mr-1 text-gray-500"></i>
                        An
                      </label>
                      <input
                        type="number"
                        name="year"
                        value={filters.year}
                        onChange={handleFilterChange}
                        placeholder="ex: 2023"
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

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {/* Compact Status Bar */}
              <StandardCard className="mb-4 p-4 shadow-md border border-primary-200 rounded-lg bg-white">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div className="flex items-center gap-3">
                    {/* Filter toggle button */}
                    <div className="flex border border-primary-300 rounded-md overflow-hidden">
                      <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                          showFilters
                            ? 'bg-primary-600 text-white'
                            : 'bg-white text-gray-700 hover:bg-primary-50'
                        }`}
                      >
                        <i className="fas fa-filter mr-1"></i>
                        Filtre
                      </button>
                    </div>
                    
                    {/* Results count */}
                    {total > 0 && (
                      <div className="text-sm text-gray-700 font-medium">
                        <i className="fas fa-theater-masks mr-2 text-primary-600"></i>
                        {(() => {
                          const startIndex = (currentPage - 1) * itemsPerPage + 1;
                          const endIndex = Math.min(currentPage * itemsPerPage, total);
                          return `${startIndex} - ${endIndex} din ${total.toLocaleString()}`;
                        })()}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col md:flex-row md:items-center gap-3 w-full md:w-auto">
                    {/* View Mode Toggle */}
                    <div className="flex items-center">
                      <div className="flex border border-primary-300 rounded-md overflow-hidden">
                        <button
                          onClick={() => setViewMode('cards')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            viewMode === 'cards'
                              ? 'bg-primary-600 text-white'
                              : 'bg-white text-gray-700 hover:bg-primary-50'
                          }`}
                        >
                          <i className="fas fa-th mr-1"></i>
                          Cards
                        </button>
                        <button
                          onClick={() => setViewMode('list')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            viewMode === 'list'
                              ? 'bg-primary-600 text-white'
                              : 'bg-white text-gray-700 hover:bg-primary-50'
                          }`}
                        >
                          <i className="fas fa-list mr-1"></i>
                          Listă
                        </button>
                      </div>
                    </div>

                    {/* Sorting - styled like view toggle */}
                    <div className="flex items-center">
                      <div className="flex border border-primary-300 rounded-md overflow-hidden">
                        <button
                          onClick={() => setSort('titleAsc')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            sort === 'titleAsc'
                              ? 'bg-primary-600 text-white'
                              : 'bg-white text-gray-700 hover:bg-primary-50'
                          }`}
                        >
                          <i className="fas fa-sort-alpha-down mr-1"></i>
                          A-Z
                        </button>
                        <button
                          onClick={() => setSort('titleDesc')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            sort === 'titleDesc'
                              ? 'bg-primary-600 text-white'
                              : 'bg-white text-gray-700 hover:bg-primary-50'
                          }`}
                        >
                          <i className="fas fa-sort-alpha-up mr-1"></i>
                          Z-A
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </StandardCard>

              {/* Success and error messages */}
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
                  onDismiss={() => setError('')}
                  className="mb-3"
                >
                  {error}
                </StandardAlert>
              )}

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
                  <>
                    {/* Productions Display */}
                    {viewMode === 'cards' ? (
                      <div className={`grid gap-4 p-4 ${showFilters 
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                      }`}>
                        {productions.map((production) => (
                          <StandardCard
                            key={production.id}
                            className="overflow-hidden h-full cursor-pointer"
                            hoverable
                            noPadding
                            onClick={(e) => handleViewProduction(production, e)}
                          >
                            <div className="relative h-40 bg-gradient-to-br from-gray-50 to-blue-50">
                              {production.image_url ? (
                                <img 
                                  src={production.image_url} 
                                  alt={production.title}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = '/images/production-placeholder.jpg';
                                    e.target.className = "w-full h-full object-cover opacity-50";
                                  }}
                                />
                              ) : (
                                <div className="flex justify-center items-center h-full text-gray-300">
                                  <i className="fas fa-theater-masks text-4xl"></i>
                                </div>
                              )}
                              {canEditContent() && (
                                <div className="absolute top-2 right-2 flex space-x-1">
                                  <StandardButton
                                    onClick={(e) => { e.stopPropagation(); handleEdit(production); }}
                                    variant="ghost"
                                    size="small"
                                    className="bg-white bg-opacity-90 rounded-full"
                                    icon="fas fa-edit"
                                  />
                                  <StandardButton
                                    onClick={(e) => { e.stopPropagation(); handleDelete(production.id); }}
                                    variant="ghost"
                                    size="small"
                                    className="bg-white bg-opacity-90 rounded-full hover:text-red-600"
                                    icon="fas fa-trash-alt"
                                  />
                                </div>
                              )}
                            </div>
                            <div className="p-4">
                              <h3 className="text-sm font-semibold text-gray-900 leading-tight hover:text-primary-600">
                                {production.title}
                              </h3>
                              
                              <div className="mt-2 flex flex-wrap gap-1">
                                {production.genre && (
                                  <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {production.genre}
                                  </span>
                                )}
                                {production.type && (
                                  <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {production.type}
                                  </span>
                                )}
                              </div>
                              
                              <div className="text-xs text-gray-600 mt-2 space-y-1">
                                {production.year && (
                                  <p><i className="fas fa-calendar mr-1"></i>An: {production.year}</p>
                                )}
                                {production.institution_name && (
                                  <p><i className="fas fa-building mr-1"></i>{production.institution_name}</p>
                                )}
                                {production.city && (
                                  <p><i className="fas fa-map-marker-alt mr-1"></i>{production.city}</p>
                                )}
                              </div>
                            </div>
                          </StandardCard>
                        ))}
                      </div>
                    ) : (
                      // List View
                      <div className="p-4 space-y-2">
                        {productions.map((production) => (
                          <div 
                            key={production.id} 
                            className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                            onClick={(e) => handleViewProduction(production, e)}
                          >
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h3 className="text-sm font-semibold text-gray-900 hover:text-primary-600">
                                  {production.title}
                                </h3>
                                <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-600">
                                  {production.genre && <span>Gen: {production.genre}</span>}
                                  {production.type && <span>Tip: {production.type}</span>}
                                  {production.year && <span>An: {production.year}</span>}
                                  {production.institution_name && <span>Instituție: {production.institution_name}</span>}
                                  {production.city && <span>Oraș: {production.city}</span>}
                                </div>
                              </div>
                              {canEditContent() && (
                                <div className="flex space-x-1">
                                  <StandardButton
                                    onClick={(e) => { e.stopPropagation(); handleEdit(production); }}
                                    variant="ghost"
                                    size="small"
                                    icon="fas fa-edit"
                                  />
                                  <StandardButton
                                    onClick={(e) => { e.stopPropagation(); handleDelete(production.id); }}
                                    variant="ghost"
                                    size="small"
                                    className="hover:text-red-600"
                                    icon="fas fa-trash-alt"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Pagination */}
                    {total > itemsPerPage && (
                      <div className="flex justify-center items-center mt-6 space-x-2">
                        <StandardButton
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          variant="ghost"
                          size="small"
                          className="text-primary-600 disabled:text-gray-400"
                        >
                          <i className="fas fa-chevron-left mr-1"></i>
                          Anterior
                        </StandardButton>
                        
                        <div className="flex space-x-1">
                          {(() => {
                            const totalPages = Math.ceil(total / itemsPerPage);
                            const pages = [];
                            
                            if (totalPages <= 7) {
                              for (let i = 1; i <= totalPages; i++) {
                                pages.push(i);
                              }
                            } else {
                              if (currentPage <= 4) {
                                pages.push(1, 2, 3, 4, 5, '...', totalPages);
                              } else if (currentPage >= totalPages - 3) {
                                pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
                              } else {
                                pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
                              }
                            }
                            
                            return pages.map((page, index) => (
                              page === '...' ? (
                                <span key={index} className="px-3 py-1 text-gray-500">...</span>
                              ) : (
                                <button
                                  key={page}
                                  onClick={() => setCurrentPage(page)}
                                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                                    currentPage === page
                                      ? 'bg-primary-600 text-white'
                                      : 'text-primary-600 hover:bg-primary-50'
                                  }`}
                                >
                                  {page}
                                </button>
                              )
                            ));
                          })()}
                        </div>
                        
                        <StandardButton
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(total / itemsPerPage)))}
                          disabled={currentPage === Math.ceil(total / itemsPerPage)}
                          variant="ghost"
                          size="small"
                          className="text-primary-600 disabled:text-gray-400"
                        >
                          Următor
                          <i className="fas fa-chevron-right ml-1"></i>
                        </StandardButton>
                      </div>
                    )}
                  </>
                )}
              </StandardCard>
            </div>
          </div>
        </div>
      </div>
      
      {/* Production Form Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4 overflow-auto backdrop-blur-sm">
          <StandardCard className="w-full max-w-4xl max-h-[95vh] overflow-auto shadow-2xl border-0 rounded-lg">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">
                {editProduction ? 'Editează spectacol' : 'Adaugă spectacol'}
              </h3>
              <StandardButton
                variant="ghost"
                size="small"
                onClick={() => setIsFormModalOpen(false)}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
              >
                <i className="fas fa-times"></i>
              </StandardButton>
            </div>
            <ProductionForm
              production={editProduction}
              onSubmit={handleFormSubmit}
              onCancel={() => setIsFormModalOpen(false)}
            />
          </StandardCard>
        </div>
      )}
      
      {/* Profile Modal */}
      {showProfileModal && selectedProduction && (
        <ProfileModal
          production={selectedProduction}
          open={showProfileModal}
          onClose={() => {
            setShowProfileModal(false);
            setSelectedProduction(null);
          }}
        />
      )}
    </StandardPageLayout>
  );
};

export default ProductionsPage;