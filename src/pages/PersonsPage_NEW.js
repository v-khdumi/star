import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import PersonForm from '../components/persons/PersonForm';
import ProfileModal from '../components/persons/ProfileModal';
import apiAdapter from '../services/apiAdapter';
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
  console.log('🔍 PersonsPage component is rendering...');
  
  const navigate = useNavigate();
  const { user, canManageContent, canEditContent, getUserInstitution } = useAuth();
  // const { handleFormSubmission } = useContentApproval();
  
  // State for persons and filters
  const [persons, setPersons] = useState([]);
  const [filters, setFilters] = useState({ name: '', profession: '', country: '' });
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
  const [showProfileModal, setShowProfileModal] = useState(false);
  
  // Fetch persons with current filters and pagination
  const fetchPersons = useCallback(async () => {
    console.log('🔍 Fetching persons with filters:', filters, 'sort:', sort, 'page:', currentPage);
    
    try {
      setLoading(true);
      setError(null);
      
      // Build query parameters
      const params = {
        page: currentPage,
        limit: itemsPerPage,
        sort: sort,
        ...filters,
        // Add institution filter for editors
        ...(user && !user.isAdmin && getUserInstitution() ? { institutionId: getUserInstitution() } : {})
      };
      
      // Remove empty filter values
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null || params[key] === undefined) {
          delete params[key];
        }
      });
      
      console.log('📤 Requesting persons with params:', params);
      
      const response = await apiAdapter.getPersons(params);
      console.log('📥 Persons fetched successfully:', response);
      
      if (response && response.success) {
        setPersons(response.data || []);
        setTotal(response.pagination?.total || 0);
        
        console.log(`✅ Found ${response.data?.length || 0} persons out of ${response.pagination?.total || 0} total`);
      } else {
        console.warn('⚠️ Invalid response format:', response);
        setPersons([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('❌ Error loading persons:', err);
      setError(err.message || 'Eroare la încărcarea persoanelor');
      setPersons([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, sort, filters, user, getUserInstitution]);

  // Initial load and reload when dependencies change
  useEffect(() => {
    fetchPersons();
  }, [fetchPersons]);

  // Handlers
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1); // Reset to first page when filters change
  };
  
  const handleResetFilters = () => {
    setFilters({ name: '', profession: '', country: '' });
    setCurrentPage(1); // Reset to first page when filters are reset
  };
  
  // Admin functionality handlers
  const handleAdd = async () => {
    try {
      // Check if separate pages are enabled
      const response = await fetch('/api/homepage/settings');
      const data = await response.json();
      const useSeparatePages = data.data.use_separate_pages === true;
      
      if (useSeparatePages) {
        // Navigate to add page instead of modal
        navigate('/persoane/nou');
        return;
      }
    } catch (error) {
      console.error('Error checking settings:', error);
    }
    
    // Show modal if separate pages are disabled or error occurred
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

  const handleFormSubmit = async (data) => {
    if (!canManageContent()) return;
    
    try {
      console.log('📝 Form submitted:', data);
      
      if (editPerson) {
        // Update existing person
        await apiAdapter.updatePerson(editPerson.id, data);
        setSuccess('Persoana a fost actualizată cu succes.');
      } else {
        // Create new person
        await apiAdapter.createPerson(data);
        setSuccess('Persoana a fost adăugată cu succes.');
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
      }, 3000);
      
      // Re-throw error for PersonForm to handle
      throw err;
    }
  };

  const handleViewPerson = async (person, e) => {
    e.preventDefault();
    
    try {
      // Check if separate pages are enabled - simple and direct
      const response = await fetch('/api/homepage/settings');
      const data = await response.json();
      const useSeparatePages = data.data.use_separate_pages === true;
      
      if (useSeparatePages) {
        // Navigate directly to detail page
        navigate(`/persoane/${person.id}`);
        return;
      }
    } catch (error) {
      console.error('Error checking settings:', error);
    }
    
    // Show modal if separate pages are disabled or error occurred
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
      subtitle="Descoperă personalitățile din arta teatrală română"
      icon="fas fa-users"
      breadcrumbs={breadcrumbs}
      headerActions={canManageContent() ? (
        <div className="flex gap-2">
          <StandardButton
            variant="primary"
            onClick={handleAdd}
            icon="fas fa-plus"
            size="sm"
            className="shadow-md hover:shadow-lg transition-all duration-300 border border-primary-700 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-md text-sm"
          >
            Adaugă persoană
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
                name="name"
                value={filters.name}
                onChange={handleFilterChange}
                placeholder="Caută după nume..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white shadow-sm"
              />
            </div>
            
            {/* Ultra compact filters */}
            <div className="flex gap-1 sm:gap-2">
              <select
                name="profession"
                value={filters.profession}
                onChange={handleFilterChange}
                className="px-2 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white shadow-sm min-w-0 w-24 sm:w-32"
              >
                <option value="">Profesie</option>
                <option value="actor">Actor</option>
                <option value="regizor">Regizor</option>
                <option value="autor">Autor</option>
                <option value="critic">Critic</option>
                <option value="administrator">Administrator</option>
                <option value="impresario">Impresario</option>
                <option value="compozitor">Compozitor</option>
                <option value="muzician">Muzician</option>
              </select>
              
              <select
                name="country"
                value={filters.country}
                onChange={handleFilterChange}
                className="px-2 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white shadow-sm min-w-0 w-20 sm:w-28"
              >
                <option value="">Țară</option>
                <option value="România">România</option>
                <option value="Franța">Franța</option>
                <option value="Germania">Germania</option>
                <option value="Italia">Italia</option>
                <option value="Austria">Austria</option>
                <option value="Ungaria">Ungaria</option>
              </select>
              
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-2 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white shadow-sm min-w-0 w-20 sm:w-28"
              >
                <option value="nameAsc">A-Z</option>
                <option value="nameDesc">Z-A</option>
                <option value="dateAsc">Vechi</option>
                <option value="dateDesc">Noi</option>
              </select>
              
              {(filters.name || filters.profession || filters.country) && (
                <StandardButton
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="text-xs sm:text-sm px-2 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 whitespace-nowrap"
                >
                  <i className="fas fa-times mr-1"></i>
                  <span className="hidden sm:inline">Reset</span>
                </StandardButton>
              )}
            </div>
          </div>
        </div>

        {/* Status alerts */}
        {error && (
          <StandardAlert
            type="error"
            message={error}
            onClose={() => setError(null)}
            className="mb-4"
          />
        )}
        
        {success && (
          <StandardAlert
            type="success"
            message={success}
            onClose={() => setSuccess('')}
            className="mb-4"
          />
        )}

        {/* Loading state */}
        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <>
            {/* Results info */}
            <div className="mb-4 text-sm text-gray-600">
              {total > 0 ? (
                <span>
                  Afișez <span className="font-semibold">{((currentPage - 1) * itemsPerPage) + 1}</span>-<span className="font-semibold">{Math.min(currentPage * itemsPerPage, total)}</span> din <span className="font-semibold">{total}</span> persoane
                  {(filters.name || filters.profession || filters.country) && <span className="text-primary-600 ml-1">(filtrate)</span>}
                </span>
              ) : (
                <span>Nu s-au găsit persoane{(filters.name || filters.profession || filters.country) && " cu criteriile specificate"}.</span>
              )}
            </div>

            {/* Persons grid */}
            {persons.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
                {persons.map((person) => (
                  <StandardCard
                    key={person.id}
                    onClick={(e) => handleViewPerson(person, e)}
                    className="group cursor-pointer transform transition-all duration-300 hover:scale-[1.02] hover:shadow-lg border border-gray-200 hover:border-primary-300 bg-white"
                  >
                    <div className="aspect-square w-full bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden mb-3">
                      {person.image_url ? (
                        <img
                          src={person.image_url}
                          alt={person.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-full h-full flex items-center justify-center text-gray-400 ${person.image_url ? 'hidden' : 'flex'}`}>
                        <i className="fas fa-user text-4xl"></i>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors duration-300 line-clamp-2">
                        {person.name}
                      </h3>
                      
                      {person.profession && (
                        <p className="text-sm text-gray-600 line-clamp-1">
                          <i className="fas fa-briefcase mr-1 text-primary-500"></i>
                          {person.profession}
                        </p>
                      )}
                      
                      {person.birth_year && (
                        <p className="text-xs text-gray-500">
                          <i className="fas fa-calendar mr-1"></i>
                          {person.birth_year}
                          {person.death_year && ` - ${person.death_year}`}
                        </p>
                      )}
                    </div>
                    
                    {canManageContent() && (
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="flex gap-1">
                          <StandardButton
                            variant="primary"
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(person);
                            }}
                            className="bg-primary-600 hover:bg-primary-700 text-white shadow-lg"
                            title="Editează"
                          >
                            <i className="fas fa-edit"></i>
                          </StandardButton>
                          
                          <StandardButton
                            variant="danger"
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(person.id);
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white shadow-lg"
                            title="Șterge"
                          >
                            <i className="fas fa-trash"></i>
                          </StandardButton>
                        </div>
                      </div>
                    )}
                  </StandardCard>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">
                  <i className="fas fa-users"></i>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Nu s-au găsit persoane</h3>
                <p className="text-gray-500 mb-4">
                  {(filters.name || filters.profession || filters.country) 
                    ? 'Încercați să modificați criteriile de căutare.'
                    : 'Nu există persoane în baza de date.'
                  }
                </p>
                {(filters.name || filters.profession || filters.country) && (
                  <StandardButton
                    variant="outline"
                    onClick={handleResetFilters}
                    className="text-primary-600 border-primary-300 hover:bg-primary-50"
                  >
                    <i className="fas fa-times mr-2"></i>
                    Resetează filtrele
                  </StandardButton>
                )}
              </div>
            )}

            {/* Pagination */}
            {total > itemsPerPage && (
              <div className="flex justify-center items-center space-x-2 mt-6">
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
                    const maxVisible = 5;
                    
                    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
                    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
                    
                    if (endPage - startPage < maxVisible - 1) {
                      startPage = Math.max(1, endPage - maxVisible + 1);
                    }
                    
                    for (let i = startPage; i <= endPage; i++) {
                      pages.push(i);
                    }
                    
                    return pages.map(page => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-1 text-sm rounded-md transition-colors ${
                          currentPage === page
                            ? 'bg-primary-600 text-white'
                            : 'text-primary-600 hover:bg-primary-50'
                        }`}
                      >
                        {page}
                      </button>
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
      </div>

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
                  onSubmit={handleFormSubmit} 
                  onCancel={() => setShowForm(false)}
                  buttonText={editPerson ? 'Salvează modificările' : 'Adaugă'} 
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Person Profile Modal */}
      <ProfileModal 
        person={selectedPerson}
        open={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
      />
    </StandardPageLayout>
  );
};

export default PersonsPage;
