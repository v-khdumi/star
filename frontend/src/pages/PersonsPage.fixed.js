import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import PersonForm from '../components/persons/PersonForm.new';
import ProfileModal from '../components/persons/ProfileModal';
import { 
  StandardCard, 
  StandardTable, 
  StandardPagination, 
  StandardButton, 
  StandardInput, 
  StandardAlert 
} from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import StandardFilterPanel from '../components/common/StandardFilterPanel';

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
      const res = await apiClient.get('/api/persons', { params });
      setPersons(res.data.persons || res.data.persons?.persons || []);
      setTotal(res.data.pagination?.total || 0);
      setPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError('Eroare la încărcarea persoanelor.');
    }
    setLoading(false);
  };
  
  // Fetch filter options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [profRes, countryRes, letterRes] = await Promise.all([
          apiClient.get('/api/persons/professions'),
          apiClient.get('/api/persons/countries'),
          apiClient.get('/api/persons/first-letters'),
        ]);
        const professionsData = profRes.data || [];
        const countriesData = countryRes.data || [];
        const lettersData = letterRes.data || [];
        
        // Dacă datele lipsesc, adăugăm valori predefinite
        if (professionsData.length === 0) {
          setProfessions(['Actor', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 'Compozitor', 'Critic teatral']);
        } else {
          setProfessions(professionsData);
        }
        
        if (countriesData.length === 0) {
          setCountries(['România', 'Franța', 'Germania', 'Italia', 'Spania', 'Marea Britanie', 'SUA']);
        } else {
          setCountries(countriesData);
        }
        
        if (lettersData.length === 0) {
          setFirstLetters(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'Z']);
        } else {
          setFirstLetters(lettersData);
        }
      } catch (error) {
        console.error("Eroare la încărcarea opțiunilor de filtrare:", error);
        // În caz de eroare, adăugăm valori predefinite
        setProfessions(['Actor', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 'Compozitor', 'Critic teatral']);
        setCountries(['România', 'Franța', 'Germania', 'Italia', 'Spania', 'Marea Britanie', 'SUA']);
        setFirstLetters(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'Z']);
      }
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
  
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
  };
  
  const handleViewProfile = (person, e) => {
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
      breadcrumbs={breadcrumbs}
      headerActions={isAdmin ? (
        <StandardButton
          variant="primary"
          onClick={handleAdd}
          icon="fas fa-plus"
          size="medium"
          className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-6 rounded-lg text-base"
        >
          Adaugă persoană
        </StandardButton>
      ) : null}
    >
      <div className="pb-16">
        {/* Top search bar for desktop */}
        <div className="md:block mb-8 pt-6">
          <div className="max-w-3xl mx-auto">
            <div className="relative">
              <input
                type="text"
                name="name"
                value={filters.name}
                onChange={handleFilterChange}
                placeholder="Caută după nume, profesie sau alte detalii..."
                className="w-full py-4 pl-12 pr-10 rounded-xl border-2 border-primary-300 bg-white shadow-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-base transition-all duration-300"
              />
              <div className="absolute inset-y-0 left-0 flex items-center pl-4 text-primary-500">
                <i className="fas fa-search text-lg"></i>
              </div>
              {filters.name && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, name: '' })}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <i className="fas fa-times"></i>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Filter Toggle Button - Always Visible */}
        <div className="mb-6">
          <StandardButton
            onClick={() => setShowFilters(!showFilters)}
            variant="outline"
            fullWidth
            className="justify-between shadow-md border-2 border-primary-300 py-4 rounded-xl bg-white"
            icon={`fas fa-chevron-${showFilters ? 'up' : 'down'}`}
            iconPosition="right"
          >
            <span className="flex items-center">
              <i className="fas fa-filter mr-2 text-primary-600 text-lg"></i>
              <span className="text-primary-700 font-semibold text-base">Arată filtrele avansate</span>
            </span>
          </StandardButton>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className={`${!showFilters && 'hidden'} transition-all duration-500 w-full`}>
            <div className="sticky top-8">
              <StandardCard className="shadow-xl border-2 border-primary-200 rounded-xl bg-white overflow-hidden">
                <div className="bg-primary-50 -mx-6 -mt-6 px-6 py-4 mb-6 border-b border-primary-100">
                  <h3 className="text-lg font-bold text-primary-800 flex items-center gap-2">
                    <i className="fas fa-sliders-h text-primary-600"></i>
                    <span>Filtre avansate</span>
                  </h3>
                </div>
                <StandardFilterPanel
                  title=""
                  filters={[
                    {
                      type: 'select',
                      name: 'profession',
                      label: 'Filtrare după profesie',
                      icon: 'fas fa-user-tie',
                      value: filters.profession,
                      options: [
                        { value: '', label: 'Toate profesiile' },
                        ...professions.map(p => ({ value: p, label: p }))
                      ]
                    },
                    {
                      type: 'select',
                      name: 'firstLetter',
                      label: 'Filtrare după prima literă',
                      icon: 'fas fa-font',
                      value: filters.firstLetter,
                      options: [
                        { value: '', label: 'Toate literele' },
                        ...firstLetters.map(l => ({ value: l, label: l }))
                      ]
                    },
                    {
                      type: 'select',
                      name: 'country',
                      label: 'Filtrare după țara de activitate',
                      icon: 'fas fa-globe-europe',
                      value: filters.country,
                      options: [
                        { value: '', label: 'Toate țările' },
                        ...countries.map(c => ({ value: c, label: c }))
                      ]
                    }
                  ]}
                  values={filters}
                  onChange={handleFilterChange}
                  onReset={handleResetFilters}
                  showFilters={showFilters}
                  onToggleFilters={() => setShowFilters(!showFilters)}
                  className="space-y-5"
                  resetButtonLabel="Resetează toate filtrele"
                  resetButtonClassName="w-full bg-primary-50 hover:bg-primary-100 text-primary-700 font-semibold mt-6 py-3 rounded-lg transition-colors duration-300 border border-primary-200 text-base"
                />
              </StandardCard>
            </div>
          </div>
        
          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Status Bar */}
            <StandardCard className="mb-6 p-5 shadow-md border-2 border-primary-200 rounded-xl bg-white">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                  {total > 0 && (
                    <div className="text-base text-primary-700 font-medium">
                      <i className="fas fa-users mr-2 text-primary-600"></i>
                      <span className="font-bold">{total.toLocaleString()}</span> {total === 1 ? 'persoană găsită' : 'persoane găsite'}
                    </div>
                  )}
                </div>
                
                <div className="flex flex-col md:flex-row md:items-center gap-4 w-full md:w-auto">
                  <div className="relative">
                    <label className="block text-sm font-bold text-primary-700 mb-1">Sortare persoane</label>
                    <div className="flex items-center border-2 border-primary-300 rounded-lg overflow-hidden">
                      <div className="bg-primary-50 p-2 border-r border-primary-200">
                        <i className="fas fa-sort text-primary-600"></i>
                      </div>
                      <select
                        value={sort}
                        onChange={handleSortChange}
                        className="appearance-none border-0 py-2 pl-2 pr-8 bg-white text-gray-700 focus:ring-0 focus:border-0 text-base w-full"
                      >
                        <option value="lastNameAsc">Nume (A-Z)</option>
                        <option value="lastNameDesc">Nume (Z-A)</option>
                        <option value="professionAsc">Profesia (A-Z)</option>
                        <option value="professionDesc">Profesia (Z-A)</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500 top-7">
                        <i className="fas fa-chevron-down text-xs"></i>
                      </div>
                    </div>
                  </div>
                  
                  {total > 0 && (
                    <div className="text-sm text-white bg-primary-600 px-4 py-2 rounded-lg shadow-md border border-primary-700 font-semibold">
                      {(page-1)*PAGE_SIZE+1} - {Math.min(page*PAGE_SIZE, total)} din {total}
                    </div>
                  )}
                </div>
              </div>
            </StandardCard>

            {/* Messages */}
            {success && (
              <StandardAlert 
                variant="success" 
                dismissible 
                onDismiss={() => setSuccess('')} 
                className="mb-6 border border-green-100 shadow-md animate-fadeIn"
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
                className="mb-6 border border-red-100 shadow-md animate-fadeIn"
                icon="fas fa-exclamation-circle"
              >
                {error}
              </StandardAlert>
            )}
            
            {/* Form Modal */}
            {showForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-auto backdrop-blur-sm">
                <StandardCard className="w-full max-w-5xl max-h-[90vh] overflow-auto shadow-2xl border-0 rounded-xl">
                  <div className="flex justify-between items-center mb-6 pb-3 border-b border-gray-100">
                    <h3 className="text-xl font-semibold text-gray-800">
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
            
            {/* Results */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array(6).fill().map((_, i) => (
                  <div key={i} className="group bg-white rounded-xl overflow-hidden border-0 shadow-xl transition-all duration-500 relative">
                    <div className="h-60 bg-gradient-to-r from-gray-100 to-gray-200 animate-pulse relative overflow-hidden">
                      <div className="absolute inset-0 bg-shimmer"></div>
                    </div>
                    <div className="p-6 space-y-4">
                      <div className="h-6 bg-gradient-to-r from-gray-200 to-gray-100 rounded-md animate-pulse relative overflow-hidden">
                        <div className="absolute inset-0 bg-shimmer"></div>
                      </div>
                      <div className="flex">
                        <div className="h-8 w-28 rounded-full bg-gradient-to-r from-primary-50 to-blue-50 animate-pulse relative overflow-hidden">
                          <div className="absolute inset-0 bg-shimmer"></div>
                        </div>
                      </div>
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-3">
                          <div className="h-4 w-4 rounded-full bg-primary-100 animate-pulse relative overflow-hidden">
                            <div className="absolute inset-0 bg-shimmer"></div>
                          </div>
                          <div className="h-3 w-1/2 bg-gradient-to-r from-gray-200 to-gray-100 rounded animate-pulse relative overflow-hidden">
                            <div className="absolute inset-0 bg-shimmer"></div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-4 w-4 rounded-full bg-primary-100 animate-pulse relative overflow-hidden">
                            <div className="absolute inset-0 bg-shimmer"></div>
                          </div>
                          <div className="h-3 w-2/3 bg-gradient-to-r from-gray-200 to-gray-100 rounded animate-pulse relative overflow-hidden">
                            <div className="absolute inset-0 bg-shimmer"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="bg-white rounded-xl shadow-xl border-0 overflow-hidden">
                <div className="text-center py-20 px-6">
                  <div className="w-24 h-24 mx-auto mb-8 flex items-center justify-center rounded-full bg-red-50 shadow-inner border border-red-100">
                    <i className="fas fa-exclamation-triangle text-red-500 text-4xl"></i>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-4">Nu am putut încărca persoanele</h3>
                  <p className="text-gray-600 mb-8 max-w-md mx-auto">{error}</p>
                  <div className="flex justify-center gap-4">
                    <StandardButton 
                      variant="primary" 
                      onClick={fetchPersons}
                      icon="fas fa-sync"
                      className="shadow-lg hover:shadow-xl transition-all duration-300 px-6 py-3"
                    >
                      Încearcă din nou
                    </StandardButton>
                    <StandardButton 
                      variant="outline" 
                      onClick={handleResetFilters} 
                      icon="fas fa-eraser"
                      className="shadow-md hover:shadow-lg transition-all duration-300 px-6 py-3 border-gray-300 hover:border-primary-500"
                    >
                      Resetează filtrele
                    </StandardButton>
                  </div>
                </div>
              </div>
            ) : persons.length === 0 ? (
              <div className="bg-white rounded-xl shadow-xl border-0 overflow-hidden">
                <div className="text-center py-20 px-6">
                  <div className="w-24 h-24 mx-auto mb-8 flex items-center justify-center rounded-full bg-gray-50 shadow-inner border border-gray-100">
                    <i className="fas fa-users text-gray-300 text-4xl"></i>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-4">Nu există persoane disponibile</h3>
                  <p className="text-gray-600 mb-8 max-w-md mx-auto">
                    {Object.values(filters).some(v => v) 
                      ? 'Nu am găsit persoane care să corespundă criteriilor de filtrare.' 
                      : 'Nu există încă persoane în baza de date.'
                    }
                  </p>
                  <div className="flex flex-wrap justify-center gap-4">
                    {Object.values(filters).some(v => v) && (
                      <StandardButton 
                        variant="primary" 
                        onClick={handleResetFilters} 
                        icon="fas fa-eraser"
                        className="shadow-lg hover:shadow-xl transition-all duration-300 px-6 py-3"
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
                        Adaugă persoană nouă
                      </StandardButton>
                    )}
                  </div>
                </div>
              </div>
            ): (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {persons.map(person => (
                  <div 
                    key={person.id} 
                    className="group bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 cursor-pointer transform hover:-translate-y-2 border-0"
                    onClick={(e) => handleViewProfile(person, e)}
                  >
                    <div className="relative h-60 bg-gradient-to-br from-gray-50 to-primary-50 overflow-hidden">
                      {/* Gradient overlay always visible for consistency */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent z-10"></div>
                      
                      {person.image ? (
                        <img 
                          src={person.image} 
                          alt={`${person.first_name || person.firstName} ${person.last_name || person.lastName}`} 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                          loading="lazy"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentNode.classList.add('flex', 'justify-center', 'items-center');
                            const fallbackIcon = document.createElement('i');
                            fallbackIcon.className = 'fas fa-user text-6xl text-gray-200';
                            e.target.parentNode.appendChild(fallbackIcon);
                          }}
                        />
                      ) : (
                        <div className="flex justify-center items-center h-full bg-gradient-to-br from-gray-50 to-primary-50">
                          <i className="fas fa-user text-6xl text-gray-200 group-hover:text-primary-100 transition-colors duration-500"></i>
                        </div>
                      )}
                      
                      {/* Floating tag for profession */}
                      {(person.main_profession || person.mainProfession) && (
                        <div className="absolute top-4 left-4 z-20">
                          <span className="inline-flex items-center px-3 py-1 text-xs rounded-full font-medium bg-white/90 text-primary-700 backdrop-blur-sm shadow-md group-hover:bg-primary-50 transition-colors duration-300">
                            <i className="fas fa-theater-masks mr-1.5 text-xs"></i>
                            {person.main_profession || person.mainProfession}
                          </span>
                        </div>
                      )}
                      
                      {/* Admin actions */}
                      {isAdmin && (
                        <div className="absolute top-4 right-4 flex space-x-2 z-20 opacity-70 group-hover:opacity-100 transform scale-90 group-hover:scale-100 transition-all duration-300" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(person);
                            }}
                            title="Editează"
                            className="p-2 rounded-full bg-white/80 hover:bg-white text-primary-600 shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-110"
                          >
                            <i className="fas fa-edit text-sm"></i>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(person.id);
                            }}
                            title="Șterge"
                            className="p-2 rounded-full bg-white/80 hover:bg-white text-red-600 shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-110"
                          >
                            <i className="fas fa-trash-alt text-sm"></i>
                          </button>
                        </div>
                      )}
                      
                      {/* Name in image overlay */}
                      <div className="absolute bottom-0 left-0 right-0 px-6 py-4 z-10">
                        <h3 className="text-xl font-bold text-white mb-1 drop-shadow-md">
                          {person.first_name || person.firstName} {person.last_name || person.lastName}
                        </h3>
                      </div>
                    </div>
                    
                    <div className="p-6">
                      <div className="flex flex-col space-y-1.5 text-sm text-gray-600 mb-4">
                        {(person.birth_year || person.birthYear) && (
                          <div className="flex items-center">
                            <i className="fas fa-calendar-alt text-primary-500 mr-3 w-4 text-center"></i>
                            <span>Născut în {person.birth_year || person.birthYear}</span>
                          </div>
                        )}
                        {(person.birth_place || person.birthPlace) && (
                          <div className="flex items-start">
                            <i className="fas fa-map-marker-alt text-primary-500 mr-3 w-4 text-center mt-0.5"></i>
                            <span>{person.birth_place || person.birthPlace}</span>
                          </div>
                        )}
                        
                        {(person.countriesOfActivity?.length > 0 || person.countries?.length > 0) && (
                          <div className="flex items-start">
                            <i className="fas fa-globe-europe text-primary-500 mr-3 w-4 text-center mt-0.5"></i>
                            <span>{(person.countriesOfActivity || person.countries || []).join(', ')}</span>
                          </div>
                        )}
                      </div>
                      
                      {person.description && (
                        <p className="text-sm text-gray-600 mb-5 line-clamp-2 leading-relaxed">
                          {person.description}
                        </p>
                      )}
                      
                      <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                        <button className="text-primary-600 font-medium text-sm group-hover:text-primary-800 flex items-center transition-all">
                          <span>Vezi profilul complet</span>
                          <i className="fas fa-chevron-right ml-2 text-xs transition-transform duration-300 group-hover:translate-x-1"></i>
                        </button>
                        
                        {person.externalLinks && person.externalLinks.length > 0 && (
                          <div className="flex space-x-2" onClick={(e) => e.stopPropagation()}>
                            {person.externalLinks.map((link, index) => (
                              <a 
                                key={index}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-gray-400 hover:text-primary-600 transition-colors hover:scale-125 transform duration-300"
                                title={link.title}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <i className={`${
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
                  </div>
                ))}
              </div>
            )}
            
            {/* Pagination */}
            {pages > 1 && (
              <div className="mt-12 flex justify-center">
                <StandardPagination
                  currentPage={page}
                  totalPages={pages}
                  onPageChange={setPage}
                  className="shadow-lg rounded-lg overflow-hidden border-0"
                  buttonClassName="bg-white hover:bg-gray-50 text-primary-600 hover:text-primary-800"
                  activeButtonClassName="bg-primary-600 text-white hover:bg-primary-700"
                />
              </div>
            )}
          </div>
        </div>
      </div>
      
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
