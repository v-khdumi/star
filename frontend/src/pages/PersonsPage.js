import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import PersonForm from '../components/persons/PersonForm.new';
import ProfileModal from '../components/persons/ProfileModal';
import { 
  StandardCard, 
  StandardPagination, 
  StandardButton, 
  StandardAlert 
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const PAGE_SIZE = 10;

const PersonsPage = () => {
  const { user } = useAuth();
  const isAdmin = user && (user.role === 'admin' || user.role === 'moderator');
  
  // State
  const [persons, setPersons] = useState([]);
  const [professions, setProfessions] = useState([]);
  const [countries, setCountries] = useState([]);
  const [firstLetters, setFirstLetters] = useState([]);
  const [filters, setFilters] = useState({ name: '', profession: '', country: '', firstLetter: '' });
  const [sort, setSort] = useState('lastNameAsc');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');  
  const [showFilters, setShowFilters] = useState(false);
  
  // Admin functionality states
  const [showForm, setShowForm] = useState(false);
  const [editPerson, setEditPerson] = useState(null);
  
  // Profile modal state
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  // Fetch persons function
  const fetchPersons = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.name ? { name: filters.name } : {}),
        ...(filters.profession ? { profession: filters.profession } : {}),
        ...(filters.country ? { country: filters.country } : {}),
        ...(filters.firstLetter ? { firstLetter: filters.firstLetter } : {}),
        sort,
      };
      
      console.log('Fetching persons with params:', params);
      const res = await apiClient.get('/api/persons', { params });
      console.log('API Response:', res.data);
      
      const personsData = res.data.persons || res.data.data || res.data || [];
      const paginationData = res.data.pagination || {};
      
      setPersons(personsData);
      setTotal(paginationData.total || personsData.length || 0);
      setPages(paginationData.pages || Math.ceil((paginationData.total || personsData.length) / PAGE_SIZE) || 1);
    } catch (err) {
      console.error('Error fetching persons:', err);
      setError(err.response?.data?.message || 'Eroare la încărcarea persoanelor. Vă rugăm încercați din nou.');
    }
    setLoading(false);
  };
    // Fetch filter options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [profRes, countryRes, letterRes] = await Promise.all([
          apiClient.get('/api/persons/professions').catch(() => ({ data: [] })),
          apiClient.get('/api/persons/countries').catch(() => ({ data: [] })),
          apiClient.get('/api/persons/first-letters').catch(() => ({ data: [] })),
        ]);
        
        const professionsData = profRes.data || [];
        const countriesData = countryRes.data || [];
        const lettersData = letterRes.data || [];
        
        console.log('Filter options loaded:', { professionsData, countriesData, lettersData });
        
        setProfessions(Array.isArray(professionsData) ? professionsData : []);
        setCountries(Array.isArray(countriesData) ? countriesData : []);
        setFirstLetters(Array.isArray(lettersData) ? lettersData : []);
      } catch (err) {
        console.warn('Error loading filter options:', err);
        // Set empty arrays as fallback
        setProfessions([]);
        setCountries([]);
        setFirstLetters([]);      }
    };
    fetchOptions();
  }, []);

  // Fetch persons
  useEffect(() => {
    fetchPersons();
    // eslint-disable-next-line
  }, [filters, page, sort]);

  // Admin functionality handlers
  const handleAdd = () => {
    setEditPerson(null);
    setShowForm(true);
  };

  const handleEdit = (person) => {
    setEditPerson(person);
    setShowForm(true);
  };
  
  const handleDelete = async (id) => {
    if (!isAdmin) return;
    
    if (!window.confirm('Sigur vrei să ștergi această persoană?')) return;
    try {
      await apiClient.delete(`/api/persons/${id}`);
      setSuccess('Persoana a fost ștearsă cu succes.');
      fetchPersons();
      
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
        firstName: data.firstName,
        lastName: data.lastName,
        qualification: data.qualification || null,
        description: data.biography || null,
        otherNames: data.otherNames || null,
        countriesOfActivity: Array.isArray(data.countriesOfActivity) ? data.countriesOfActivity : [],
        countries: Array.isArray(data.countriesOfActivity) ? data.countriesOfActivity : [],
        birth_year: data.birthDate ? new Date(data.birthDate).getFullYear() : null,
        birth_place: data.birthPlace || null,
        death_year: data.deathDate ? new Date(data.deathDate).getFullYear() : null,
        death_place: data.deathPlace || null,
        birth: {
          year: data.birthDate ? new Date(data.birthDate).getFullYear() : null,
          place: data.birthPlace || null
        },
        death: {
          year: data.deathDate ? new Date(data.deathDate).getFullYear() : null,
          place: data.deathPlace || null
        },
        externalLinks: [
          ...(data.wikipediaUrl ? [{ title: 'Wikipedia', url: data.wikipediaUrl }] : []),
          ...(data.imdbUrl ? [{ title: 'IMDB', url: data.imdbUrl }] : []),
          ...(data.cinemagiaProfil ? [{ title: 'Cinemagia', url: data.cinemagiaProfil }] : [])
        ],
        image: data.imageUrl || null
      };
      
      console.log('Submitting person data:', formattedData);
      
      if (editPerson) {
        await apiClient.put(`/api/persons/${editPerson.id}`, formattedData);
        setSuccess('Persoana a fost actualizată cu succes.');
      } else {
        await apiClient.post('/api/persons', formattedData);
        setSuccess('Persoana a fost adăugată cu succes.');
      }
      setShowForm(false);
      setPage(1);
      fetchPersons();
      
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      console.error('Error saving person:', err);
      setError('Eroare la salvare.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
  };
  
  // Handlers
  const handleFilterChange = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };
  
  const handleResetFilters = () => {
    setFilters({ name: '', profession: '', country: '', firstLetter: '' });
    setPage(1);
  };
  
  const handleSortChange = (e) => {
    setSort(e.target.value);
  setPage(1);
  };
  
  const handleViewProfile = (person, e) => {
    e.preventDefault();
    setSelectedPerson(person);
    setShowProfileModal(true);  };
  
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
      breadcrumbs={breadcrumbs}      headerActions={isAdmin ? (
        <StandardButton
          variant="primary"
          onClick={handleAdd}
          icon="fas fa-plus"
          size="small"
          className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
        >
          Adaugă persoană
        </StandardButton>
      ) : null}
    >      <div className="pb-6">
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
                <StandardCard className="shadow-lg border border-primary-200 rounded-lg bg-white overflow-hidden"><div className="bg-primary-50 -mx-4 -mt-4 px-4 py-3 mb-4 border-b border-primary-100">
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
                          Țara de activitate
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
                      </div>                      {/* Reset Button */}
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
                      <i className="fas fa-users mr-2 text-primary-600 text-sm"></i>
                      <span className="font-semibold">{total.toLocaleString()}</span> {total === 1 ? 'persoană găsită' : 'persoane găsite'}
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
                        <option value="lastNameAsc">Nume (A-Z)</option>
                        <option value="lastNameDesc">Nume (Z-A)</option>
                        <option value="professionAsc">Profesia (A-Z)</option>
                        <option value="professionDesc">Profesia (Z-A)</option>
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
            </StandardCard>            {/* Compact Messages */}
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
              {/* Compact Form Modal */}
            {showForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
                <StandardCard className="w-full max-w-4xl max-h-[90vh] overflow-auto shadow-2xl border-0 rounded-lg">
                  <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-800">
                      {editPerson ? 'Editează persoană' : 'Adaugă persoană nouă'}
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
              </div>            )}
            
            {/* Compact Loading Skeletons */}
            {loading ? (              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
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
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">Nu am putut încărca persoanele</h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">{error}</p>
                  <div className="flex justify-center gap-3">
                    <StandardButton 
                      variant="primary" 
                      onClick={fetchPersons}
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
            ) : persons.length === 0 ? (
              <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
                <div className="text-center py-12 px-6">
                  <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center rounded-full bg-gray-50 shadow-inner border border-gray-100">
                    <i className="fas fa-users text-gray-300 text-2xl"></i>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">Nu există persoane disponibile</h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                    {Object.values(filters).some(v => v) 
                      ? 'Nu am găsit persoane care să corespundă criteriilor de filtrare.' 
                      : 'Nu există încă persoane în baza de date.'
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
                      >                        Adaugă persoană nouă
                      </StandardButton>
                    )}
                  </div>
                </div>
              </div>
            ) : (              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {persons.map(person => (
                  <div 
                    key={person.id} 
                    className="group bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer transform hover:-translate-y-1 border border-gray-100"
                    onClick={(e) => handleViewProfile(person, e)}
                  >
                    <div className="relative h-40 bg-gradient-to-br from-gray-50 to-primary-50 overflow-hidden">
                      {/* Gradient overlay always visible for consistency */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10"></div>
                      
                      {person.image ? (
                        <img 
                          src={person.image} 
                          alt={`${person.first_name || person.firstName} ${person.last_name || person.lastName}`} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                          loading="lazy"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentNode.classList.add('flex', 'justify-center', 'items-center');
                            const fallbackIcon = document.createElement('i');
                            fallbackIcon.className = 'fas fa-user text-4xl text-gray-200';
                            e.target.parentNode.appendChild(fallbackIcon);
                          }}
                        />
                      ) : (
                        <div className="flex justify-center items-center h-full bg-gradient-to-br from-gray-50 to-primary-50">
                          <i className="fas fa-user text-4xl text-gray-200 group-hover:text-primary-100 transition-colors duration-300"></i>
                        </div>
                      )}
                      
                      {/* Floating tag for profession */}
                      {(person.main_profession || person.mainProfession) && (
                        <div className="absolute top-2 left-2 z-20">
                          <span className="inline-flex items-center px-2 py-1 text-xs rounded-md font-medium bg-white/90 text-primary-700 backdrop-blur-sm shadow-sm group-hover:bg-primary-50 transition-colors duration-300">
                            <i className="fas fa-theater-masks mr-1 text-xs"></i>
                            {person.main_profession || person.mainProfession}
                          </span>
                        </div>
                      )}
                      
                      {/* Admin actions */}
                      {isAdmin && (
                        <div className="absolute top-2 right-2 flex space-x-1 z-20 opacity-70 group-hover:opacity-100 transform scale-90 group-hover:scale-100 transition-all duration-300" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(person);
                            }}
                            title="Editează"
                            className="p-1.5 rounded-md bg-white/80 hover:bg-white text-primary-600 shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110"
                          >
                            <i className="fas fa-edit text-xs"></i>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(person.id);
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
                          {person.first_name || person.firstName} {person.last_name || person.lastName}
                        </h3>
                      </div>
                    </div>
                    
                    <div className="p-3">
                      <div className="flex flex-col space-y-1 text-xs text-gray-600 mb-3">
                        {(person.birth_year || person.birthYear) && (
                          <div className="flex items-center">
                            <i className="fas fa-calendar-alt text-primary-500 mr-2 w-3 text-center"></i>
                            <span>Născut în {person.birth_year || person.birthYear}</span>
                          </div>
                        )}
                        {(person.birth_place || person.birthPlace) && (
                          <div className="flex items-start">
                            <i className="fas fa-map-marker-alt text-primary-500 mr-2 w-3 text-center mt-0.5"></i>
                            <span className="line-clamp-1">{person.birth_place || person.birthPlace}</span>
                          </div>
                        )}
                        
                        {(person.countriesOfActivity?.length > 0 || person.countries?.length > 0) && (
                          <div className="flex items-start">
                            <i className="fas fa-globe-europe text-primary-500 mr-2 w-3 text-center mt-0.5"></i>
                            <span className="line-clamp-1">{(person.countriesOfActivity || person.countries || []).join(', ')}</span>
                          </div>
                        )}
                      </div>
                      
                      {person.description && (
                        <p className="text-xs text-gray-600 mb-3 line-clamp-2 leading-relaxed">
                          {person.description}
                        </p>
                      )}
                      
                      <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                        <button className="text-primary-600 font-medium text-xs group-hover:text-primary-800 flex items-center transition-all">
                          <span>Vezi profilul</span>
                          <i className="fas fa-chevron-right ml-1 text-xs transition-transform duration-300 group-hover:translate-x-0.5"></i>
                        </button>
                        
                        {person.externalLinks && person.externalLinks.length > 0 && (
                          <div className="flex space-x-1" onClick={(e) => e.stopPropagation()}>
                            {person.externalLinks.slice(0, 2).map((link, index) => (
                              <a 
                                key={index}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1 text-gray-400 hover:text-primary-600 transition-colors hover:scale-110 transform duration-300"
                                title={link.title}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <i className={`text-xs ${
                                  link.title === 'Wikipedia' ? 'fab fa-wikipedia-w' :
                                  link.title === 'IMDB' ? 'fab fa-imdb' :
                                  link.title === 'Cinemagia' ? 'fas fa-film' : 'fas fa-external-link-alt'
                                }`}></i>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>                ))}
              </div>
            )}
            
            {/* Compact Pagination */}
            {pages > 1 && (
              <div className="mt-6 flex justify-center">
                <StandardPagination
                  currentPage={page}
                  totalPages={pages}
                  onPageChange={setPage}
                  className="shadow-md rounded-md overflow-hidden border border-gray-200"
                  buttonClassName="bg-white hover:bg-gray-50 text-primary-600 hover:text-primary-800 text-sm py-2 px-3"
                  activeButtonClassName="bg-primary-600 text-white hover:bg-primary-700"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
          <StandardCard className="w-full max-w-4xl max-h-[90vh] overflow-auto shadow-2xl border-0 rounded-lg">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">
                {editPerson ? 'Editează persoană' : 'Adaugă persoană nouă'}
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
    </div>
    </StandardPageLayout>
  );
};

export default PersonsPage;
