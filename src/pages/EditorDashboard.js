import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import editorApi from '../services/editorApi';
import apiClient from '../services/apiClient';


// Import form components and modal
import Modal from '../components/Modal';
import PersonForm from '../components/persons/PersonForm';
import ProductionForm from '../components/productions/ProductionForm';
import WorkForm from '../components/works/WorkForm';

const EditorDashboard = () => {
  const { user, isEditor, getUserInstitutionName } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [institutionStats, setInstitutionStats] = useState(null);  const [recentContent, setRecentContent] = useState([]);
  const [incompleteContent, setIncompleteContent] = useState([]);
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [filteredContent, setFilteredContent] = useState([]);
  
  // Sort states
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // Modal states for forms
  const [showPersonForm, setShowPersonForm] = useState(false);
  const [showProductionForm, setShowProductionForm] = useState(false);
  const [showWorkForm, setShowWorkForm] = useState(false);

  // States for editing existing items
  const [editingItem, setEditingItem] = useState(null);
  const [editMode, setEditMode] = useState(false);

  const loadIncompleteContent = useCallback(async () => {
    try {
      const incompleteData = [];
      
      // Load incomplete data for each content type
      const contentTypes = ['persons', 'productions', 'works'];
      
      for (const type of contentTypes) {
        try {
          const response = await editorApi.getIncompleteContent(type, 3);
          if (response.success && response.data) {
            incompleteData.push(...response.data);
          }
        } catch (err) {
          console.warn(`Error loading incomplete ${type}:`, err);
        }
      }

      setIncompleteContent(incompleteData);
    } catch (error) {
      console.error('Error loading incomplete content:', error);
    }
  }, []);

  const loadeditorData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      // Get editor dashboard stats 
      const statsResponse = await editorApi.getDashboardStats();
      if (statsResponse.success) {
        setInstitutionStats(statsResponse.data);
      }

      // Load all content for management (no limit for comprehensive view)
      const recentResponse = await editorApi.getRecentContent(2000);
      if (recentResponse.success) {
        setRecentContent(recentResponse.data || []);
      }

      // Load incomplete content
      await loadIncompleteContent();

    } catch (error) {
      console.error('Error loading editor data:', error);
      setError('Eroare la încărcarea datelor. Încercați din nou.');
    } finally {
      setLoading(false);
    }
  }, [loadIncompleteContent]);
  // Check if user is editor and user data is loaded
  const isEditorUser = useMemo(() => {
    return user && isEditor();
  }, [user, isEditor]);
  
  // Filter and sort content based on search query, type, and sorting preferences
  useEffect(() => {
    let filtered = recentContent;
    
    // Apply filtering
    if (searchQuery.trim()) {
      filtered = recentContent.filter(item => {
        const matchesType = searchType === 'all' || item.type === searchType;
        const matchesQuery = (item.title || item.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (item.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (item.director || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (item.author || '').toLowerCase().includes(searchQuery.toLowerCase());
        return matchesType && matchesQuery;
      });
    } else if (searchType !== 'all') {
      filtered = recentContent.filter(item => item.type === searchType);
    }
      // Apply sorting
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      // Handle different sort fields with null checking
      switch(sortBy) {
        case 'created_at':
        case 'premiere_date':
          aValue = a[sortBy] ? new Date(a[sortBy]) : new Date(0);
          bValue = b[sortBy] ? new Date(b[sortBy]) : new Date(0);
          break;
        case 'title':
          aValue = (a.title || a.name || '').toString().toLowerCase();
          bValue = (b.title || b.name || '').toString().toLowerCase();
          break;
        case 'director':
        case 'author':
          aValue = (a[sortBy] || '').toString().toLowerCase();
          bValue = (b[sortBy] || '').toString().toLowerCase();
          break;
        default:
          aValue = (a[sortBy] || '').toString().toLowerCase();
          bValue = (b[sortBy] || '').toString().toLowerCase();
      }
      
      // Handle null/empty values - push them to the end
      if (!aValue && !bValue) return 0;
      if (!aValue) return 1;
      if (!bValue) return -1;
      
      // Sort based on order
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });    setFilteredContent(filtered);
  }, [recentContent, searchQuery, searchType, sortBy, sortOrder]);
  
  useEffect(() => {
    if (!isEditorUser) {
      setLoading(false);
      return;
    }
    loadeditorData();
  }, [isEditorUser, loadeditorData]);

  // Helper functions for editing
  const handleEditItem = async (item) => {
    try {
      console.log('🔄 Loading item for editing:', item);
      setLoading(true);
      
      let fullItemData = null;
      
      // Normalize type (handle both singular and plural)
      const normalizedType = item.type === 'persons' ? 'person' : 
                           item.type === 'productions' ? 'production' : 
                           item.type === 'works' ? 'work' : item.type;
        // Fetch the complete data based on item type
      if (normalizedType === 'person') {
        const response = await apiClient.get(`/persons/${item.id}`);
        fullItemData = response.data;
      } else if (normalizedType === 'production') {
        const response = await apiClient.get(`/productions/${item.id}`);
        fullItemData = response.data;
      } else if (normalizedType === 'work') {
        const response = await apiClient.get(`/works/${item.id}`);
        fullItemData = response.data;
      }
      
      if (fullItemData) {
        console.log('✅ Loaded full data for editing:', fullItemData);
        setEditingItem(fullItemData);
        setEditMode(true);
        
        if (normalizedType === 'person') {
          setShowPersonForm(true);
        } else if (normalizedType === 'production') {
          setShowProductionForm(true);
        } else if (normalizedType === 'work') {
          setShowWorkForm(true);
        }
      }
    } catch (error) {
      console.error('❌ Error loading item for editing:', error);
      setError('Eroare la încărcarea datelor pentru editare.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseForm = () => {
    setEditingItem(null);
    setEditMode(false);
    setShowPersonForm(false);
    setShowProductionForm(false);
    setShowWorkForm(false);
  };

  const handleFormSuccess = () => {
    handleCloseForm();
    loadeditorData(); // Reload data after successful edit
  };

  if (!isEditorUser) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h4 className="text-lg font-semibold text-yellow-800 mb-2">Acces Restricționat</h4>
          <p className="text-yellow-700">Această pagină este disponibilă doar pentru editori.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="mt-2 text-gray-600">Se încarcă...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center">
          <div className="bg-blue-100 p-3 rounded-lg mr-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Dashboard editor</h2>
            <p className="text-gray-600">
              {getUserInstitutionName() || 'Instituția dumneavoastră'}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex justify-between items-center">
              <p className="text-red-700">{error}</p>
              <button 
                onClick={() => setError('')}
                className="text-red-500 hover:text-red-700"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Institution Statistics - Mobile Optimized */}
      {institutionStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6 text-center border">
            <div className="bg-blue-100 p-3 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold text-gray-900 mb-2">{institutionStats.content?.persons || 0}</h3>
            <p className="text-gray-600 mb-4 text-base">Persoane</p>
            <Link 
              to="/persoane" 
              className="inline-flex items-center px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm hover:bg-blue-200 transition-colors"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Vezi toate
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 text-center border">
            <div className="bg-green-100 p-3 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold text-gray-900 mb-2">{institutionStats.content?.productions || 0}</h3>
            <p className="text-gray-600 mb-4 text-base">Spectacole</p>
            <Link 
              to="/spectacole" 
              className="inline-flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200 transition-colors"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Vezi toate
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 text-center border">
            <div className="bg-purple-100 p-3 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold text-gray-900 mb-2">{institutionStats.content?.works || 0}</h3>
            <p className="text-gray-600 mb-4 text-base">Lucrări</p>
            <Link 
              to="/lucrari" 
              className="inline-flex items-center px-4 py-2 bg-purple-100 text-purple-700 rounded-lg text-sm hover:bg-purple-200 transition-colors"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Vezi toate
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 text-center border">
            <div className="bg-yellow-100 p-3 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold text-gray-900 mb-2">{incompleteContent.length}</h3>
            <p className="text-gray-600 mb-4 text-base">Incomplete</p>
            <small className="text-gray-500 text-sm block">Necesită atenție</small>
          </div>
        </div>
      )}      {/* Content Areas - Mobile Responsive */}
      <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-6 lg:gap-6">        {/* Quick Actions */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b">
            <h5 className="text-lg font-semibold text-gray-900">Acțiuni rapide</h5>
          </div>
          <div className="p-6 space-y-3">
            <button 
              onClick={() => {
                setEditMode(false);
                setEditingItem(null);
                setShowPersonForm(true);
              }}
              className="flex items-center justify-center w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-base font-medium"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Adaugă Persoană
            </button>
            <button 
              onClick={() => {
                setEditMode(false);
                setEditingItem(null);
                setShowProductionForm(true);
              }}
              className="flex items-center justify-center w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-base font-medium"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Adaugă Producție
            </button>
            <button 
              onClick={() => {
                setEditMode(false);
                setEditingItem(null);
                setShowWorkForm(true);
              }}
              className="flex items-center justify-center w-full px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-base font-medium"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Adaugă Lucrare
            </button>
            <hr className="my-4" />
            <Link 
              to="/persoane" 
              className="flex items-center justify-center w-full px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-base"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Vezi toate persoanele
            </Link>
            <Link 
              to="/spectacole" 
              className="flex items-center justify-center w-full px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-base"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Vezi toate producțiile
            </Link>
            <Link 
              to="/lucrari" 
              className="flex items-center justify-center w-full px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-base"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Vezi toate lucrările
            </Link>
          </div>
        </div>        {/* Recent Activity */}
        <div className="lg:col-span-3 bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b">
            <div className="flex justify-between items-center">
              <h5 className="text-lg font-semibold text-gray-900">Conținut instituție</h5>
              <span className="text-sm text-gray-500">
                {filteredContent.length} {filteredContent.length === 1 ? 'element' : 'elemente'}
              </span>
            </div>
          </div>
          
          {/* Search and Filter Controls */}
          <div className="px-6 py-3 bg-gray-50 border-b">
            <div className="space-y-3">
              {/* Search Input */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Caută în conținut..."
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <svg className="w-4 h-4 text-gray-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              
              {/* Filter and Sort Controls */}
              <div className="flex flex-wrap gap-2">
                {/* Content Type Filter */}
                <select
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">Toate tipurile</option>
                  <option value="person">Persoane</option>
                  <option value="production">Producții</option>
                  <option value="work">Lucrări</option>
                </select>
                
                {/* Sort By */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="created_at">Data creării</option>
                  <option value="title">Titlu</option>
                  <option value="director">Regizor</option>
                  <option value="author">Autor</option>
                  <option value="premiere_date">Data premierei</option>
                </select>
                
                {/* Sort Order */}
                <button
                  onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                  className="px-3 py-1.5 text-xs border border-gray-300 rounded-md hover:bg-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  title={sortOrder === 'desc' ? 'Sortat descrescător' : 'Sortat crescător'}
                >
                  {sortOrder === 'desc' ? '↓' : '↑'}
                </button>
                
                {/* Reset Filters */}
                {(searchQuery || searchType !== 'all' || sortBy !== 'created_at') && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSearchType('all');
                      setSortBy('created_at');
                      setSortOrder('desc');
                    }}
                    className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-md transition-colors"
                  >
                    ✕ Reset
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <div className="p-6">
            {filteredContent.length > 0 ? (
              <div className="max-h-96 overflow-y-auto space-y-3">
                {filteredContent.map((activity, index) => (
                  <div key={index} className="border-b border-gray-100 pb-3 last:border-b-0">
                    <div className="flex justify-between items-start">
                      <div className="flex-1 min-w-0">
                        <small className="text-sm text-gray-500">
                          {new Date(activity.created_at).toLocaleDateString('ro-RO')}
                        </small>
                        <p className="text-sm font-medium text-gray-900 mb-1">{activity.title || activity.name}</p>
                        <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                          activity.type === 'person' ? 'bg-blue-100 text-blue-800' : 
                          activity.type === 'production' ? 'bg-green-100 text-green-800' : 
                          'bg-purple-100 text-purple-800'
                        }`}>
                          {activity.type}
                        </span>
                      </div>
                      <div className="flex space-x-1 ml-2 flex-shrink-0">
                        <Link 
                          to={`/${activity.type === 'person' ? 'persoane' : activity.type === 'production' ? 'spectacole' : 'lucrari'}/${activity.id}`}
                          className="p-1 text-gray-400 hover:text-gray-600 border border-gray-300 rounded"
                          title="Vizualizează"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </Link>
                        <button 
                          onClick={() => handleEditItem(activity)}
                          className="p-1 text-yellow-600 hover:text-yellow-800 border border-yellow-300 rounded"
                          title="Editează"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">Nu există conținut în această instituție</p>
              </div>
            )}
          </div>
        </div>        {/* Incomplete Content */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b">
            <div className="flex justify-between items-center">
              <div>
                <h5 className="text-lg font-semibold text-gray-900">Conținut incomplet</h5>
                <small className="text-sm text-gray-500">Necesită completare</small>
              </div>
              <span className="text-sm text-gray-500">
                {incompleteContent.length} {incompleteContent.length === 1 ? 'element' : 'elemente'}
              </span>
            </div>
          </div>          <div className="p-4 h-[600px]">
            {incompleteContent.length > 0 ? (
              <div className="space-y-2 h-full overflow-y-auto">                {incompleteContent.map((item, index) => (
                  <div key={index} className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg p-3 hover:from-yellow-100 hover:to-orange-100 transition-all duration-200">
                    <div className="flex justify-between items-start">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {item.title || item.name || 'Fără titlu'}
                          </p>
                          {item.completion_percentage < 25 && (
                            <span className="inline-flex px-1.5 py-0.5 text-xs bg-red-100 text-red-700 rounded-full font-medium">
                              URGENT
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className={`inline-flex px-2 py-1 text-xs rounded-full font-medium ${
                              item.type === 'persons' ? 'bg-blue-100 text-blue-700' : 
                              item.type === 'productions' ? 'bg-green-100 text-green-700' : 
                              'bg-purple-100 text-purple-700'
                            }`}>
                              {item.type === 'persons' ? 'Persoană' : 
                               item.type === 'productions' ? 'Producție' : 
                               'Lucrare'}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center space-x-1">
                              <div className="w-12 bg-gray-200 rounded-full h-1.5">
                                <div 
                                  className={`h-1.5 rounded-full ${
                                    item.completion_percentage < 25 ? 'bg-red-500' :
                                    item.completion_percentage < 50 ? 'bg-yellow-500' :
                                    item.completion_percentage < 75 ? 'bg-blue-500' : 'bg-green-500'
                                  }`}
                                  style={{width: `${item.completion_percentage || 0}%`}}
                                ></div>
                              </div>
                              <span className="text-xs font-bold text-gray-600">
                                {item.completion_percentage || 0}%
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-1 ml-3 flex-shrink-0">                        <Link 
                          to={`/${item.type === 'persons' ? 'persoane' : item.type === 'productions' ? 'spectacole' : 'lucrari'}/${item.id}`}
                          className="p-1.5 text-gray-500 hover:text-blue-600 border border-gray-300 hover:border-blue-400 rounded transition-colors"
                          title="Vizualizează"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </Link>                        <button 
                          onClick={() => handleEditItem(item)}
                          className="p-1.5 text-yellow-600 hover:text-yellow-800 border border-yellow-300 hover:border-yellow-500 rounded transition-colors"
                          title="Editează și completează"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>            ) : (
              <div className="text-center py-6 bg-green-50 rounded border border-green-200">
                <svg className="w-8 h-8 mx-auto text-green-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <p className="text-green-800 font-medium text-sm mb-1">Excelent!</p>
                <p className="text-green-700 text-xs">Tot conținutul este complet</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Additional Information */}
      <div className="mt-8">
        <div className="bg-gray-50 rounded-lg border p-6">
          <div className="text-center">
            <h6 className="text-base font-semibold text-gray-600 mb-3">Informații pentru editori</h6>
            <p className="text-sm text-gray-600">
              Ca editor, puteți gestiona conținutul din instituția dumneavoastră ({getUserInstitutionName()}) 
              și conținutul pe care l-ați creat personal. Pentru suport tehnic sau întrebări, 
              contactați administratorul platformei.
            </p>
          </div>
        </div>
      </div>

      {/* Modal Forms */}
      <Modal 
        open={showPersonForm} 
        onClose={handleCloseForm} 
        title={editMode ? "Editează Persoana" : "Adaugă Persoană Nouă"}
        maxWidth="max-w-4xl"
      >
        <PersonForm 
          editMode={editMode}
          initialData={editingItem}
          onSubmit={(data) => {
            // Handle form submission
            console.log('Person form submitted:', data);
            handleFormSuccess();
          }}
          onCancel={handleCloseForm}
          buttonText={editMode ? "Actualizează Persoana" : "Adaugă Persoană"}
        />
      </Modal>

      <Modal 
        open={showProductionForm} 
        onClose={handleCloseForm} 
        title={editMode ? "Editează Producția" : "Adaugă Producție Nouă"}
        maxWidth="max-w-4xl"
      >
        <ProductionForm 
          editMode={editMode}
          initialData={editingItem}
          onSubmit={(data) => {
            // Handle form submission
            console.log('Production form submitted:', data);
            handleFormSuccess();
          }}
          onCancel={handleCloseForm}
          buttonText={editMode ? "Actualizează Producția" : "Adaugă Producție"}
        />
      </Modal>

      <Modal 
        open={showWorkForm} 
        onClose={handleCloseForm} 
        title={editMode ? "Editează Lucrarea" : "Adaugă Lucrare Nouă"}
        maxWidth="max-w-4xl"
      >
        <WorkForm 
          editMode={editMode}
          initialData={editingItem}
          onSubmit={(data) => {
            // Handle form submission
            console.log('Work form submitted:', data);
            handleFormSuccess();
          }}
          onCancel={handleCloseForm}
          buttonText={editMode ? "Actualizează Lucrarea" : "Adaugă Lucrare"}
        />
      </Modal>
    </div>
  );
};

export default EditorDashboard;
