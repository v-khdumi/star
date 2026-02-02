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
      console.log('🔍 [EditorDashboard] Loading incomplete content...');
        const incompleteData = [];
      
      // Load incomplete data for each content type with detailed logging
      // Note: 'works' removed because __work table doesn't exist in database
      const contentTypes = ['persons', 'productions'];
      
      for (const type of contentTypes) {
        try {
          console.log(`🔍 [EditorDashboard] Fetching incomplete ${type}...`);
          const response = await editorApi.getIncompleteContent(type, 50); // Increase limit for testing
          
          console.log(`📊 [EditorDashboard] Response for ${type}:`, response);
          
          if (response.success && response.data && Array.isArray(response.data)) {
            console.log(`✅ [EditorDashboard] Found ${response.data.length} incomplete ${type}`);
            // Add type field to each item for proper categorization
            const enrichedData = response.data.map(item => ({
              ...item,
              type: type,
              content_type: type === 'persons' ? 'Persoană' : 
                           type === 'productions' ? 'Producție' : 'Lucrare'
            }));
            incompleteData.push(...enrichedData);
          } else {
            console.warn(`⚠️ [EditorDashboard] No data or invalid response for ${type}:`, response);
          }
        } catch (err) {
          console.error(`❌ [EditorDashboard] Error loading incomplete ${type}:`, err);
        }
      }

      console.log(`📊 [EditorDashboard] Total incomplete content items: ${incompleteData.length}`);
      console.log(`📊 [EditorDashboard] Incomplete content data:`, incompleteData);
      
      setIncompleteContent(incompleteData);
      
      // Also try to get comprehensive stats for better debugging
      try {
        console.log('🔍 [EditorDashboard] Fetching comprehensive incomplete stats...');
        const statsResponse = await editorApi.getIncompleteContentStats();
        console.log('📊 [EditorDashboard] Comprehensive stats response:', statsResponse);
        
        if (statsResponse.success && statsResponse.data) {
          console.log('📊 [EditorDashboard] Breakdown stats:', statsResponse.data.breakdown);
          console.log('📊 [EditorDashboard] Overall stats:', statsResponse.data.overall);
          
          // If we have stats but no individual items, there might be a query issue
          const totalIncomplete = statsResponse.data.overall.incomplete || 0;
          if (totalIncomplete > 0 && incompleteData.length === 0) {
            console.warn('⚠️ [EditorDashboard] Stats show incomplete content but no individual items found!');
            console.warn('⚠️ [EditorDashboard] This suggests a query or permissions issue.');
          }
        }
      } catch (statsError) {
        console.error('❌ [EditorDashboard] Error fetching comprehensive stats:', statsError);
      }

    } catch (error) {
      console.error('❌ [EditorDashboard] Error loading incomplete content:', error);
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
      {/* Header - Aligned to Left */}
      <div className="mb-6 flex justify-start">
        <div className="flex items-center">
          <div className="bg-blue-100 p-3 rounded-lg mr-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <div className="text-left">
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
      )}      {/* Institution Statistics - Compact & Modern */}
      {institutionStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Persoane Card - Compact */}
          <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 p-4">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-blue-100 to-blue-200 p-3 rounded-lg shadow-sm">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-xs text-gray-500 mb-0.5">Persoane</p>
                <h3 className="text-2xl font-bold text-gray-900">{institutionStats.content?.persons || 0}</h3>
              </div>
              <Link 
                to="/persoane" 
                className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors shadow-sm group"
                title="Vezi toate"
              >
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Spectacole Card - Compact */}
          <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 p-4">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-green-100 to-green-200 p-3 rounded-lg shadow-sm">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-xs text-gray-500 mb-0.5">Spectacole</p>
                <h3 className="text-2xl font-bold text-gray-900">{institutionStats.content?.productions || 0}</h3>
              </div>
              <Link 
                to="/spectacole" 
                className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors shadow-sm group"
                title="Vezi toate"
              >
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Lucrări Card - Compact */}
          <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 p-4">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-3 rounded-lg shadow-sm">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-xs text-gray-500 mb-0.5">Lucrări</p>
                <h3 className="text-2xl font-bold text-gray-900">{institutionStats.content?.works || 0}</h3>
              </div>
              <Link 
                to="/lucrari" 
                className="p-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors shadow-sm group"
                title="Vezi toate"
              >
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      )}{/* Content Areas - Mobile Responsive */}
      <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-6 lg:gap-6">        {/* Quick Actions */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
          <div className="px-4 py-2.5 border-b">
            <div className="flex justify-between items-center">
              <div>
                <h5 className="text-base font-semibold text-gray-900">Acțiuni rapide</h5>
                <small className="text-xs text-gray-500">Gestionare conținut</small>
              </div>            </div>
          </div>          <div className="p-4 h-[600px] overflow-y-auto">
            <div className="space-y-2">
              {/* Modern Premium Add Buttons - Navigate to Forms */}
              <Link
              to="/persoane/nou"
              className="group relative w-full px-3 py-2 bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-600 hover:via-blue-700 hover:to-blue-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-start text-sm font-medium overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <svg className="w-4 h-4 mr-2 relative z-10 group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span className="relative z-10">Adaugă Persoană</span>
            </Link>
            
            <Link 
              to="/spectacole/nou"
              className="group relative w-full px-3 py-2 bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white rounded-lg hover:from-green-600 hover:via-green-700 hover:to-green-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-start text-sm font-medium overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <svg className="w-4 h-4 mr-2 relative z-10 group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span className="relative z-10">Adaugă Producție</span>
            </Link>
            
            <Link 
              to="/lucrari/nou"
              className="group relative w-full px-3 py-2 bg-gradient-to-br from-purple-500 via-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-600 hover:via-purple-700 hover:to-purple-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-start text-sm font-medium overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <svg className="w-4 h-4 mr-2 relative z-10 group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span className="relative z-10">Adaugă Lucrare</span>
            </Link>
            
            <div className="my-3 border-t border-gray-200"></div>
            
            {/* Modern Premium View All Links - Enhanced Shadows */}
            <Link 
              to="/persoane" 
              className="group w-full px-3 py-2 bg-white text-gray-700 rounded-lg hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-100 hover:text-blue-700 transition-all duration-300 flex items-center justify-start text-sm font-medium shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              <svg className="w-4 h-4 mr-2 text-gray-500 group-hover:text-blue-600 group-hover:scale-110 transition-all duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span>Vezi toate persoanele</span>
            </Link>
            
            <Link 
              to="/spectacole" 
              className="group w-full px-3 py-2 bg-white text-gray-700 rounded-lg hover:bg-gradient-to-r hover:from-green-50 hover:to-green-100 hover:text-green-700 transition-all duration-300 flex items-center justify-start text-sm font-medium shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              <svg className="w-4 h-4 mr-2 text-gray-500 group-hover:text-green-600 group-hover:scale-110 transition-all duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
              </svg>
              <span>Vezi toate producțiile</span>
            </Link>
            
            <Link 
              to="/lucrari" 
              className="group w-full px-3 py-2 bg-white text-gray-700 rounded-lg hover:bg-gradient-to-r hover:from-purple-50 hover:to-purple-100 hover:text-purple-700 transition-all duration-300 flex items-center justify-start text-sm font-medium shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              <svg className="w-4 h-4 mr-2 text-gray-500 group-hover:text-purple-600 group-hover:scale-110 transition-all duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span>Vezi toate lucrările</span>
            </Link>
            </div>
          </div>
        </div>
        <div className="lg:col-span-3 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
          <div className="px-4 py-2.5 border-b">
            <div className="flex justify-between items-center">
              <div>
                <h5 className="text-base font-semibold text-gray-900">Conținut instituție</h5>
                <small className="text-xs text-gray-500">Tot conținutul din instituție</small>
              </div>
              <span className="text-sm text-gray-500">
                {filteredContent.length} {filteredContent.length === 1 ? 'element' : 'elemente'}
              </span>
            </div>
          </div>          
          {/* Search and Filter Controls - COMPACT */}
          <div className="px-4 py-2 bg-gray-50 border-b">
            <div className="space-y-2">
              {/* Search Input */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Caută în conținut..."
                  className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm"
                />
                <svg className="w-4 h-4 text-gray-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              
              {/* Filter and Sort Controls */}
              <div className="flex flex-wrap gap-1.5">
                {/* Content Type Filter */}
                <select
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value)}
                  className="px-2.5 py-1 text-xs border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm bg-white"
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
                  className="px-2.5 py-1 text-xs border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm bg-white"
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
                  className="px-2.5 py-1 text-xs border border-gray-300 rounded-md hover:bg-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm bg-white"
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
                    className="px-2.5 py-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-md transition-colors shadow-sm"
                  >
                    ✕ Reset
                  </button>
                )}
              </div>
            </div>          </div>
          
          <div className="p-4 h-[600px]">
            {filteredContent.length > 0 ? (
              <div className="space-y-3 h-full overflow-y-auto">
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
                ))}              </div>
            ) : (
              <div className="text-center py-6 bg-gray-50 rounded">
                <p className="text-gray-500 text-sm">Nu există conținut în această instituție</p>
              </div>
            )}
          </div>
        </div>{/* Incomplete Content */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
          <div className="px-4 py-2.5 border-b">
            <div className="flex justify-between items-center">
              <div>
                <h5 className="text-base font-semibold text-gray-900">Conținut incomplet</h5>
                <small className="text-xs text-gray-500">Necesită completare</small>
              </div>
              <span className="text-sm text-gray-500">
                {incompleteContent.length} {incompleteContent.length === 1 ? 'element' : 'elemente'}
              </span>
            </div>
          </div><div className="p-4 h-[600px]">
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
      </div>      {/* Additional Information */}
      <div className="mt-8">
        <div className="bg-gray-50 rounded-lg shadow-md p-6">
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
