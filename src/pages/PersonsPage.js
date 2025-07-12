import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import PersonForm from '../components/persons/PersonForm.new';
import ProfileModal from '../components/persons/ProfileModal';
import apiAdapter from '../services/apiAdapter';
import { 
  StandardCard, 
  StandardButton,
  StandardAlert
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const PersonsPage = () => {
  const { user, canManageContent, canEditContent, getUserInstitution } = useAuth();
    // State for persons and filters
  const [persons, setPersons] = useState([]);
  const [professions, setProfessions] = useState([]);
  const [countries, setCountries] = useState([]);
  const [firstLetters, setFirstLetters] = useState([]);
  const [filters, setFilters] = useState({ name: '', profession: '', country: '', firstLetter: '' });
  const [sort, setSort] = useState('lastNameAsc');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'list'
    // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editPerson, setEditPerson] = useState(null);
  // Profile modal state
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        console.log('🔍 Setting up filter options...');
          // Try to load filter options from Directus
        try {
          const directusData = await apiAdapter.getPersons();
          
          if (directusData && directusData.persons && directusData.persons.length > 0) {
            const uniqueProfessions = [...new Set(directusData.persons.map(p => p.profession).filter(Boolean))];
            const uniqueCountries = [...new Set(directusData.persons.map(p => p.country).filter(Boolean))];
            const uniqueFirstLetters = [...new Set(directusData.persons.map(p => p.lastName?.charAt(0).toUpperCase()).filter(Boolean))].sort();
            
            setProfessions(uniqueProfessions);
            setCountries(uniqueCountries);
            setFirstLetters(uniqueFirstLetters);
            
            console.log('✅ Filter options set from Directus:', {
              professions: uniqueProfessions.length,
              countries: uniqueCountries.length,
              firstLetters: uniqueFirstLetters.length
            });
            return;
          }
        } catch (directusError) {
          console.warn('⚠️ Could not load filter options from Directus:', directusError.message);
        }
        
        // Fallback filter options
        setProfessions(['Actor', 'Regizor', 'Compozitor', 'Libretist', 'Coregraf']);
        setCountries(['România', 'Germania', 'Franța', 'Italia', 'Austria']);
        setFirstLetters(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']);
        
        console.log('✅ Using fallback filter options');
      } catch (error) {
        console.error('❌ Error setting up filter options:', error);
      }
    };
    fetchOptions();
  }, []);  // Define fetchPersons function
  const fetchPersons = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Loading persons from Directus...', { filters, sort });
      
      // Add institution filter for moderators
      const userInstitution = getUserInstitution();
      const moderatorFilters = { ...filters };
      
      // If user is a moderator (not admin), filter by their institution
      if (user && user.role === 'moderator' && userInstitution) {
        moderatorFilters.institutionId = userInstitution;
        console.log('🔒 Filtering for moderator institution:', userInstitution);
      }      // Try to load from apiAdapter (which connects to Express backend)
      // When searching, don't paginate to search across entire database
      const searchParams = {
        sort,
        ...moderatorFilters
      };
      
      // Only add pagination when not searching by name
      if (!filters.name || !filters.name.trim()) {
        searchParams.page = currentPage;
        searchParams.limit = itemsPerPage;
      }
      
      const apiData = await apiAdapter.getPersons(searchParams);
        if (apiData && apiData.success && apiData.data) {
        console.log('✅ Successfully loaded from API:', apiData.data.length, 'persons');
        console.log('✅ Total count from pagination:', apiData.pagination?.total || apiData.data.length);
        
        let filteredPersons = [...apiData.data];
          // Apply client-side filtering if needed (for search with diacritics)
        if (filters.name && filters.name.trim()) {
          // Backend already filtered correctly, just implement pagination
          const searchTotal = filteredPersons.length;
          const startIndex = (currentPage - 1) * itemsPerPage;
          const endIndex = startIndex + itemsPerPage;
          const paginatedResults = filteredPersons.slice(startIndex, endIndex);
          
          setPersons(paginatedResults);
          setTotal(searchTotal);
          console.log(`✅ Search results: ${searchTotal} total, showing ${paginatedResults.length} on page ${currentPage}`);
        } else {
          // No search active, use server-side pagination
          setPersons(filteredPersons);
          setTotal(apiData.pagination?.total || filteredPersons.length);
          console.log(`✅ Set ${filteredPersons.length} persons from server pagination`);
        }
      } else {
        console.warn('⚠️ No data received from API');
        setPersons([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error fetching persons:', err);
      setError('Eroare la încărcarea persoanelor.');
      setPersons([]);
      setTotal(0);
    }
    setLoading(false);
  };
  // Fetch persons when filters/sort/pagination change
  useEffect(() => {
    fetchPersons();
    // eslint-disable-next-line
  }, [filters, sort, currentPage]);

  // Handlers
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1); // Reset to first page when filters change
  };
  const handleResetFilters = () => {
    setFilters({ name: '', profession: '', country: '', firstLetter: '' });
    setCurrentPage(1); // Reset to first page when filters are reset
  };

  // Admin functionality handlers
  const handleAdd = () => {
    setEditPerson(null);
    setShowForm(true);
  };
  const handleEdit = async (person) => {
    try {
      console.log('🔍 Loading complete person data for editing:', person.id);
      
      // Load complete person data from backend
      const personData = await apiAdapter.getPerson(person.id);
      
      if (personData && personData.success && personData.data) {
        console.log('✅ Complete person data loaded:', personData.data);
        setEditPerson(personData.data);
      } else {
        console.warn('⚠️ Could not load complete person data, using basic data');
        setEditPerson(person);
      }
      
      setShowForm(true);
    } catch (error) {
      console.error('❌ Error loading person data for editing:', error);
      // Fallback to basic data if API call fails
      setEditPerson(person);
      setShowForm(true);
    }
  };
  const handleDelete = async (id) => {
    if (!canManageContent()) return;
    
    if (!window.confirm('Sigur vrei să ștergi această persoană?')) return;
    try {
      console.log('🗑️ Deleting person:', id);
      
      await apiAdapter.deletePerson(id);
      setSuccess('Persoana a fost ștearsă cu succes.');
      
      setCurrentPage(1);
      fetchPersons(); // Refresh the list
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('❌ Error deleting person:', error);
      setError(error.response?.data?.message || 'Eroare la ștergere.');
      
      // Clear error message after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };
  // Helper to map form data to Directus schema
  function mapPersonFormToDirectus(data) {
    return {
      first_name: data.firstName || '',
      last_name: data.lastName || '',
      other_names: data.otherNames || '',
      qualification: data.qualification || '',
      profession: data.profession || '',
      qualifier: data.profession || '', // asigura compatibilitate cu Directus
      birth_date: data.birthDate || '',
      death_date: data.deathDate || '',
      birth_place: data.birthPlace || '',
      death_place: data.deathPlace || '',
      birth_year: data.birthYear || '',
      death_year: data.deathYear || '',
      countries_of_activity: data.countriesOfActivity || [],
      nationality: data.nationality || '',
      biography: data.biography || '',
      description: data.description || '',
      wikipedia_url: data.wikipediaUrl || '',
      imdb_url: data.imdbUrl || '',
      cinemagia_profil: data.cinemagiaProfil || '',
      image_url: data.imageUrl || '',
      awards: data.awards || '',
      education: data.education || '',
      career_highlights: data.careerHighlights || '',
      sex: data.sex || '',
      is_active: typeof data.isActive === 'boolean' ? data.isActive : true,
      image_source_type: data.imageSourceType || 'url',
      selected_gallery_image_id: data.selectedGalleryImageId || null,
      profile_image_from_gallery: data.profileImageFromGallery || null,
      variants: data.personVariants || [],
      // Adaugă și institution_id dacă există în user (pentru moderatori)
      institution_id: data.institutionId || undefined,
    };
  }  const handleFormSubmit = async (data) => {
    if (!canManageContent()) return;
    try {
      console.log('📝 Form submitted:', data);
      const mappedData = mapPersonFormToDirectus(data);
      let result;
      
      if (editPerson) {        
        // Update existing person
        result = await apiAdapter.updatePerson(editPerson.id, mappedData);
        setSuccess('Persoana a fost actualizată cu succes.');
      } else {        
        // Create new person
        result = await apiAdapter.createPerson(mappedData);
        setSuccess('Persoana a fost adăugată cu succes.');
        
        // For new persons, change sort to show newest first
        console.log('🔄 Changing sort to show newest persons first after creation');
        setSort('id_desc'); // or 'lastEditDesc' to show by last edit date
      }
      
      setShowForm(false);
      setEditPerson(null);
      setCurrentPage(1);
      fetchPersons(); // Refresh the list
      setTimeout(() => {
        setSuccess('');
      }, 5000);
      
      // Return the result so PersonForm can access the created person data
      return result;
    } catch (err) {
      console.error('Error saving person:', err);
      
      // Check if this is a duplicate detection error (HTTP 409)
      if (err.response?.status === 409) {
        // Propagate the duplicate detection error to PersonForm
        const duplicateError = new Error('Duplicate detected');
        duplicateError.status = 409;
        duplicateError.data = err.response.data;
        throw duplicateError;
      }
      
      setError(err.response?.data?.message || 'Eroare la salvare.');
      setTimeout(() => {
        setError(null);
      }, 3000);
      
      // Re-throw error for PersonForm to handle
      throw err;
    }
  };const handleViewProfile = (person, e) => {
    e.preventDefault();
    setSelectedPerson(person);
    setShowProfileModal(true);
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: '/persons' }
  ];

  return (
    <StandardPageLayout 
      className="bg-gradient-to-b from-primary-50 via-blue-50 to-white"
      title="Persoane"
      subtitle="Descoperă personalitățile din arta teatrală română"
      icon="fas fa-users"
      breadcrumbs={breadcrumbs}      headerActions={canManageContent() ? (
        <div className="flex gap-2">
          <StandardButton
            variant="primary"
            onClick={handleAdd}
            icon="fas fa-plus"
            size="small"
            className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
          >
            Adaugă persoană
          </StandardButton>
        </div>
      ) : null}
    >
      <div className="pb-6">        {/* Ultra compact search bar */}
        <div className="mb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Search input - ultra compact */}
            <div className="flex-1 relative">
              <input
                type="text"
                name="name"
                value={filters.name}
                onChange={handleFilterChange}
                placeholder="Caută persoane..."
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
                    {/* Profession Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-user-tie mr-1 text-gray-500"></i>
                        Profesie
                      </label>
                      <select
                        name="profession"
                        value={filters.profession}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate profesiile</option>
                        {professions.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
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

                    {/* Country Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-globe-europe mr-1 text-gray-500"></i>
                        Țara
                      </label>
                      <select
                        name="country"
                        value={filters.country}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate țările</option>
                        {countries.map(c => (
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
            </div>            {/* Main Content */}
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
                        <i className="fas fa-users mr-2 text-primary-600"></i>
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
                          onClick={() => setSort('lastNameAsc')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            sort === 'lastNameAsc'
                              ? 'bg-primary-600 text-white'
                              : 'bg-white text-gray-700 hover:bg-primary-50'
                          }`}
                        >
                          <i className="fas fa-sort-alpha-down mr-1"></i>
                          A-Z
                        </button>
                        <button
                          onClick={() => setSort('lastNameDesc')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            sort === 'lastNameDesc'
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
                ) : persons.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Nu există persoane disponibile.
                  </div>
                ) : (
                  <>                    {/* Paginated Persons Display */}
                    {viewMode === 'cards' ? (
                      <div className={`grid gap-4 p-4 ${showFilters 
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                      }`}>
                        {persons.map(person => (
                          <StandardCard
                            key={person.id}
                            className="overflow-hidden h-full cursor-pointer"
                            hoverable
                            noPadding
                            onClick={(e) => handleViewProfile(person, e)}
                          >                            <div className="relative h-40 bg-gradient-to-br from-gray-50 to-blue-50">                              {(person.image || person.image_url) ? (
                                <img 
                                  src={person.image || person.image_url} 
                                  alt={`${person.first_name || person.firstName} ${person.last_name || person.lastName}`} 
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = '/images/person-placeholder.jpg';
                                    e.target.className = "w-full h-full object-cover opacity-50";
                                  }}
                                />
                              ) : (
                                <div className="flex justify-center items-center h-full text-gray-300">
                                  <i className="fas fa-user text-4xl"></i>
                                </div>                              )}
                              {canEditContent(person.institution_id) && (
                                <div className="absolute top-2 right-2 flex space-x-1">
                                  <StandardButton
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEdit(person);
                                    }}
                                    variant="ghost"
                                    size="small"
                                    className="bg-white bg-opacity-90 rounded-full"
                                    icon="fas fa-edit"
                                  />
                                  <StandardButton
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDelete(person.id);
                                    }}
                                    variant="ghost"
                                    size="small"
                                    className="bg-white bg-opacity-90 rounded-full hover:text-red-600"
                                    icon="fas fa-trash-alt"
                                  />
                                </div>
                              )}
                            </div>
                            <div className="p-4">                              <h3 className="text-sm font-semibold text-gray-900 leading-tight">
                                {person.first_name || person.firstName} {person.last_name || person.lastName}
                              </h3>
                              
                              <div className="mt-2 flex flex-wrap gap-1">
                                {person.profession && (
                                  <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {person.profession}
                                  </span>
                                )}
                                {person.country && (
                                  <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                                    {person.country}
                                  </span>
                                )}
                              </div>
                              
                              <div className="text-xs text-gray-600 mt-2 space-y-1">
                                {person.dates && (
                                  <p>Perioada: {person.dates}</p>
                                )}
                                {person.birthPlace && (
                                  <p>Loc naștere: {person.birthPlace}</p>
                                )}
                              </div>
                            </div>
                          </StandardCard>
                        ))}
                      </div>                    ) : (
                      <div className="p-4 space-y-2">
                        {persons.map(person => (
                          <div key={person.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                               onClick={(e) => handleViewProfile(person, e)}>
                            <div className="flex justify-between items-start">
                              <div className="flex-1">                                <h3 className="text-sm font-semibold text-gray-900">
                                  {person.first_name || person.firstName} {person.last_name || person.lastName}
                                </h3>
                                <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-600">
                                  {person.profession && <span>Profesie: {person.profession}</span>}
                                  {person.country && <span>Țara: {person.country}</span>}
                                  {person.dates && <span>Perioada: {person.dates}</span>}
                                  {person.birthPlace && <span>Loc naștere: {person.birthPlace}</span>}
                                </div>                              </div>
                              {canEditContent(person.institution_id) && (
                                <div className="flex space-x-1">
                                  <StandardButton
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEdit(person);
                                    }}
                                    variant="ghost"
                                    size="small"
                                    icon="fas fa-edit"
                                  />
                                  <StandardButton
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDelete(person.id);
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

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4 overflow-auto backdrop-blur-sm">
          <StandardCard className="w-full max-w-4xl max-h-screen overflow-y-auto shadow-2xl border-0 rounded-lg">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">
                {editPerson ? 'Editează persoana' : 'Adaugă persoană nouă'}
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
            <PersonForm 
              person={editPerson} 
              onSubmit={handleFormSubmit} 
              buttonText={editPerson ? 'Salvează modificările' : 'Adaugă'} 
            />
          </StandardCard>
        </div>
      )}

      {/* Profile Modal */}
      <ProfileModal 
        person={selectedPerson} 
        open={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
      />
    </StandardPageLayout>
  );
};

export default PersonsPage;