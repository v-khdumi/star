import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert } from '../../components/common';
import apiClient from '../../services/apiClient';

const VocabularyManagement = () => {
  const { isAdmin } = useAuth();
  const [vocabularyItems, setVocabularyItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);  const [itemToDelete, setItemToDelete] = useState(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(20);
  
  // Form state for editing
  const [editForm, setEditForm] = useState({
    requested_value: '',
    description: ''
  });
  // Available categories for filtering
  const categories = [
    { value: 'all', label: 'Toate categoriile' },
    { value: 'work_genre', label: 'Genuri lucrări' },
    { value: 'work_category', label: 'Categorii lucrări' },
    { value: 'work_language', label: 'Limbi lucrări' },
    { value: 'production_genre', label: 'Genuri spectacole' },
    { value: 'production_production_type', label: 'Tipuri spectacole' },
    { value: 'production_language', label: 'Limbi spectacole' },
    { value: 'person_profession', label: 'Profesii persoane' },
    { value: 'person_qualification', label: 'Calificări persoane' },
    { value: 'person_country', label: 'Țări/Naționalități' },
    { value: 'institution_type', label: 'Tipuri instituții' },
    { value: 'location_city', label: 'Orașe' }
  ];
  // Fetch vocabulary items
  const fetchVocabularyItems = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') {
        params.append('category', selectedCategory);
      }
      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim());
      }
      params.append('page', page.toString());
      params.append('limit', itemsPerPage.toString());
      
      const response = await apiClient.get(`/admin/vocabulary-items?${params.toString()}`);
      
      if (response?.data?.success) {
        setVocabularyItems(response.data.data || []);
        // Update pagination state
        const pagination = response.data.pagination || {};
        setCurrentPage(pagination.page || 1);
        setTotalPages(pagination.pages || 1);
        setTotalItems(pagination.total || 0);
      } else {
        setError('Nu s-au putut încărca elementele de vocabular');
      }
    } catch (error) {
      console.error('Error fetching vocabulary items:', error);
      setError('Eroare la încărcarea elementelor de vocabular');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchTerm, itemsPerPage]);  useEffect(() => {
    setCurrentPage(1); // Reset to first page when filters change
    fetchVocabularyItems(1);
  }, [selectedCategory, searchTerm, fetchVocabularyItems]);

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    fetchVocabularyItems(page);
  };

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  // Handle edit item
  const handleEditItem = (item) => {
    setEditingItem(item);
    setEditForm({
      requested_value: item.requested_value || item.value || '',
      description: item.description || ''
    });
    setShowEditModal(true);
  };  // Handle save edit
  const handleSaveEdit = async () => {
    try {
      const response = await apiClient.put(`/admin/vocabulary-items/${editingItem.id}`, editForm);
      
      if (response?.data?.success) {
        setSuccess('Element actualizat cu succes');
        setShowEditModal(false);
        setEditingItem(null);
        setEditForm({ requested_value: '', description: '' });
        
        // Update the local item in vocabularyItems to preserve all original data
        setVocabularyItems(prevItems => 
          prevItems.map(item => 
            item.id === editingItem.id 
              ? { 
                  ...item, // Keep ALL original item data first
                  // Only update the fields that can actually change
                  requested_value: response.data.data.requested_value || editForm.requested_value,
                  value: response.data.data.value || response.data.data.requested_value || editForm.requested_value,
                  display_name: response.data.data.display_name || response.data.data.requested_value || editForm.requested_value,
                  description: response.data.data.description || editForm.description,
                  updated_at: response.data.data.updated_at || new Date().toISOString(),
                  // Explicitly preserve critical fields that should NEVER change during edit
                  category: item.category, // Category should never change
                  id: item.id, // ID should never change
                  status: item.status, // Status should not change during edit
                  created_at: item.created_at, // Creation date should not change
                  editable: item.editable, // Editable status should not change
                  source: item.source // Source should not change
                }
              : item
          )
        );
        
        // Also refresh the data in the background to sync with server
        setTimeout(() => {
          fetchVocabularyItems(currentPage);
        }, 1000);
      } else {
        setError(response?.data?.error || 'Eroare la actualizarea elementului');
      }
    } catch (error) {
      console.error('Error updating vocabulary item:', error);
      setError('Eroare la actualizarea elementului');
    }
  };

  // Handle delete item
  const handleDeleteItem = (item) => {
    setItemToDelete(item);
    setShowDeleteModal(true);
  };
  // Confirm delete
  const confirmDelete = async () => {
    try {
      const response = await apiClient.delete(`/admin/vocabulary-items/${itemToDelete.id}`);
      
      if (response?.data?.success) {
        setSuccess('Element șters cu succes');
        setShowDeleteModal(false);
        setItemToDelete(null);
        await fetchVocabularyItems(currentPage);
      } else {
        setError(response?.data?.error || 'Eroare la ștergerea elementului');
      }
    } catch (error) {
      console.error('Error deleting vocabulary item:', error);
      setError('Eroare la ștergerea elementului');
    }
  };

  // Get category label
  const getCategoryLabel = (category) => {
    const categoryObj = categories.find(cat => cat.value === category);
    return categoryObj ? categoryObj.label : category;
  };

  // Get status badge class
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <AdminLayout title="Gestionare vocabular">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Gestionare vocabular"
      subtitle="Administrează termenii din vocabularul aplicației"
      headerActions={
        <StandardButton
          variant="primary"
          onClick={() => window.location.href = '/admin/notifications'}
        >
          <i className="fas fa-bell mr-2"></i>
          Vezi cereri noi
        </StandardButton>
      }
    >
      <div className="space-y-6">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}

        {/* Filters */}
        <StandardCard>
          <div className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Categorie
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {categories.map(category => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Caută
                </label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Caută în vocabular..."
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </StandardCard>        {/* Results Summary */}
        {totalItems > 0 && (
          <div className="text-sm text-gray-600 mb-4">
            Afișezi {vocabularyItems.length} din {totalItems} rezultate 
            {selectedCategory !== 'all' && ` pentru categoria "${getCategoryLabel(selectedCategory)}"`}
            {searchTerm && ` care conțin "${searchTerm}"`}
          </div>
        )}

        {/* Vocabulary Items Table */}
        <StandardCard>
          <div className="overflow-hidden">
            {vocabularyItems.length === 0 ? (
              <div className="text-center py-12">
                <i className="fas fa-tags text-gray-400 text-4xl mb-4"></i>
                <p className="text-gray-500">Nu există elemente de vocabular pentru filtrele selectate</p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-0 w-1/4">
                          Termen
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-0 w-1/6">
                          Categorie
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-0 w-1/8">
                          Sursă
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-0 w-1/8">
                          Status
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-0 w-1/6">
                          Adăugat la
                        </th>
                        <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider min-w-0 w-1/8">
                          Acțiuni
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {vocabularyItems.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-3 py-4 min-w-0 w-1/4">
                            <div className="text-sm font-medium text-gray-900 truncate" title={item.requested_value || item.value}>
                              {item.requested_value || item.value}
                            </div>
                            {item.description && (
                              <div className="text-sm text-gray-500 mt-1 truncate" title={item.description}>
                                {item.description}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-4 min-w-0 w-1/6">
                            <div className="text-sm text-gray-900 truncate" title={getCategoryLabel(item.category)}>
                              {getCategoryLabel(item.category)}
                            </div>
                          </td>
                          <td className="px-3 py-4 min-w-0 w-1/8">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              item.editable === false ? 'bg-gray-100 text-gray-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {item.editable === false ? 'Sistem' : 'Cerere'}
                            </span>
                          </td>
                          <td className="px-3 py-4 min-w-0 w-1/8">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeClass(item.status)}`}>
                              {item.status === 'approved' && 'Aprobat'}
                              {item.status === 'pending' && 'Așteptare'}
                              {item.status === 'rejected' && 'Respins'}
                            </span>
                          </td>
                          <td className="px-3 py-4 min-w-0 w-1/6 text-sm text-gray-500">
                            {new Date(item.created_at).toLocaleDateString('ro-RO')}
                          </td>
                          <td className="px-3 py-4 min-w-0 w-1/8 text-right text-sm font-medium">
                            <div className="flex justify-end space-x-1">
                              {item.editable !== false && (
                                <>
                                  <button
                                    onClick={() => handleEditItem(item)}
                                    className="text-indigo-600 hover:text-indigo-900 p-1 rounded"
                                    title="Editează"
                                  >
                                    <i className="fas fa-edit text-sm"></i>
                                  </button>
                                  <button
                                    onClick={() => handleDeleteItem(item)}
                                    className="text-red-600 hover:text-red-900 p-1 rounded"
                                    title="Șterge"
                                  >
                                    <i className="fas fa-trash text-sm"></i>
                                  </button>
                                </>
                              )}
                              {item.editable === false && (
                                <span className="text-gray-400 text-xs">
                                  <i className="fas fa-lock"></i>
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="lg:hidden space-y-4 p-4">
                  {vocabularyItems.map((item) => (
                    <div key={item.id} className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-sm font-medium text-gray-900 flex-1">
                          {item.requested_value || item.value}
                        </h4>
                        {item.editable !== false && (
                          <div className="flex space-x-2 ml-2">
                            <button
                              onClick={() => handleEditItem(item)}
                              className="text-indigo-600 hover:text-indigo-900 p-1"
                              title="Editează"
                            >
                              <i className="fas fa-edit text-sm"></i>
                            </button>
                            <button
                              onClick={() => handleDeleteItem(item)}
                              className="text-red-600 hover:text-red-900 p-1"
                              title="Șterge"
                            >
                              <i className="fas fa-trash text-sm"></i>
                            </button>
                          </div>
                        )}
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="font-medium text-gray-600">Categorie:</span>
                          <span className="ml-2 text-gray-900">{getCategoryLabel(item.category)}</span>
                        </div>
                        
                        <div className="flex flex-wrap gap-2">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            item.editable === false ? 'bg-gray-100 text-gray-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {item.editable === false ? 'Sistem' : 'Cerere'}
                          </span>
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeClass(item.status)}`}>
                            {item.status === 'approved' && 'Aprobat'}
                            {item.status === 'pending' && 'Așteptare'}
                            {item.status === 'rejected' && 'Respins'}
                          </span>
                        </div>
                        
                        {item.description && (
                          <div>
                            <span className="font-medium text-gray-600">Descriere:</span>
                            <p className="ml-2 text-gray-900 text-sm">{item.description}</p>
                          </div>
                        )}
                        
                        <div>
                          <span className="font-medium text-gray-600">Adăugat:</span>
                          <span className="ml-2 text-gray-500">{new Date(item.created_at).toLocaleDateString('ro-RO')}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 sm:px-6">
              <div className="flex items-center justify-between">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Precedenta
                  </button>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Următoarea
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Afișezi{' '}
                      <span className="font-medium">{((currentPage - 1) * itemsPerPage) + 1}</span>
                      {' '}-{' '}
                      <span className="font-medium">
                        {Math.min(currentPage * itemsPerPage, totalItems)}
                      </span>
                      {' '}din{' '}
                      <span className="font-medium">{totalItems}</span>
                      {' '}rezultate
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <i className="fas fa-chevron-left"></i>
                      </button>
                      
                      {/* Page numbers */}
                      {[...Array(Math.min(totalPages, 7))].map((_, idx) => {
                        let pageNumber;
                        if (totalPages <= 7) {
                          pageNumber = idx + 1;
                        } else if (currentPage <= 4) {
                          pageNumber = idx + 1;
                        } else if (currentPage >= totalPages - 3) {
                          pageNumber = totalPages - 6 + idx;
                        } else {
                          pageNumber = currentPage - 3 + idx;
                        }
                        
                        return (
                          <button
                            key={pageNumber}
                            onClick={() => handlePageChange(pageNumber)}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              currentPage === pageNumber
                                ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600'
                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {pageNumber}
                          </button>
                        );
                      })}
                      
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <i className="fas fa-chevron-right"></i>
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            </div>
          )}
        </StandardCard>
      </div>

      {/* Edit Modal */}
      {showEditModal && editingItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Editează termenul
                </h3>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Termen *
                  </label>
                  <input
                    type="text"
                    value={editForm.requested_value}
                    onChange={(e) => setEditForm({ ...editForm, requested_value: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descriere
                  </label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Anulează
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editForm.requested_value.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Salvează
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && itemToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mr-3">
                  <i className="fas fa-exclamation-triangle text-red-600"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Confirmă ștergerea
                </h3>
              </div>

              <p className="text-sm text-gray-600 mb-6">
                Ești sigur că vrei să ștergi termenul "{itemToDelete.requested_value || itemToDelete.value}"? 
                Această acțiune nu poate fi anulată.
              </p>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Anulează
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Șterge
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default VocabularyManagement;
