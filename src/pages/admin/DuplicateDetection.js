import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  deleteDuplicateInstitution,
  getOrphanProductionsWithoutInstitutions,
  getOrphanProductionsIsolated,
  getOrphanWorksWithoutProductions,
  getOrphanItemsSummary
} from '../../services/adminApi';

const DuplicateDetection = () => {  
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('summary');
  const [duplicates, setDuplicates] = useState({
    persons: [],
    productions: [],
    works: [],
    institutions: []
  });
  const [orphans, setOrphans] = useState({
    productionsWithoutInstitutions: [],
    productionsIsolated: [],
    worksWithoutProductions: []
  });
  const [summary, setSummary] = useState(null);
  const [orphanSummary, setOrphanSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);

  // Load summary on component mount
  useEffect(() => {
    loadSummary();
    loadOrphanSummary();
  }, []);  // Load specific duplicates when tab changes
  useEffect(() => {
    console.log('🔄 Tab changed to:', activeTab);
    if (activeTab.startsWith('orphan-')) {
      console.log('📂 Loading orphan data for tab:', activeTab);
      loadOrphans(activeTab);
    } else if (activeTab !== 'summary' && activeTab !== 'orphans') {
      console.log('📂 Loading duplicates for tab:', activeTab);
      loadDuplicates(activeTab);
    }
  }, [activeTab]);
  const loadSummary = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getDuplicateSummary();
      
      // 🔍 DEBUGGING: Log the exact summary data being set
      console.log('🔍 DUPLICATE SUMMARY Response:', response.data);
      console.log('🔍 DUPLICATE SUMMARY Keys:', response.data ? Object.keys(response.data) : 'null');
      
      // Log each entity type and its data separately
      if (response.data) {
        Object.entries(response.data).forEach(([entityType, data]) => {
          console.log(`🔍 SUMMARY ${entityType}:`, data);
          console.log(`🔍 SUMMARY ${entityType} total:`, data?.total);
        });
      }
      
      setSummary(response.data);
    } catch (error) {
      console.error('Error loading duplicate summary:', error);
      setError('Eroare la încărcarea sumarul duplicatelor: ' + error.message);
    } finally {
      setLoading(false);
    }
  };
  const loadOrphanSummary = async () => {    try {
      setLoading(true);
      setError(null);
      const response = await getOrphanItemsSummary();      console.log('🔍 Orphan Summary Response:', response.data);
      console.log('🔍 Orphan Summary Keys:', response.data ? Object.keys(response.data) : 'null');
      
      // Validate and clean orphan data before setting state - EXTRA STRICT
      if (response.data) {
        const validOrphanTypes = ['productions_without_institutions', 'productions_isolated', 'works_without_productions'];
        const filteredData = {};
        
        Object.entries(response.data).forEach(([key, value]) => {
          // Double check - exclude institutions explicitly 
          if (validOrphanTypes.includes(key) && key !== 'institutions') {
            filteredData[key] = value;
            console.log(`✅ Including orphan type: ${key}`, value);
          } else {
            console.log(`❌ STRICTLY EXCLUDING orphan type: ${key}`, value);
          }
        });
          console.log('🧹 FINAL Filtered Orphan Data:', filteredData);
        console.log('🧹 FINAL Filtered Keys:', Object.keys(filteredData));
        
        // ULTIMATE SAFEGUARD: If ANY institutions data somehow got through, set the whole thing to null
        if (Object.keys(filteredData).includes('institutions')) {
          console.log('🚨🚨 DETECTED INSTITUTIONS IN ORPHAN DATA - SETTING TO NULL');
          setOrphanSummary(null);
        } else {
          setOrphanSummary(filteredData);
        }
      } else {
        console.log('⚠️ No orphan data received, setting null');
        setOrphanSummary(null);
      }
    } catch (error) {
      console.error('Error loading orphan summary:', error);
      setError('Eroare la încărcarea sumarului item-urilor orfane: ' + error.message);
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
  const loadOrphans = async (orphanType) => {
    try {
      console.log('🔍 Starting to load orphan data for type:', orphanType);
      setLoading(true);
      setError(null);
      
      let response;
      switch (orphanType) {
        case 'orphan-productions-without-institutions':
          console.log('📡 Fetching productions without institutions...');
          response = await getOrphanProductionsWithoutInstitutions();
          console.log('✅ Got response for productions without institutions:', response);
          setOrphans(prev => ({
            ...prev,
            productionsWithoutInstitutions: response.data
          }));
          break;
        case 'orphan-productions-isolated':
          console.log('📡 Fetching isolated productions...');
          response = await getOrphanProductionsIsolated();
          console.log('✅ Got response for isolated productions:', response);
          setOrphans(prev => ({
            ...prev,
            productionsIsolated: response.data
          }));
          break;
        case 'orphan-works-without-productions':
          console.log('📡 Fetching works without productions...');
          response = await getOrphanWorksWithoutProductions();
          console.log('✅ Got response for works without productions:', response);
          setOrphans(prev => ({
            ...prev,
            worksWithoutProductions: response.data
          }));
          break;
        default:
          console.error('❌ Unknown orphan type:', orphanType);
          throw new Error('Tip de orfan necunoscut');
      }
      
      console.log('✅ Orphan data loaded successfully for:', orphanType);
    } catch (error) {
      console.error(`❌ Error loading ${orphanType} orphans:`, error);
      setError(`Eroare la încărcarea item-urilor orfane pentru ${orphanType}: ${error.message}`);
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
  };  const renderSummaryTab = () => {
    // 🔍 DEBUG: Log the summary state when rendering
    console.log('🎯 RENDERING Summary Tab with summary state:', summary);
    if (summary) {
      Object.entries(summary).forEach(([entityType, data]) => {
        console.log(`🎯 RENDERING ${entityType} with data:`, data, `total: ${data?.total}`);
      });
    }
    
    return (
    <div className="space-y-6">
      {/* Duplicate Detection Summary */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          <i className="fas fa-copy mr-2 text-purple-600"></i>
          Detecția Duplicatelor
        </h2>        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {summary && Object.entries(summary)
            .filter(([entityType]) => {
              // EXCLUDE totals object - this was causing the duplicate "Instituții 1389" 
              const validEntityTypes = ['persons', 'productions', 'works', 'institutions'];
              const isValid = validEntityTypes.includes(entityType);
              console.log(`🎯 FILTERING ${entityType}: ${isValid ? 'INCLUDED' : 'EXCLUDED'}`);
              return isValid;
            })
            .map(([entityType, data]) => {
            // 🔍 DEBUG: Log each card being rendered
            console.log(`🎯 RENDERING CARD for ${entityType}:`, data, `displaying total: ${data.total || 0}`);
              return (
            <div key={entityType} className="bg-white rounded-lg shadow-sm border border-purple-200 p-4 sm:p-6">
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
              </div>
              <button
                onClick={() => setActiveTab(entityType)}
                className="mt-4 w-full bg-purple-600 hover:bg-purple-700 text-white px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                <span className="hidden sm:inline">Vezi Duplicate</span>
                <span className="sm:hidden">Duplicate</span>
              </button>
            </div>
            );
          })}        </div>
      </div>

      {/* Orphan Items Summary - TEMPORARILY DISABLED TO TEST */}
      <div style={{display: 'none'}}>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          <i className="fas fa-exclamation-triangle mr-2 text-orange-600"></i>
          Item-uri Orfane (DISABLED FOR TESTING)
        </h2>
        <div className="bg-yellow-100 border border-yellow-400 rounded p-4">
          <p className="text-yellow-800">
            Secțiunea Item-uri Orfane a fost temporar dezactivată pentru testare.
            orphanSummary keys: {orphanSummary ? Object.keys(orphanSummary).join(', ') : 'null'}
          </p>
        </div>
      </div>
      
      {summary && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-blue-900 mb-4">
            <i className="fas fa-info-circle mr-2"></i>
            Despre detecția duplicatelor și item-urilor orfane
          </h3>
          <div className="space-y-3 text-sm text-blue-800">
            <p>
              <strong>Prioritate Înaltă:</strong> Duplicate care ar trebui unificate imediat - similitudine foarte mare
            </p>
            <p>
              <strong>Prioritate Medie:</strong> Duplicate care necesită verificare manuală - similitudine moderată  
            </p>
            <p>
              <strong>Prioritate Scăzută:</strong> Potențiale duplicate care necesită investigare - similitudine redusă            </p>
            <hr className="border-blue-300 my-3" />
            <p>
              <strong>Item-uri Orfane:</strong> Înregistrări care nu sunt corect asociate cu alte entități din sistem
            </p>
          </div>
        </div>
      )}
    </div>
    );
  };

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
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        // Navigate to entity detail page (Romanian routes!)
                        const routes = {
                          persons: `/persoane/${item.id}`,
                          productions: `/spectacole/${item.id}`,
                          works: `/lucrari/${item.id}`,
                          institutions: `/institutii/${item.id}`
                        };
                        if (routes[entityType]) {
                          navigate(routes[entityType]);
                        }
                      }}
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
  const renderOrphansTab = () => (
    <div className="space-y-6">      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {orphanSummary && Object.entries(orphanSummary)
          .filter(([orphanType]) => {
            // Only show valid orphan types, explicitly exclude institutions and any unknown types
            const validOrphanTypes = ['productions_without_institutions', 'productions_isolated', 'works_without_productions'];
            return validOrphanTypes.includes(orphanType) && orphanType !== 'institutions';
          })
          .map(([orphanType, data]) => (
          <div key={orphanType} className="bg-white rounded-lg shadow-sm border border-orange-200 p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  {orphanType === 'productions_without_institutions' ? 'Spectacole fără instituții' : 
                   orphanType === 'productions_isolated' ? 'Spectacole izolate' :
                   orphanType === 'works_without_productions' ? 'Lucrări fără spectacole' : orphanType}
                </h3>
                <p className="text-2xl sm:text-3xl font-bold text-orange-600 mt-2">
                  {data.total || 0}
                </p>
                <p className="text-xs sm:text-sm text-gray-500">
                  {data.description}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                const tabKey = orphanType === 'productions_without_institutions' ? 'orphan-productions-without-institutions' :
                             orphanType === 'productions_isolated' ? 'orphan-productions-isolated' :
                             orphanType === 'works_without_productions' ? 'orphan-works-without-productions' : orphanType;
                setActiveTab(tabKey);
              }}
              className="mt-4 w-full bg-orange-600 hover:bg-orange-700 text-white px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              <span className="hidden sm:inline">Vezi Detalii</span>
              <span className="sm:hidden">Detalii</span>
            </button>
          </div>
        ))}
      </div>
      
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-semibold text-orange-900 mb-4">
          <i className="fas fa-exclamation-triangle mr-2"></i>
          Despre item-urile orfane
        </h3>
        <div className="space-y-3 text-sm text-orange-800">
          <p>
            <strong>Spectacole fără instituții:</strong> Spectacole care nu sunt asociate cu nicio instituție teatrală
          </p>
          <p>
            <strong>Spectacole izolate:</strong> Spectacole care nu sunt asociate nici cu instituții, nici cu persoane
          </p>          <p>
            <strong>Lucrări fără spectacole:</strong> Lucrări care nu au nicio producție teatrală asociată
          </p>
        </div>
      </div>
    </div>
  );

  const renderOrphansList = (orphanType) => {
    let orphansList = [];
    let entityTypeDisplay = '';
    
    switch (orphanType) {
      case 'orphan-productions-without-institutions':
        orphansList = orphans.productionsWithoutInstitutions || [];
        entityTypeDisplay = 'Spectacole fără instituții';
        break;
      case 'orphan-productions-isolated':
        orphansList = orphans.productionsIsolated || [];
        entityTypeDisplay = 'Spectacole izolate';
        break;
      case 'orphan-works-without-productions':
        orphansList = orphans.worksWithoutProductions || [];
        entityTypeDisplay = 'Lucrări fără spectacole';
        break;
      default:
        break;
    }
    
    if (orphansList.length === 0) {
      return (
        <div className="text-center py-12">
          <i className="fas fa-check-circle text-green-500 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Nu s-au găsit item-uri orfane
          </h3>
          <p className="text-gray-500">
            Toate înregistrările pentru această categorie sunt corect asociate.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <h3 className="font-medium text-orange-800 mb-2">
            <i className="fas fa-exclamation-triangle mr-2"></i>
            {entityTypeDisplay}
          </h3>
          <p className="text-sm text-orange-700">
            S-au găsit {orphansList.length} înregistrări care necesită atenție.
          </p>
        </div>
        
        {orphansList.map((item, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-orange-200 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  {item.title || item.name || 'Necunoscut'}
                </h3>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
                  {item.issue}
                </span>
              </div>
              <div className="text-xs sm:text-sm text-gray-500">
                ID: {item.id}
              </div>
            </div>
            
            <div className="space-y-2 text-sm text-gray-600">
              {item.type?.includes('production') && (
                <>
                  {item.premiere_date && <div><strong>Premiera:</strong> {item.premiere_date}</div>}
                  {item.closing_date && <div><strong>Închidere:</strong> {item.closing_date}</div>}
                  {item.description && <div><strong>Descriere:</strong> {item.description}</div>}
                  {item.person_count !== undefined && <div><strong>Persoane asociate:</strong> {item.person_count}</div>}
                </>
              )}
              
              {item.type?.includes('work') && (
                <>
                  {item.year_written && <div><strong>Anul scris:</strong> {item.year_written}</div>}
                  {item.category && <div><strong>Categorie:</strong> {item.category}</div>}
                  {item.genre && <div><strong>Gen:</strong> {item.genre}</div>}
                  {item.author && <div><strong>Autor:</strong> {item.author}</div>}
                  {item.production_count !== undefined && <div><strong>Spectacole asociate:</strong> {item.production_count}</div>}
                </>
              )}
              
              <div className="text-xs text-gray-400">
                <div><strong>Creat:</strong> {new Date(item.created_at).toLocaleDateString('ro-RO')}</div>
                {item.updated_at && <div><strong>Actualizat:</strong> {new Date(item.updated_at).toLocaleDateString('ro-RO')}</div>}
              </div>
            </div>
              <div className="mt-3 pt-3 border-t border-gray-200 flex flex-col sm:flex-row gap-2 sm:justify-between sm:items-center">
              <button 
                type="button"
                className="text-blue-600 hover:text-blue-800 text-sm font-medium w-full sm:w-auto"
                onClick={() => {
                  const routePath = item.type?.includes('production') ? 'spectacole' : 'lucrari';
                  window.open(`/${routePath}/${item.id}`, '_blank');
                }}
              >
                <i className="fas fa-eye mr-1"></i>
                <span className="hidden sm:inline">Vezi Detalii</span>
                <span className="sm:hidden">Detalii</span>
              </button>
              
              <button 
                type="button"
                className="text-green-600 hover:text-green-800 text-sm font-medium w-full sm:w-auto"
                onClick={() => {
                  // For edit, we'll redirect to the detail page for now since there's no separate edit route
                  const routePath = item.type?.includes('production') ? 'spectacole' : 'lucrari';
                  window.open(`/${routePath}/${item.id}`, '_blank');
                }}
              >
                <i className="fas fa-edit mr-1"></i>
                <span className="hidden sm:inline">Editează</span>
                <span className="sm-hidden">Edit</span>
              </button>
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
    { key: 'institutions', label: 'Instituții', icon: 'fas fa-building' },
    { key: 'orphans', label: 'Item-uri Orfane', icon: 'fas fa-exclamation-triangle' },
    { key: 'orphan-productions-without-institutions', label: 'Spectacole fără instituții', icon: 'fas fa-theater-masks', hidden: true },
    { key: 'orphan-productions-isolated', label: 'Spectacole izolate', icon: 'fas fa-unlink', hidden: true },
    { key: 'orphan-works-without-productions', label: 'Lucrări fără spectacole', icon: 'fas fa-book-dead', hidden: true }
  ];
  return (
    <AdminLayout
      title="Detecția duplicatelor"
      subtitle="Identifică și gestionează înregistrările duplicate din sistem"
    >
      <div className="space-y-6">        {/* Refresh Button */}
        <div className="flex justify-end">
          <button
            onClick={() => {
              if (activeTab === 'summary') {
                loadSummary();
                loadOrphanSummary();
              } else if (activeTab === 'orphans') {
                loadOrphanSummary();
              } else if (activeTab.startsWith('orphan-')) {
                loadOrphans(activeTab);
              } else {
                loadDuplicates(activeTab);
              }
            }}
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
        <div className="border-b border-gray-200">          {/* Mobile: Dropdown */}
          <div className="md:hidden mb-4">
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              {tabs.filter(tab => !tab.hidden).map((tab) => (
                <option key={tab.key} value={tab.key}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>
          
          {/* Desktop: Tab Navigation */}
          <nav className="-mb-px hidden md:flex space-x-4 lg:space-x-8">
            {tabs.filter(tab => !tab.hidden).map((tab) => (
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
            {activeTab === 'summary' ? renderSummaryTab() : 
             activeTab === 'orphans' ? renderOrphansTab() :
             activeTab.startsWith('orphan-') ? renderOrphansList(activeTab) :
             renderDuplicatesList(activeTab)}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default DuplicateDetection;
