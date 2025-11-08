import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useDesignSettings } from '../hooks/useDesignSettings';
import PersonForm from '../components/persons/PersonForm';
import ProfileModal from '../components/persons/ProfileModal';
import apiAdapter from '../services/apiAdapter';
import apiClient from '../services/apiClient';
// import { useContentApproval } from '../services/contentApprovalService';
import externalImageService from '../services/externalImageService';
import { 
  StandardCard, 
  StandardButton,
  StandardAlert
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

// Helper function to normalize text for search (removes diacritics)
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

const PersonsPage = () => {
  console.log('🔍 PersonsPage component is rendering...');    const navigate = useNavigate();
  const { user, canManageContent, canEditContent } = useAuth();
  const { useSeparatePages } = useDesignSettings();
  // const { handleFormSubmission } = useContentApproval();
  
  console.log('🔧 PersonsPage: useSeparatePages value:', useSeparatePages);
    // State for persons and filters
  const [persons, setPersons] = useState([]);
  const [filters, setFilters] = useState({ name: '', profession: '', century: '' });
  const [sort, setSort] = useState('nameAsc');
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const itemsPerPage = 12;
  
  // Form modal states
  const [showForm, setShowForm] = useState(false);
  const [editPerson, setEditPerson] = useState(null);
  // Profile modal states
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);  // Missing state variables for filters
  const [professions, setProfessions] = useState([]);
  const [centuries] = useState(['Sec. XVIII', 'Sec. XIX', 'Sec. XX', 'Sec. XXI']);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        console.log('🔍 STARTING: Setting up person filter options...');
        
        // Use the new dedicated filter options endpoint
        console.log('🔍 CALLING: apiAdapter.getPersonFilterOptions()...');
        const filterOptionsResponse = await apiAdapter.getPersonFilterOptions();
        console.log('🔍 RESPONSE: Filter options response received:', filterOptionsResponse);
          if (filterOptionsResponse.success && filterOptionsResponse.data) {
          const { professions } = filterOptionsResponse.data;
          
          console.log('🔍 RAW DATA: Raw filter response data:', filterOptionsResponse.data);
          console.log('🔍 PROFESSIONS: Professions received:', professions);
          
          console.log('🔍 SETTING STATE: Setting professions to:', professions || []);
          setProfessions(professions || []);
          
          console.log('✅ SUCCESS: Person filter options loaded from dedicated endpoint:', {
            professions: professions?.length || 0
          });
        } else {
          console.warn('❌ Filter options response failed, trying direct backend calls:', filterOptionsResponse);
          
          // Try direct backend calls to get data from database
          try {
            console.log('🔄 Attempting direct backend calls for professions and countries...');
              // Try to get professions directly from backend
            const professionsResponse = await apiAdapter.getProfessions();
            let professionsFromDB = [];
            if (professionsResponse && professionsResponse.success && professionsResponse.data) {
              professionsFromDB = professionsResponse.data;
              console.log('✅ Got professions from direct backend call:', professionsFromDB.length);
            }
            
            // Set the data from database or empty arrays if failed
            setProfessions(professionsFromDB.length > 0 ? professionsFromDB : []);
            
            console.log('✅ Set filter options from direct database calls:', {
              professions: professionsFromDB.length
            });
            
          } catch (directCallError) {
            console.error('❌ Direct backend calls also failed:', directCallError);
            
            // Only use empty arrays as final fallback - no static data
            setProfessions([]);
            
            console.log('⚠️ Using empty arrays - database connection may be down');
          }
        }
      } catch (error) {
        console.error('❌ Error loading person filter options:', error);
          // Fallback options - expanded list
        const fallbackProfessions = [
          'Actor', 'Actriță', 'Regizor', 'Regizor asistent', 'Dramaturg', 'Scenograf', 'Coregraf', 'Compozitor', 
          'Director artistic', 'Director executiv', 'Critic teatral', 'Profesor', 'Traducător', 'Producător', 
          'Scenograf lumini', 'Scenograf sunet', 'Costume designer', 'Machiaj artist', 'Choreograf', 'Libretist',
          'Director tehnic', 'Manager teatru', 'Asistent regizor', 'Repetitor', 'Consultant artistic', 'Curator'
        ];
        
        setProfessions(fallbackProfessions);
      }};
    fetchOptions();
  }, []);  // Define fetchPersons function
  const fetchPersons = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Loading persons from API...', { filters, sort });
      console.log('🔍 SORT VALUE DEBUG:', { sort, currentSort: sort, sortType: typeof sort });
        // Add institution filter for editors
      const userInstitution = user?.institution_id;
      const editorFilters = { ...filters };
      
      // If user is a editor (not admin), filter by their institution
      if (user && user.role === 'editor' && userInstitution) {
        editorFilters.institutionId = userInstitution;
        console.log('🔒 Filtering for editor institution:', userInstitution);
      }
      
      // Prepare API parameters - no server-side pagination, get all data
      const searchParams = {
        page: currentPage,
        limit: itemsPerPage,
        sort,
        ...editorFilters
      };      console.log('📡 API call parameters:', searchParams);
        // 🚀 OPTIMIZED: When hasImages filter is active, fetch ALL persons
      if (filters.hasImages) {
        searchParams.limit = 40000; // Fetch all persons (database has 36,732)
        searchParams.page = 1; // Always get from first page
        delete searchParams.hasImages; // Remove from API params, we'll filter client-side
        console.log('🖼️ hasImages active: Fetching all persons for client-side filtering');
      }
      
      const apiData = await apiAdapter.getPersons(searchParams);
        if (apiData && apiData.success && apiData.data) {
        let filteredPersons = [...apiData.data];
        
        console.log(`📊 Received ${filteredPersons.length} persons from API`);
        
        // Debug: Log first 3 persons image data
        if (filteredPersons.length > 0) {
          console.log('🖼️ PERSONS LIST - First 3 persons image data:');
          filteredPersons.slice(0, 3).forEach((person, index) => {
            console.log(`  ${index + 1}. Person ${person.id} (${person.first_name} ${person.last_name}):`, {
              image: person.image,
              image_url: person.image_url,
              gallery: person.gallery,
              finalImageUrl: person.image || person.image_url || (person.gallery && person.gallery.length > 0 && person.gallery[0]?.url) || 'fallback'
            });
          });
        }
        
        // Apply client-side filtering for search with diacritics
        if (filters.name && filters.name.trim()) {
          const searchTerm = normalizeText(filters.name.trim());
          console.log('🔍 Applying client-side search filter:', searchTerm);
          
          filteredPersons = filteredPersons.filter(person => {
            const fullName = normalizeText(`${person.first_name || ''} ${person.last_name || ''}`.trim());
            const firstName = normalizeText(person.first_name || '');
            const lastName = normalizeText(person.last_name || '');
            return fullName.includes(searchTerm) || firstName.includes(searchTerm) || lastName.includes(searchTerm);
          });
          console.log(`🔍 After name filtering: ${filteredPersons.length} persons`);
        }        // Apply additional client-side filters
        if (filters.profession && filters.profession.trim()) {
          filteredPersons = filteredPersons.filter(person => 
            (person.profession || person.primary_profession || '')?.toLowerCase().includes(filters.profession.toLowerCase())
          );
          console.log(`👥 After profession filtering: ${filteredPersons.length} persons`);
        }

        if (filters.century && filters.century.trim()) {
          // Extract century number from filter (e.g., "Sec. XIX" -> 19)
          const centuryMatch = filters.century.match(/(\d+)/);
          if (centuryMatch) {
            const selectedCentury = parseInt(centuryMatch[1]);
            
            filteredPersons = filteredPersons.filter(person => {
              // Try to extract year from dates, birth_year, or birth_date
              const dates = person.dates || '';
              const birthYear = person.birth_year || person.birth_date;
              
              // Extract first year from dates string (e.g., "1850-1920" -> 1850)
              const yearMatch = dates.match(/(\d{4})/);
              const year = yearMatch ? parseInt(yearMatch[1]) : 
                          (birthYear ? parseInt(String(birthYear).match(/(\d{4})/)?.[1] || 0) : 0);
              
              if (year > 0) {
                const personCentury = Math.ceil(year / 100);
                return personCentury === selectedCentury;
              }
              return false;
            });
            
            console.log(`📅 After century filtering (${filters.century}): ${filteredPersons.length} persons`);
          }        }
        
        // ✅ FIX: Backend already paginated! Don't paginate again!
        // Backend returns ONLY the items for current page, so use them directly
        const paginatedPersons = filteredPersons; // Already contains ONLY current page items
        setPersons(paginatedPersons);
        setTotal(apiData.pagination?.total || apiData.total || filteredPersons.length);
        
        console.log(`✅ Setting ${paginatedPersons.length} persons for page ${currentPage}`);
        
        // Background image loading
        const batchSize = 5;
        for (let i = 0; i < paginatedPersons.length; i += batchSize) {
          const batch = paginatedPersons.slice(i, i + batchSize);
          await Promise.all(
            batch.map(async (person) => {
              try {
                const res = await apiClient.get(`/images/gallery/person/${person.id}`);
                if (res.data.success && res.data.images?.length > 0) {
                  setPersons(prev => {
                    const updated = [...prev];
                    const idx = updated.findIndex(p => p.id === person.id);
                    if (idx !== -1) {
                      updated[idx] = {
                        ...updated[idx],
                        image: res.data.images[0].url,
                        image_url: res.data.images[0].url,
                        gallery: res.data.images
                      };
                    }
                    return updated;
                  });
                }
              } catch {
                // Silently ignore
              }
            })
          );
        }
      } else {
        console.error('❌ API response not successful:', apiData);
        setPersons([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error loading persons:', err);
      setError(err.message || 'Eroare la încărcarea persoanelor');      setPersons([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, sort, filters, user]);

  // Initial load and reload when dependencies change
  useEffect(() => {
    fetchPersons();  }, [fetchPersons]);

  // Handlers
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1);
  };  const handleResetFilters = () => {
    setFilters({ name: '', profession: '', century: '' });
    setCurrentPage(1);
  };

  // Admin functionality handlers
  const handleAdd = () => {
    console.log('🔧 PersonsPage handleAdd - useSeparatePages:', useSeparatePages);
    
    if (useSeparatePages) {
      console.log('✅ PersonsPage - Navigating to separate page');
      navigate('/persoane/nou');
      return;
    }
    
    console.log('📱 PersonsPage - Showing modal form');
    setEditPerson(null);
    setShowForm(true);
  };

  const handleEdit = async (person) => {
    console.log('🔍 handleEdit called - navigating to inline edit page for person:', person.id);
    // Navigate to inline edit page instead of showing modal
    navigate(`/persoane/${person.id}/edit`);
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
      variants: data.personVariants || [],      // Adaugă și institution_id dacă există în user (pentru editori)
      institution_id: data.institutionId || undefined,
    };
  }

  const handleFormSubmit = async (data) => {
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Form submitted:', data);
      const mappedData = mapPersonFormToDirectus(data);
      
      if (editPerson) {        
        // Update existing person - direct API call
        console.log('🔄 Updating person:', editPerson.id, mappedData);
        await apiAdapter.updatePerson(editPerson.id, mappedData);
        setSuccess('Persoana a fost actualizată cu succes.');
      } else {        
        // Create new person - direct API call
        console.log('➕ Creating new person:', mappedData);
        await apiAdapter.createPerson(mappedData);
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
      
      setError(err.response?.data?.message || err.error || 'Eroare la salvare.');
      setTimeout(() => {
        setError(null);
      }, 3000);      // Re-throw error for PersonForm to handle
      throw err;
    }
  };

  const handleViewPerson = (person, e) => {
    e.preventDefault();
    
    console.log('👤 [PersonsPage] handleViewPerson called for:', person.id);
    console.log('🔧 [PersonsPage] useSeparatePages value:', useSeparatePages);
    
    if (useSeparatePages) {
      console.log('✅ [PersonsPage] Navigating to detail page...');
      navigate(`/persoane/${person.id}`);
      return;
    }
    
    // Show modal if separate pages are disabled
    console.log('📱 [PersonsPage] Showing modal...');
    setSelectedPerson(person);
    setShowProfileModal(true);
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: '/persoane' }
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-gradient-to-b from-primary-50 via-sky-50 to-white"
      title="Persoane"
      icon="fas fa-users"
      breadcrumbs={breadcrumbs}
    >
      {/* Centered Add Button */}
      {canManageContent() && (
        <div className="flex justify-center mb-6">
          <StandardButton
            variant="primary"
            onClick={handleAdd}
            icon="fas fa-plus"
            size="lg"
            className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-6 rounded-md text-base"
          >
            Adaugă persoană
          </StandardButton>
        </div>
      )}      <div className="pb-6">
        {/* Subtitle above search bar */}
        <div className="mb-3 text-center">
          <p className="text-sm text-gray-600">Descoperă personalitățile din arta teatrală română</p>
        </div>        {/* Compact search bar */}
        <div className="mb-1 px-4 xl:px-12 2xl:px-16">
          <StandardCard className="shadow-sm border border-gray-200 rounded-lg bg-white" noPadding>
            <div className="p-2">
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  value={filters.name}
                  onChange={handleFilterChange}
                  placeholder="Caută persoane..."
                  className="w-full h-[32px] px-8 text-sm leading-5 rounded-md border border-gray-300 bg-white shadow-sm text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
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
          </StandardCard>
        </div>{/* Content wrapper with better centering and responsive max-width */}
        <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16">
          <div className="flex flex-col lg:flex-row gap-6">            {/* Better positioned Filters Sidebar - reduced width */}
            <div className={`${!showFilters && 'hidden'} transition-all duration-300 lg:w-64 flex-shrink-0`}>              <div className="sticky top-4">                <StandardCard className="shadow-sm border border-gray-200 rounded-lg bg-white overflow-hidden">
                  <div className="-mx-4 -mt-4 px-4 py-3 mb-4 rounded-t-lg bg-gray-50 border-b border-gray-200">
                    <h3 className="text-base font-semibold text-gray-700 flex items-start gap-2">
                      <i className="fas fa-sliders-h text-gray-500 text-sm"></i>
                      <span>Filtre avansate</span>
                    </h3>
                  </div>
                    {/* Manual compact filters implementation */}
                  <div className="space-y-3">                    {/* Profession Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-user-tie mr-1 text-gray-500"></i>
                        Profesie
                      </label>
                      <select
                        name="profession"
                        value={filters.profession}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white shadow-sm focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate profesiile</option>                      {professions.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}                      </select>
                    </div>

                    {/* Century Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <i className="fas fa-calendar-alt mr-1 text-gray-500"></i>
                        Secol de activitate
                      </label>
                      <select
                        name="century"
                        value={filters.century}
                        onChange={handleFilterChange}
                        className="w-full text-sm border border-gray-300 rounded-md px-2 py-2 bg-white shadow-sm focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="">Toate secolele</option>
                        {centuries.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    {/* Reset Button */}
                    <button
                      onClick={handleResetFilters}
                      className="w-full text-white font-medium mt-4 py-2 rounded-md transition-colors duration-300 text-sm hover:opacity-90"
                      style={{ background: 'rgb(44, 82, 130)' }}
                    >
                      <i className="fas fa-eraser mr-1"></i>
                      Resetează filtrele
                    </button>
                  </div>
                </StandardCard>
              </div>
            </div>            {/* Main Content */}
            <div className="flex-1 min-w-0">              {/* Compact Status Bar */}
              <StandardCard className="mb-3 shadow-sm border border-gray-200 rounded-lg bg-white">
                <div className="p-2 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">                  <div className="flex items-center gap-3">
                    {/* Filter toggle button */}
                    <div className="flex border border-gray-300 rounded-md overflow-hidden shadow-sm">                      <StandardButton
                        onClick={() => setShowFilters(!showFilters)}
                        size="sm"
                        variant={showFilters ? 'primary' : 'secondary'}
                        className="rounded-none border-0 font-semibold"
                      >
                        <i className="fas fa-filter mr-1"></i>
                        Filtre
                      </StandardButton>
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
                    <div className="flex flex-row items-center gap-3 w-full md:w-auto flex-wrap">                    {/* View Mode Toggle */}
                    <div className="flex items-center">
                      <div className="flex border border-gray-300 rounded-md overflow-hidden shadow-sm"><StandardButton
                          onClick={() => setViewMode('cards')}
                          size="sm"
                          variant={viewMode === 'cards' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-th mr-1"></i>
                          Cards
                        </StandardButton>
                        <StandardButton
                          onClick={() => setViewMode('list')}
                          size="sm"
                          variant={viewMode === 'list' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-list mr-1"></i>
                          Listă
                        </StandardButton>
                      </div>
                    </div>                    {/* Sorting - styled like view toggle with Recently added option */}
                    <div className="flex items-center">
                      <div className="flex border border-gray-300 rounded-md overflow-hidden shadow-sm"><StandardButton
                          onClick={() => setSort('nameAsc')}
                          size="sm"
                          variant={sort === 'nameAsc' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-sort-alpha-down mr-1"></i>
                          A-Z
                        </StandardButton>
                        <StandardButton
                          onClick={() => setSort('nameDesc')}
                          size="sm"
                          variant={sort === 'nameDesc' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-sort-alpha-up mr-1"></i>
                          Z-A
                        </StandardButton>
                        <StandardButton
                          onClick={() => setSort('recentlyAdded')}
                          size="sm"
                          variant={sort === 'recentlyAdded' ? 'primary' : 'secondary'}
                          className="rounded-none border-0"
                        >
                          <i className="fas fa-clock mr-1"></i>
                          Recent
                        </StandardButton>
                      </div>
                    </div>
                  </div>
                </div>
              </StandardCard>

              {/* Success and error messages */}              {success && (
                <StandardAlert 
                  type="success" 
                  dismissible 
                  onDismiss={() => setSuccess('')}
                  className="mb-3"
                >
                  {success}
                </StandardAlert>
              )}
              {error && (
                <StandardAlert 
                  type="error" 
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
                ) : persons.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Nu există persoane disponibile.
                  </div>
                ) : (
                  <>                    {/* Paginated Persons Display */}                    {viewMode === 'cards' ? (                      <div className={`grid gap-3 sm:gap-4 md:gap-6 p-3 sm:p-4 ${showFilters 
                        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      }`}>
                        {persons.map(person => (
                          <StandardCard
                            key={person.id}
                            className="overflow-hidden h-full cursor-pointer"
                            hoverable                            noPadding
                            onClick={(e) => handleViewPerson(person, e)}
                          >                            <div className="relative h-16 sm:h-20 bg-gradient-to-br from-gray-50 to-sky-50">
                              {(() => {
                                const imageUrl = person.image 
                                  || person.image_url 
                                  || (person.gallery && person.gallery.length > 0 && person.gallery[0]?.url);
                                
                                return imageUrl ? (
                                  <img
                                    src={imageUrl}
                                    alt={`${person.first_name || person.firstName} ${person.last_name || person.lastName}`}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      console.error('🖼️ Card image load error for person:', person.id, imageUrl);
                                      e.target.src = externalImageService.getFallbackImage('person');
                                    }}
                                  />
                                ) : (
                                  <div className="flex justify-center items-center h-full text-gray-300">
                                    <i className="fas fa-user text-4xl"></i>
                                  </div>
                                );
                              })()}
                              {canEditContent(person.institution_id) && (
                                <div className="absolute top-2 right-2 flex space-x-1">                                  <StandardButton
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEdit(person);
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="bg-white bg-opacity-90 rounded-full min-h-[32px] min-w-[32px] flex items-center justify-center p-1"
                                    icon="fas fa-edit"
                                  >
                                    Editează
                                  </StandardButton>
                                  <StandardButton
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDelete(person.id);
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="bg-white bg-opacity-90 rounded-full hover:text-red-600 min-h-[32px] min-w-[32px] flex items-center justify-center p-1"
                                    icon="fas fa-trash-alt"
                                  >
                                    Șterge
                                  </StandardButton>
                                </div>
                              )}
                            </div>                            <div className="p-2">
                              <h3 className="text-sm font-semibold text-gray-900 leading-tight line-clamp-2">
                                {person.first_name || person.firstName} {person.last_name || person.lastName}
                              </h3>
                              
                              <div className="mt-1 flex flex-wrap gap-1">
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
                              
                              <div className="text-xs text-gray-600 mt-1 space-y-0.5">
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
                      </div>                    ) : (                      <div className="p-2 sm:p-3 space-y-1">
                        {persons.map(person => {
                          // Debug: Log image data for EVERY person in list view
                          const imageUrl = person.image 
                            || person.image_url 
                            || (person.gallery && person.gallery.length > 0 && person.gallery[0]?.url);
                          
                          if (person.id === persons[0]?.id) {
                            console.log('🖼️ LIST VIEW - First person render details:', {
                              id: person.id,
                              name: `${person.first_name} ${person.last_name}`,
                              image: person.image,
                              image_url: person.image_url,
                              gallery: person.gallery,
                              calculatedImageUrl: imageUrl,
                              willUseFallback: !imageUrl,
                              fallbackUrl: externalImageService.getFallbackImage('person')
                            });
                          }
                            return (
                            <div key={person.id} className="border border-gray-300 rounded-lg p-2 sm:p-3 hover:bg-gray-50 hover:border-primary-400 transition-all cursor-pointer max-w-full overflow-hidden shadow-sm"
                                 onClick={(e) => handleViewPerson(person, e)}>
                              <div className="flex items-start justify-between gap-3">                                <div className="flex items-start gap-3 flex-1 min-w-0">
                                  {/* Image/Logo - More compact sizing */}                                  <div className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 rounded-md overflow-hidden bg-gray-100">
                                    {(() => {
                                      const imageUrl = person.image 
                                        || person.image_url 
                                        || (person.gallery && person.gallery.length > 0 && person.gallery[0]?.url);
                                      
                                      return imageUrl ? (
                                        <img
                                          src={imageUrl}
                                          alt={`${person.first_name || person.firstName} ${person.last_name || person.lastName}`}
                                          className="w-full h-full object-cover"
                                          onError={(e) => {
                                            console.error('🖼️ Image load error for person:', person.id, imageUrl);
                                            e.target.src = externalImageService.getFallbackImage('person');
                                          }}
                                          onLoad={() => {
                                            if (person.id === persons[0]?.id) {
                                              console.log('✅ Image loaded successfully for person:', person.id, imageUrl);
                                            }
                                          }}
                                        />
                                      ) : (
                                        <div className="flex justify-center items-center h-full text-gray-300">
                                          <i className="fas fa-user text-4xl"></i>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                  
                                  {/* Content - More compact text and spacing */}
                                  <div className="flex-1 min-w-0 space-y-0.5">
                                    <h3 className="text-sm font-semibold text-gray-900 truncate">
                                      {person.first_name || person.firstName} {person.last_name || person.lastName}
                                    </h3>
                                    <div className="space-y-0.5">
                                      {person.profession && (
                                        <p className="text-xs text-gray-600 truncate">
                                          <span className="font-medium">Profesie:</span> {person.profession}
                                        </p>
                                      )}                                      {person.country && (
                                        <p className="text-xs text-gray-600 truncate">
                                          <span className="font-medium">Țara:</span> {person.country}
                                        </p>
                                      )}
                                      {person.dates && (
                                        <p className="text-xs text-gray-600 truncate">
                                          <span className="font-medium">Perioada:</span> {person.dates}
                                        </p>
                                      )}
                                      {person.birthPlace && (
                                        <p className="text-xs text-gray-600 truncate">
                                          <span className="font-medium">Loc naștere:</span> {person.birthPlace}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Action Buttons - Compact vertical stack for mobile */}
                                {canEditContent(person.institution_id) && (
                                  <div className="flex flex-col gap-1 flex-shrink-0">                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEdit(person);
                                      }}
                                      className="text-gray-400 hover:text-blue-600 transition-colors px-2 py-1 flex items-center justify-start rounded text-xs whitespace-nowrap"
                                      title="Editează"
                                    >
                                      <i className="fas fa-edit text-xs mr-1"></i>
                                      Editează
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(person.id);
                                      }}
                                      className="text-gray-400 hover:text-red-600 transition-colors px-2 py-1 flex items-center justify-start rounded text-xs whitespace-nowrap"
                                      title="Șterge"
                                    >
                                      <i className="fas fa-trash-alt text-xs mr-1"></i>
                                      Șterge
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Pagination */}
                    {total > itemsPerPage && (
                      <div className="flex justify-center items-center mt-6 space-x-2">
                        <StandardButton
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          variant="ghost"
                          size="sm"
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
                                <span key={`ellipsis-${index}`} className="px-3 py-1 text-gray-500">...</span>
                              ) : (
                                <button
                                  key={`page-${index}-${page}`}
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
                          size="sm"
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
          </div>        </div>      </div>
      
      {/* 80% Width Form Modal to match admin layout */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Header similar to AdminLayout */}
              <div className="bg-white border-b border-gray-200 px-4 lg:px-6 xl:px-8 py-4 rounded-t-lg flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                      {editPerson ? 'Editează persoana' : 'Adaugă persoană nouă'}
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      {editPerson ? 'Modifică informațiile despre persoană' : 'Completează formularul pentru a adăuga o persoană nouă'}
                    </p>
                  </div>
                  <StandardButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowForm(false)}
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
                    aria-label="Închide formularul"
                  >
                    <i className="fas fa-times" aria-hidden="true"></i>
                    <span className="sr-only">Închide</span>
                  </StandardButton>
                </div>
              </div>
                {/* Content area */}
              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
                <PersonForm
                  person={editPerson}
                  editMode={!!editPerson}
                  onSubmit={handleFormSubmit}
                  onCancel={() => setShowForm(false)}
                  buttonText={editPerson ? 'Salvează modificările' : 'Adaugă'} 
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {showProfileModal && selectedPerson && (
        <ProfileModal
          person={selectedPerson}
          open={showProfileModal}
          onClose={() => {
            setShowProfileModal(false);
            setSelectedPerson(null);
          }}
        />
      )}
    </StandardPageLayout>
  );
};

export default PersonsPage;