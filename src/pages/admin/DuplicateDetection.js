import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/common/AdminLayout';
import { 
  getDuplicatePersons, 
  getDuplicateProductions, 
  getDuplicateWorks, 
  getDuplicateInstitutions, 
  getDuplicateSummary,
  deleteDuplicatePerson,
  deleteDuplicateProduction,
  deleteDuplicateWork,
  deleteDuplicateInstitution
} from '../../services/adminApi';

const DuplicateDetection = () => {
  const [activeTab, setActiveTab] = useState('summary');
  const [duplicates, setDuplicates] = useState({
    persons: [],
    productions: [],
    works: [],
    institutions: []
  });
  const [summary, setSummary] = useState(null);  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);

  // Load summary on component mount
  useEffect(() => {
    loadSummary();
  }, []);

  // Load specific duplicates when tab changes
  useEffect(() => {
    if (activeTab !== 'summary') {
      loadDuplicates(activeTab);
    }
  }, [activeTab]);

  const loadSummary = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getDuplicateSummary();
      setSummary(response.data);
    } catch (error) {
      console.error('Error loading duplicate summary:', error);
      setError('Eroare la încărcarea sumarul duplicatelor: ' + error.message);
    } finally {
      setLoading(false);
    }
  };
  const loadDuplicates = async (entityType) => {
    try {
      setLoading(true);
      setError(null);
      
      let response;
      switch (entityType) {
        case 'persons':
          response = await getDuplicatePersons();
          break;
        case 'productions':
          response = await getDuplicateProductions();
          break;
        case 'works':
          response = await getDuplicateWorks();
          break;
        case 'institutions':
          response = await getDuplicateInstitutions();
          break;
        default:
          throw new Error('Tip de entitate necunoscut');
      }
      
      setDuplicates(prev => ({
        ...prev,
        [entityType]: response.data
      }));
    } catch (error) {
      console.error(`Error loading ${entityType} duplicates:`, error);
      setError(`Eroare la încărcarea duplicatelor pentru ${entityType}: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  const handleDeleteItem = async (entityType, itemId, duplicateGroupIndex) => {
    if (!window.confirm('Ești sigur că vrei să ștergi această înregistrare? Această acțiune este ireversibilă.')) {
      return;
    }

    try {
      setDeletingItem(`${entityType}-${itemId}`);
      
      // Call appropriate delete API based on entity type
      let deleteResponse;
      switch (entityType) {
        case 'persons':
          deleteResponse = await deleteDuplicatePerson(itemId);
          break;
        case 'productions':
          deleteResponse = await deleteDuplicateProduction(itemId);
          break;
        case 'works':
          deleteResponse = await deleteDuplicateWork(itemId);
          break;
        case 'institutions':
          deleteResponse = await deleteDuplicateInstitution(itemId);
          break;
        default:
          throw new Error(`Unknown entity type: ${entityType}`);
      }

      if (!deleteResponse.success) {
        throw new Error(deleteResponse.error || 'Failed to delete item');
      }

      // Remove the item from the local state
      setDuplicates(prev => {
        const updatedList = [...prev[entityType]];
        const group = updatedList[duplicateGroupIndex];
        
        if (group && group.entities) {
          group.entities = group.entities.filter(entity => entity.id !== itemId);
          
          // If only one item remains in the group, remove the entire group
          if (group.entities.length <= 1) {
            updatedList.splice(duplicateGroupIndex, 1);
          }
        }
        
        return {
          ...prev,
          [entityType]: updatedList
        };
      });

      // Show success message
      alert(deleteResponse.message || 'Item deleted successfully');
      
      // Refresh summary to update counts
      loadSummary();

    } catch (error) {
      console.error('Error deleting item:', error);
      setError(`Eroare la ștergerea înregistrării: ${error.message}`);
    } finally {
      setDeletingItem(null);
    }
  };
  const getPriorityBadge = (duplicateGroup) => {
    // Extract priority from recommendations array
    const priority = duplicateGroup.recommendations && duplicateGroup.recommendations.length > 0 
      ? duplicateGroup.recommendations[0].priority 
      : 'low';
      
    const colors = {
      high: 'bg-red-100 text-red-800 border-red-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      low: 'bg-blue-100 text-blue-800 border-blue-200'
    };
    
    const labels = {
      high: 'Prioritate Înaltă',
      medium: 'Prioritate Medie',
      low: 'Prioritate Scăzută'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[priority] || colors.low}`}>
        {labels[priority] || priority}
      </span>
    );
  };
  const renderSummaryTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {summary && Object.entries(summary).map(([entityType, data]) => (
          <div key={entityType} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 capitalize">
                  {entityType === 'persons' ? 'Persoane' : 
                   entityType === 'productions' ? 'Spectacole' :
                   entityType === 'works' ? 'Lucrări' : 'Instituții'}
                </h3>
                <p className="text-2xl sm:text-3xl font-bold text-purple-600 mt-2">
                  {data.total || 0}
                </p>
                <p className="text-xs sm:text-sm text-gray-500">
                  grupuri de duplicate
                </p>
              </div>
              <div className="text-right">
                <div className="space-y-1">
                  <div className="text-xs text-red-600">
                    Înaltă: {data.high_priority || 0}
                  </div>
                  <div className="text-xs text-yellow-600">
                    Medie: {data.medium_priority || 0}
                  </div>
                  <div className="text-xs text-blue-600">
                    Scăzută: {data.low_priority || 0}
                  </div>
                </div>
              </div>
            </div>            <button
              onClick={() => setActiveTab(entityType)}
              className="mt-4 w-full bg-purple-600 hover:bg-purple-700 text-white px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              <span className="hidden sm:inline">Vezi Detalii</span>
              <span className="sm:hidden">Detalii</span>
            </button>
          </div>
        ))}
      </div>
      
      {summary && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-blue-900 mb-4">
            <i className="fas fa-info-circle mr-2"></i>
            Despre Detecția Duplicatelor
          </h3>
          <div className="space-y-3 text-sm text-blue-800">
            <p>
              <strong>Prioritate Înaltă:</strong> Duplicate care ar trebui unificate imediat - similitudine foarte mare
            </p>
            <p>
              <strong>Prioritate Medie:</strong> Duplicate care necesită verificare manuală - similitudine moderată  
            </p>
            <p>
              <strong>Prioritate Scăzută:</strong> Potențiale duplicate care necesită investigare - similitudine redusă
            </p>
          </div>
        </div>
      )}
    </div>
  );

  const renderDuplicatesList = (entityType) => {
    const duplicatesList = duplicates[entityType] || [];
    
    if (duplicatesList.length === 0) {
      return (
        <div className="text-center py-12">
          <i className="fas fa-check-circle text-green-500 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Nu s-au găsit duplicate
          </h3>
          <p className="text-gray-500">
            Toate înregistrările pentru această entitate par să fie unice.
          </p>
        </div>
      );
    }    return (
      <div className="space-y-4">
        {duplicatesList.map((duplicateGroup, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  Grup Duplicate #{index + 1}
                </h3>
                {getPriorityBadge(duplicateGroup)}
              </div>              <div className="text-xs sm:text-sm text-gray-500">
                Similitudine: {Math.round((duplicateGroup.similarity_score / 10) * 100)}%
              </div>
            </div>
              {duplicateGroup.recommendations && duplicateGroup.recommendations.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4 mb-4">
                <h4 className="font-medium text-yellow-800 mb-2">
                  <i className="fas fa-lightbulb mr-2"></i>
                  Recomandări:
                </h4>                <div className="space-y-2">
                  {(duplicateGroup.recommendations || []).map((rec, recIndex) => (
                    <div key={recIndex} className="text-yellow-700 text-sm">
                      <div className="font-medium">{rec.message}</div>
                      <div className="text-xs mt-1">{rec.action}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(duplicateGroup.entities || []).map((item, itemIndex) => (
                <div key={itemIndex} className="border border-gray-200 rounded-lg p-3 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 gap-1">
                    <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                      {item.name || item.title || `${item.first_name} ${item.last_name}` || 'Necunoscut'}
                    </h4>
                    <span className="text-xs text-gray-500">ID: {item.id}</span>
                  </div>
                    <div className="space-y-2 text-sm text-gray-600">
                    {entityType === 'persons' && (
                      <>
                        {item.dates && <div>Date: {item.dates}</div>}
                        {item.profession && <div>Profesie: {item.profession}</div>}
                        {item.country && <div>Țară: {item.country}</div>}
                        {item.biography && <div>Biografie: {item.biography}</div>}
                      </>
                    )}
                    
                    {entityType === 'productions' && (
                      <>
                        {item.premiere_date && <div>Premiera: {item.premiere_date}</div>}
                        {item.institution && <div>Instituție: {item.institution}</div>}
                        {item.director && <div>Regizor: {item.director}</div>}
                        {item.description && <div>Descriere: {item.description}</div>}
                      </>
                    )}
                    
                    {entityType === 'works' && (
                      <>
                        {item.original_title && <div>Titlu original: {item.original_title}</div>}
                        {item.year && <div>An: {item.year}</div>}
                        {item.genre && <div>Gen: {item.genre}</div>}
                        {item.author && <div>Autor: {item.author}</div>}
                      </>
                    )}
                    
                    {entityType === 'institutions' && (
                      <>
                        {item.city && <div>Oraș: {item.city}</div>}
                        {item.address && <div>Adresă: {item.address}</div>}
                        {item.email && <div>Email: {item.email}</div>}
                      </>
                    )}
                  </div>                  <div className="mt-3 pt-3 border-t border-gray-200 flex flex-col sm:flex-row gap-2 sm:justify-between sm:items-center">                    <button 
                      type="button"
                      className="text-purple-600 hover:text-purple-800 text-sm font-medium w-full sm:w-auto"
                    >
                      <i className="fas fa-eye mr-1"></i>
                      <span className="hidden sm:inline">Vezi Detalii</span>
                      <span className="sm:hidden">Detalii</span>
                    </button><button 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDeleteItem(entityType, item.id, index);
                      }}
                      disabled={deletingItem === `${entityType}-${item.id}`}
                      type="button"
                      className="text-red-600 hover:text-red-800 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
                    >
                      <i className={`fas ${deletingItem === `${entityType}-${item.id}` ? 'fa-spinner fa-spin' : 'fa-trash'} mr-1`}></i>
                      {deletingItem === `${entityType}-${item.id}` ? 'Se șterge...' : 'Șterge'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const tabs = [
    { key: 'summary', label: 'Sumar', icon: 'fas fa-chart-pie' },
    { key: 'persons', label: 'Persoane', icon: 'fas fa-users' },
    { key: 'productions', label: 'Spectacole', icon: 'fas fa-theater-masks' },
    { key: 'works', label: 'Lucrări', icon: 'fas fa-book' },
    { key: 'institutions', label: 'Instituții', icon: 'fas fa-building' }
  ];
  return (
    <AdminLayout
      title="Detecția Duplicatelor"
      subtitle="Identifică și gestionează înregistrările duplicate din sistem"
    >
      <div className="space-y-6">        {/* Refresh Button */}
        <div className="flex justify-end">
          <button
            onClick={() => activeTab === 'summary' ? loadSummary() : loadDuplicates(activeTab)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-3 sm:px-4 py-2 rounded-md font-medium flex items-center text-sm sm:text-base"
            disabled={loading}
          >
            <i className={`fas fa-sync-alt mr-2 ${loading ? 'animate-spin' : ''}`}></i>
            <span className="hidden sm:inline">Reîncarcă</span>
            <span className="sm:hidden">Sync</span>
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start">
              <i className="fas fa-exclamation-triangle text-red-500 mt-1 mr-3"></i>
              <div>
                <h3 className="font-medium text-red-800">Eroare</h3>
                <p className="text-red-700 text-sm mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}        {/* Tab Navigation */}
        <div className="border-b border-gray-200">
          {/* Mobile: Dropdown */}
          <div className="md:hidden mb-4">
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              {tabs.map((tab) => (
                <option key={tab.key} value={tab.key}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>
          
          {/* Desktop: Tab Navigation */}
          <nav className="-mb-px hidden md:flex space-x-4 lg:space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center ${
                  activeTab === tab.key
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <i className={`${tab.icon} mr-2`}></i>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            <span className="ml-3 text-gray-600">Se încarcă...</span>
          </div>
        )}

        {/* Tab Content */}
        {!loading && (
          <div>
            {activeTab === 'summary' ? renderSummaryTab() : renderDuplicatesList(activeTab)}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default DuplicateDetection;
