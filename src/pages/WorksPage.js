import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import WorkForm from '../components/works/WorkForm';
import ProfileModal from '../components/works/ProfileModal';
import apiAdapter from '../services/apiAdapter';
import { 
  StandardCard, 
  StandardButton,
  StandardAlert
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const WorksPage = () => {
  const { user, canManageContent, canEditContent, getUserInstitution } = useAuth();
  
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
  // State for works and filters
  const [works, setWorks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [genres, setGenres] = useState([]);
  const [publicationPlaces, setPublicationPlaces] = useState([]);
  const [firstLetters, setFirstLetters] = useState([]);
  const [filters, setFilters] = useState({ 
    title: '', 
    authorId: '', 
    category: '', 
    genre: '', 
    publicationPlace: '', 
    year: '',
    firstLetter: '' 
  });
  const [sort, setSort] = useState('titleAsc');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showFilters, setShowFilters] = useState(false); // State for filter visibility on mobile
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'list'
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editWork, setEditWork] = useState(null);
    // Profile modal state
  const [selectedWork, setSelectedWork] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        console.log('🔍 Loading filter options from Directus...');
        
        // Load filter options from Directus
        const [worksData, authorsData] = await Promise.all([
          apiAdapter.getWorks({ limit: 1000 }),
          apiAdapter.getPersons({ limit: 1000 })
        ]);
        
        if (worksData && worksData.works) {
          const uniqueAuthors = [...new Set(worksData.works.map(w => ({
            id: w.author?.id,
            name: w.author?.name
          })).filter(a => a.id && a.name).map(JSON.stringify))].map(JSON.parse);
            const uniqueCategories = [...new Set(worksData.works.map(w => w.category).filter(Boolean))];
          const uniqueGenres = [...new Set(worksData.works.map(w => w.genre).filter(Boolean))];
          const uniquePublicationPlaces = [...new Set(worksData.works.map(w => w.publicationPlace).filter(Boolean))];
          const uniqueFirstLetters = [...new Set(worksData.works.map(w => w.title?.charAt(0).toUpperCase()).filter(Boolean))].sort();
          
          setAuthors(uniqueAuthors);
          setCategories(uniqueCategories.length ? uniqueCategories : ['Roman', 'Poezie', 'Teatru', 'Nuvelă', 'Eseu']);
          setGenres(uniqueGenres.length ? uniqueGenres : ['Realism', 'Modernism', 'Clasicism', 'Romantism', 'Postmodernism']);
          setPublicationPlaces(uniquePublicationPlaces.length ? uniquePublicationPlaces : ['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
          setFirstLetters(uniqueFirstLetters);        } else {
          // Fallback data
          setAuthors(authorsData?.persons || []);
          setCategories(['Roman', 'Poezie', 'Teatru', 'Nuvelă', 'Eseu']);
          setGenres(['Realism', 'Modernism', 'Clasicism', 'Romantism', 'Postmodernism']);
          setPublicationPlaces(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
          setFirstLetters(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']);
        }
        
        console.log('✅ Filter options loaded');
      } catch (error) {
        console.error('❌ Error loading filter options:', error);        // Set fallback options
        setAuthors([]);
        setCategories(['Roman', 'Poezie', 'Teatru', 'Nuvelă', 'Eseu']);
        setGenres(['Realism', 'Modernism', 'Clasicism', 'Romantism', 'Postmodernism']);
        setPublicationPlaces(['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța']);
        setFirstLetters(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']);
      }
    };
    fetchOptions();
  }, []);
  // Define fetchWorks function
  const fetchWorks = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Loading works from API...', { filters, sort });
        // Add institution filter for moderators (only if user is authenticated)
      const moderatorFilters = { ...filters };
      
      // If user is authenticated and is a moderator (not admin), filter by their institution
      if (user && user.role === 'moderator') {
        const userInstitution = getUserInstitution();
        if (userInstitution) {
          moderatorFilters.institutionId = userInstitution;
          console.log('🔒 Filtering for moderator institution:', userInstitution);
        }
      }

      // Try to load from API (Express backend)
      const apiData = await apiAdapter.getWorks({
        limit: 10000, // Load more records to show real data
        sort,
        ...moderatorFilters
      });
      
      if (apiData && apiData.success && apiData.data) {
        console.log('✅ Successfully loaded from API:', apiData.data.length, 'works');
        console.log('✅ Total count from pagination:', apiData.pagination?.total || apiData.data.length);
        
        let filteredWorks = [...apiData.data];
        
        // Apply client-side filtering if needed (for search with diacritics)
        if (filters.title && filters.title.trim()) {
          const searchTerm = normalizeText(filters.title.trim());
          filteredWorks = filteredWorks.filter(work => {
            const workTitle = normalizeText(work.title || '');
            return workTitle.includes(searchTerm);
          });
        }
        
        setWorks(filteredWorks);
        setTotal(apiData.pagination?.total || filteredWorks.length);
        console.log(`✅ Set ${filteredWorks.length} works`);
      } else {
        console.warn('⚠️ No data received from API');
        setWorks([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error fetching works:', err);
      setError('Eroare la încărcarea lucrărilor.');
      setWorks([]);
      setTotal(0);
    }
    setLoading(false);
  };

  // Fetch works when filters/sort change
  useEffect(() => {
    fetchWorks();
    // eslint-disable-next-line
  }, [filters, sort]);

  // Handlers
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1); // Reset to first page when filters change
  };
  const handleResetFilters = () => {
    setFilters({ 
      title: '', 
      authorId: '', 
      category: '', 
      genre: '', 
      publicationPlace: '', 
      year: '',
      firstLetter: '' 
    });
    setCurrentPage(1); // Reset to first page when filters are reset
  };
  
  // Admin functionality handlers
  const handleAdd = () => {
    setEditWork(null);
    setShowForm(true);
  };
  const handleEdit = (work) => {
    setEditWork(work);
    setShowForm(true);
  };  const handleViewWork = (work, e) => {
    e.preventDefault();
    setSelectedWork(work);
    setShowProfileModal(true);
  };
  const handleDelete = async (id) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sigur vrei să ștergi această lucrare?')) return;
    try {
      console.log('🗑️ Deleting work:', id);
      
      await apiAdapter.deleteWork(id);
      setSuccess('Lucrarea a fost ștearsă cu succes.');
      
      setCurrentPage(1);
      fetchWorks(); // Refresh the list
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('❌ Error deleting work:', error);
      setError(error.response?.data?.message || 'Eroare la ștergere.');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };
  const handleFormSubmit = async (data) => {
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Form submitted:', data);
      
      if (editWork) {
        // Update existing work
        await apiAdapter.updateWork(editWork.id, data);
        setSuccess('Lucrarea a fost actualizată cu succes.');
      } else {
        // Create new work
        await apiAdapter.createWork(data);
        setSuccess('Lucrarea a fost adăugată cu succes.');
      }
      
      setShowForm(false);
      setCurrentPage(1);
      fetchWorks(); // Refresh the list
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('❌ Error saving work:', error);
      setError(error.response?.data?.message || 'Eroare la salvare.');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };
  
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări', to: '/works' }
  ];

  // UI
  return (
    <StandardPageLayout 
      className="bg-gradient-to-b from-primary-50 via-blue-50 to-white"
      title="Lucrări"
      subtitle="Descoperă lucrările și textele din literatura română"
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      headerActions={canManageContent() ? (
        <div className="flex gap-2">
          <StandardButton
            variant="primary"
            onClick={handleAdd}
            icon="fas fa-plus"
            size="small"
            className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
          >
            Adaugă lucrare
          </StandardButton>
        </div>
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
                    {/* Author Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-user mr-1 text-gray-500"></i>
                        Autor
                      </label>
                      <select
                        name="authorId"
                        value={filters.authorId}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toți autorii</option>
                        {authors.map(author => (
                          <option key={author.id} value={author.id}>{author.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Category Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-tags mr-1 text-gray-500"></i>
                        Categorie
                      </label>
                      <select
                        name="category"
                        value={filters.category}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate categoriile</option>
                        {categories.map(category => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </div>

                    {/* Genre Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-bookmark mr-1 text-gray-500"></i>
                        Gen literar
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

                    {/* Publication Place Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-map-marker-alt mr-1 text-gray-500"></i>
                        Loc publicare
                      </label>
                      <select
                        name="publicationPlace"
                        value={filters.publicationPlace}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate locurile</option>
                        {publicationPlaces.map(place => (
                          <option key={place} value={place}>{place}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar mr-1 text-gray-500"></i>
                        An publicare
                      </label>
                      <input
                        type="number"
                        name="year"
                        value={filters.year}
                        onChange={handleFilterChange}
                        placeholder="ex. 1950"
                        min="1800"
                        max="2024"
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"                      />
                    </div>

                    {/* First Letter Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-font mr-1 text-gray-500"></i>
                        Prima literă
                      </label>
                      <select
                        name="firstLetter"
                        value={filters.firstLetter}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate literele</option>
                        {firstLetters.map(l => (
                          <option key={l} value={l}>{l}</option>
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
                        <i className="fas fa-book mr-2 text-primary-600"></i>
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
                  onDismiss={() => setError(null)}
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
                ) : works.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Nu există lucrări disponibile.
                  </div>
                ) : (
                  <>
                    {/* Paginated Works Display */}
                    {viewMode === 'cards' ? (
                      <div className={`grid gap-4 p-4 ${showFilters 
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                      }`}>
                        {(() => {
                          const startIndex = (currentPage - 1) * itemsPerPage;
                          const endIndex = startIndex + itemsPerPage;
                          return works.slice(startIndex, endIndex).map((work) => (
                            <StandardCard
                              key={work.id}
                              className="overflow-hidden h-full cursor-pointer"
                              hoverable
                              noPadding
                              onClick={(e) => handleViewWork(work, e)}
                            >                              <div className="relative h-40 bg-gradient-to-br from-gray-50 to-blue-50">
                                {(work.image || work.image_url) ? (
                                  <img 
                                    src={work.image || work.image_url} 
                                    alt={work.title} 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.src = '/images/work-placeholder.jpg';
                                      e.target.className = "w-full h-full object-cover opacity-50";
                                    }}
                                  />
                                ) : (
                                  <div className="flex justify-center items-center h-full text-gray-300">
                                    <i className="fas fa-book text-4xl"></i>
                                  </div>
                                )}
                                {canEditContent(work.institution_id) && (
                                  <div className="absolute top-2 right-2 flex space-x-1">
                                    <StandardButton
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEdit(work);
                                      }}
                                      variant="ghost"
                                      size="small"
                                      className="bg-white bg-opacity-90 rounded-full"
                                      icon="fas fa-edit"
                                    />
                                    <StandardButton
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(work.id);
                                      }}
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
                                  {work.title}
                                </h3>
                                
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {work.category && (
                                    <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                      {work.category}
                                    </span>
                                  )}
                                  {work.genre && (
                                    <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                      {work.genre}
                                    </span>
                                  )}
                                </div>
                                
                                <div className="text-xs text-gray-600 mt-2 space-y-1">
                                  {work.author && (
                                    <p>Autor: {work.author.name}</p>
                                  )}
                                  {work.publicationDate && (
                                    <p>Publicat: {work.publicationDate}</p>
                                  )}
                                </div>
                              </div>
                            </StandardCard>
                          ));
                        })()}
                      </div>
                    ) : (
                      <div className="p-4 space-y-2">
                        {(() => {
                          const startIndex = (currentPage - 1) * itemsPerPage;
                          const endIndex = startIndex + itemsPerPage;
                          return works.slice(startIndex, endIndex).map((work) => (
                            <div key={work.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                               onClick={(e) => handleViewWork(work, e)}>
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h3 className="text-sm font-semibold text-gray-900">
                                    {work.title}
                                  </h3>
                                  <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-600">
                                    {work.author && <span>Autor: {work.author.name}</span>}
                                    {work.category && <span>Categorie: {work.category}</span>}
                                    {work.genre && <span>Gen: {work.genre}</span>}
                                    {work.publicationDate && <span>Publicat: {work.publicationDate}</span>}
                                  </div>
                                </div>
                                {canEditContent(work.institution_id) && (
                                  <div className="flex space-x-1">
                                    <StandardButton
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEdit(work);
                                      }}
                                      variant="ghost"
                                      size="small"
                                      icon="fas fa-edit"
                                    />
                                    <StandardButton
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(work.id);
                                      }}
                                      variant="ghost"
                                      size="small"
                                      className="hover:text-red-600"
                                      icon="fas fa-trash-alt"
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          ));
                        })()}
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

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4 overflow-auto backdrop-blur-sm">
          <StandardCard className="w-full max-w-4xl max-h-screen overflow-y-auto shadow-2xl border-0 rounded-lg">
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

      {/* Work Profile Modal */}      <ProfileModal 
        work={selectedWork}
        open={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
      />
    </StandardPageLayout>
  );
};

export default WorksPage;
