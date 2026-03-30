import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

/**
 * DatabaseSync - Pagină pentru sincronizarea datelor din production_arts către production_arts_v2
 * Permite import de date noi fără a modifica baza veche
 */
const DatabaseSync = () => {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [syncStats, setSyncStats] = useState(null);
  const [syncProgress, setSyncProgress] = useState(null);
  const [syncResult, setSyncResult] = useState(null);
  const [error, setError] = useState(null);
  const [selectedTables, setSelectedTables] = useState([]);
  // Tabele disponibile pentru sincronizare
  const availableTables = [
    { id: 'persons', label: 'Persoane', icon: 'fas fa-user', color: 'indigo' },
    { id: 'institutions', label: 'Instituții', icon: 'fas fa-building', color: 'cyan' },
    { id: 'productions', label: 'Spectacole', icon: 'fas fa-theater-masks', color: 'pink' },
    { id: 'works', label: 'Lucrări', icon: 'fas fa-book', color: 'emerald' }
    // ❌ Removed images - table doesn't exist in old database
  ];
  // Analizează diferențele între bazele de date
  const analyzeDifferences = async () => {
    try {
      setAnalyzing(true);
      setError(null);
      setSyncStats(null);
      
      console.log('🔍 Analizare diferențe între baze de date...');
      
      const response = await apiAdapter.analyzeDatabaseDifferences();      if (response.success) {
        setSyncStats(response.data);
      } else {
        setError(response.error || 'Eroare la analiza diferențelor');
      }
    } catch (err) {
      console.error('💥 Eroare la analiză:', err);
      setError('Eroare la analiza diferențelor: ' + err.message);
    } finally {
      setAnalyzing(false);    }
  };

  // Sincronizează datele selectate (doar înregistrări lipsă)
  const syncData = async () => {
    if (selectedTables.length === 0) {
      setError('Selectează cel puțin un tabel pentru sincronizare');
      return;
    }

    if (!window.confirm(`Sigur vrei să sincronizezi ${selectedTables.length} tabel(e)?\n\nAceastă operațiune va aduce datele noi din production_arts în production_arts_v2.`)) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSyncResult(null);
      setSyncProgress({ current: 0, total: selectedTables.length, currentTable: '' });
      
      console.log('🔄 Începe sincronizarea pentru:', selectedTables);
      
      const response = await apiAdapter.syncDatabases({
        tables: selectedTables,
        onProgress: (progress) => {
          console.log('📊 Progres:', progress);
          setSyncProgress(progress);
        }
      });
      
      if (response.success) {
        console.log('✅ Sincronizare completă:', response.data);
        setSyncResult(response.data);
        setSelectedTables([]);
        // Re-analizează după sincronizare
        setTimeout(analyzeDifferences, 1000);
      } else {
        setError(response.error || 'Eroare la sincronizare');
      }
    } catch (err) {
      console.error('💥 Eroare la sincronizare:', err);
      setError('Eroare la sincronizare: ' + err.message);
    } finally {
      setLoading(false);
      setSyncProgress(null);
    }
  };

  // SINCRONIZARE COMPLETĂ - Șterge și recopiază TOATE datele
  const fullResetSync = async () => {
    // Confirmări multiple pentru operațiune distructivă
    const tables = ['persons', 'institutions', 'productions', 'works'];
    
    if (!window.confirm(
      '⚠️ ATENȚIE: SINCRONIZARE COMPLETĂ ⚠️\n\n' +
      'Această operațiune va:\n' +
      '1. ȘTERGE TOATE datele din REDACTED_v2\n' +
      '2. COPIA TOATE datele din REDACTED\n\n' +
      'Tabelele afectate:\n' +
      '• Persoane (__person)\n' +
      '• Instituții (__institution)\n' +
      '• Spectacole (__production)\n' +
      '• Lucrări (__work)\n\n' +
      'Datele adăugate manual în aplicație vor fi PIERDUTE!\n\n' +
      'Continuați?'
    )) {
      return;
    }

    // A doua confirmare
    if (!window.confirm(
      '🔴 CONFIRMARE FINALĂ 🔴\n\n' +
      'Sunteți ABSOLUT SIGUR că doriți să ștergeți și să recopiați TOATE datele?\n\n' +
      'Tastați "DA" în următoarea casetă pentru a confirma.'
    )) {
      return;
    }

    const finalConfirm = window.prompt('Tastați "CONFIRMA" pentru a începe sincronizarea completă:');
    if (finalConfirm !== 'CONFIRMA') {
      setError('Sincronizare anulată. Trebuie să tastați exact "CONFIRMA".');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSyncResult(null);
      setSyncProgress({ current: 0, total: tables.length, currentTable: 'Inițializare...' });
      
      console.log('🔄 ===== ÎNCEPE SINCRONIZAREA COMPLETĂ =====');
      console.log('📋 Tabele:', tables);
      
      const response = await apiAdapter.fullResetSync({ tables });
      
      if (response.success) {
        console.log('✅ Sincronizare completă finalizată:', response.data);
        setSyncResult({
          ...response.data,
          isFullReset: true
        });
        // Re-analizează după sincronizare
        setTimeout(analyzeDifferences, 1000);
      } else {
        setError(response.error || 'Eroare la sincronizarea completă');
      }
    } catch (err) {
      console.error('💥 Eroare la sincronizarea completă:', err);
      setError('Eroare la sincronizarea completă: ' + err.message);
    } finally {
      setLoading(false);
      setSyncProgress(null);
    }
  };
  // Toggle selecție tabel
  const toggleTable = (tableId) => {
    setSelectedTables(prev => 
      prev.includes(tableId) 
        ? prev.filter(id => id !== tableId)
        : [...prev, tableId]
    );
  };
  // Selectează toate tabelele cu diferențe
  const selectAll = () => {
    if (!syncStats) return;
    
    // Găsește toate tabelele cu diferențe
    const tablesWithDifferences = availableTables
      .filter(table => {
        const stats = syncStats.tables?.[table.id];
        return stats && stats.missing > 0;
      })
      .map(t => t.id);
    
    // Dacă toate tabelele cu diferențe sunt deja selectate, deselectează-le
    // Altfel, selectează toate tabelele cu diferențe
    const allSelected = tablesWithDifferences.every(id => selectedTables.includes(id));
    
    if (allSelected) {
      setSelectedTables([]);
    } else {
      setSelectedTables(tablesWithDifferences);
    }
  };

  const getColorClasses = (color) => ({
    bg: `bg-${color}-50`,
    text: `text-${color}-600`,
    border: `border-${color}-200`,
    hover: `hover:bg-${color}-100`
  });
  // ✅ FIX: Nu mai analiza automat la încărcare
  // Utilizatorul va apăsa butonul "Re-analizează" când dorește
  // useEffect(() => {
  //   if (isAdmin()) {
  //     analyzeDifferences();
  //   }
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);  // Șterge înregistrări extra din baza nouă (care nu există în baza veche)
  const deleteExtraRecords = async (tableIdOrIds, count) => {
    const tableIds = Array.isArray(tableIdOrIds) ? tableIdOrIds : [tableIdOrIds];
    
    if (!window.confirm(
      `Sigur vrei să ștergi ${count} înregistrări extra din REDACTED_v2?\n\n` +
      `Tabele afectate: ${tableIds.join(', ')}\n\n` +
      `Aceste înregistrări NU există în baza veche (REDACTED) și vor fi șterse definitiv.`
    )) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await apiAdapter.deleteExtraRecords({ tables: tableIds });
      
      if (response.success) {
        setSyncResult({
          results: response.data.results,
          isDeleteExtra: true
        });
        setTimeout(analyzeDifferences, 500);
      } else {
        setError(response.error || 'Eroare la ștergerea înregistrărilor extra');
      }
    } catch (err) {
      setError('Eroare la ștergere: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  return (
    <AdminLayout 
      title="Sincronizare baze de date" 
      subtitle="Sincronizează datele din production_arts către production_arts_v2"
    >
      <div className="space-y-6">
        {/* Info Card */}
        <StandardCard className="bg-blue-50 border-blue-200">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <i className="fas fa-info-circle text-blue-600 text-2xl"></i>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                Despre sincronizare
              </h3>
              <div className="text-sm text-blue-800 space-y-1">
                <p>• <strong>production_arts</strong> este baza de date veche (READ-ONLY)</p>
                <p>• <strong>production_arts_v2</strong> este baza nouă folosită de această aplicație</p>
                <p>• Sincronizarea aduce datele noi din baza veche în baza nouă</p>
                <p>• Nu se modifică nimic în baza veche (production_arts)</p>
                <p>• Se importă doar înregistrările care lipsesc în production_arts_v2</p>
              </div>
            </div>
          </div>
        </StandardCard>

        {/* Error Display */}
        {error && (
          <StandardCard className="bg-red-50 border-red-200">
            <div className="flex items-start space-x-3">
              <i className="fas fa-exclamation-triangle text-red-600 text-xl"></i>
              <div className="flex-1">
                <p className="text-red-800 font-medium">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-400 hover:text-red-600"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          </StandardCard>
        )}        {/* Success Result */}
        {syncResult && (
          <StandardCard className="bg-green-50 border-green-200">
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <i className="fas fa-check-circle text-green-600 text-2xl"></i>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-green-900 mb-2">
                    Sincronizare completă cu succes!
                  </h3>
                  <div className="space-y-2">
                    {/* Handle both object and array format for results */}
                    {syncResult.results && (
                      Array.isArray(syncResult.results) 
                        ? syncResult.results.map((result, idx) => (
                            <div key={idx} className="text-sm text-green-800">
                              <span className="font-medium">{result.table}:</span>{' '}
                              {result.inserted || result.synced || 0} înregistrări noi adăugate
                              {(result.skipped > 0 || result.failed > 0) && ` (${result.skipped || result.failed} sărite/eșuate)`}
                            </div>
                          ))
                        : Object.entries(syncResult.results).map(([tableName, result], idx) => (
                            <div key={idx} className="text-sm text-green-800">
                              <span className="font-medium">{tableName}:</span>{' '}
                              {result.synced || result.inserted || 0} înregistrări noi adăugate
                              {(result.failed > 0 || result.skipped > 0) && ` (${result.failed || result.skipped} sărite/eșuate)`}
                              {result.error && <span className="text-red-600"> - Eroare: {result.error}</span>}
                            </div>
                          ))
                    )}
                  </div>
                  {syncResult.summary && (
                    <p className="text-xs text-green-600 mt-2">
                      Total sincronizat: {syncResult.summary.totalSynced || 0} | 
                      Eșuate: {syncResult.summary.totalFailed || 0}
                    </p>
                  )}
                  {syncResult.duration && (
                    <p className="text-xs text-green-600 mt-1">
                      Durată: {syncResult.duration}ms
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setSyncResult(null)}
                  className="text-green-400 hover:text-green-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            </div>
          </StandardCard>
        )}        {/* Analyze Button */}
        <div className="flex justify-between items-center flex-wrap gap-3">
          <button
            onClick={analyzeDifferences}
            disabled={analyzing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
          >
            <i className={`fas fa-search ${analyzing ? 'animate-spin' : ''}`}></i>
            <span>{analyzing ? 'Analizează...' : syncStats ? 'Re-analizează diferențe' : 'Analizează diferențe'}</span>
          </button>

          {syncStats && (
            <div className="text-sm text-gray-600">
              Ultima analiză: {new Date(syncStats.timestamp).toLocaleString('ro-RO')}
            </div>
          )}
          
          {/* ✅ Mesaj informativ când nu există analiză */}
          {!syncStats && !analyzing && (
            <div className="text-sm text-gray-500 italic">
              Apasă butonul "Analizează diferențe" pentru a începe
            </div>
          )}
        </div>{/* Stats Cards - Grid 2x2 layout for better arrangement */}
        {syncStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">            {availableTables.map((table) => {
              const stats = syncStats.tables?.[table.id];
              if (!stats) return null;              const colors = getColorClasses(table.color);
              const hasDifferences = stats.missing > 0;
              const hasExtraItems = stats.extra > 0;
              const extraInNewDb = stats.extra || 0;

              return (
                <StandardCard 
                  key={table.id}
                  className={`border-2 transition-all cursor-pointer ${
                    selectedTables.includes(table.id)
                      ? `border-${table.color}-500 bg-${table.color}-50`
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => hasDifferences && toggleTable(table.id)}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 ${colors.bg} rounded-lg`}>
                          <i className={`${table.icon} ${colors.text} text-xl`}></i>
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{table.label}</h3>
                          <p className="text-xs text-gray-500">{table.id}</p>
                        </div>
                      </div>
                      {hasDifferences && (
                        <input
                          type="checkbox"
                          checked={selectedTables.includes(table.id)}
                          onChange={() => toggleTable(table.id)}
                          className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                          onClick={(e) => e.stopPropagation()}
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-gray-500 text-xs">În production_arts</p>
                        <p className="text-lg font-bold text-gray-900">{stats.oldDb}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 text-xs">În production_arts_v2</p>
                        <p className="text-lg font-bold text-gray-900">{stats.newDb}</p>
                      </div>
                    </div>                    {hasDifferences ? (
                      <>
                        <div className={`p-2 ${colors.bg} rounded-lg`}>
                          <p className={`text-sm font-semibold ${colors.text}`}>
                            <i className="fas fa-exclamation-circle mr-1"></i>
                            {stats.missing.toLocaleString('ro-RO')} înregistrări noi de sincronizat
                          </p>
                        </div>
                        {/* Afișează itemurile lipsă */}
                        {stats.missingItems && Array.isArray(stats.missingItems) && stats.missingItems.length > 0 && (
                          <div className="mt-2 p-3 bg-orange-50 rounded-lg border border-orange-200">
                            <p className="text-xs text-orange-700 font-semibold mb-2">
                              <i className="fas fa-list mr-1"></i>
                              Înregistrări lipsă ({stats.missing > stats.missingItems.length 
                                ? `afișate ${stats.missingItems.length} din ${stats.missing.toLocaleString('ro-RO')}` 
                                : stats.missingItems.length}):
                            </p>
                            <div className="space-y-1 max-h-48 overflow-y-auto">
                              {stats.missingItems.slice(0, 50).map((item, index) => {
                                const fullName = (item.first_name && item.last_name) ? `${item.first_name} ${item.last_name}` : null;
                                const displayTitle = item.title || item.name || item.name_ro || 
                                                    item.title_ro || item.full_name || fullName ||
                                                    item.first_name || item.last_name;
                                const displayText = displayTitle && displayTitle.trim() 
                                  ? displayTitle : `ID: ${item.id}`;
                                return (
                                  <div key={item.id || index}
                                    className="flex items-start space-x-2 text-xs bg-white p-1.5 rounded border border-orange-100">
                                    <span className="text-orange-500 font-mono font-semibold min-w-[40px]">#{item.id}</span>
                                    <span className="text-gray-700 flex-1 break-words">{displayText}</span>
                                  </div>
                                );
                              })}
                            </div>
                            {stats.missing > 50 && (
                              <p className="text-xs text-orange-600 mt-2 italic">
                                ... și încă {(stats.missing - 50).toLocaleString('ro-RO')} mai multe
                              </p>
                            )}
                          </div>
                        )}
                      </>                    ) : hasExtraItems ? (
                      <>
                        <div className="p-2 bg-blue-50 rounded-lg border border-blue-200">
                          <p className="text-sm font-semibold text-blue-700">
                            <i className="fas fa-info-circle mr-1"></i>
                            Baza nouă are {extraInNewDb} înregistrări în plus
                          </p>
                          <p className="text-xs text-blue-600 mt-1">
                            {extraInNewDb === 1 
                              ? 'Această înregistrare nu există în baza veche.'
                              : `Aceste ${extraInNewDb} înregistrări nu există în baza veche.`
                            }
                          </p>
                        </div>
                        
                        {/* Buton ștergere - MEREU vizibil când sunt extra items */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteExtraRecords(table.id, stats.extra);
                          }}
                          disabled={loading}
                          className="w-full px-3 py-2.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center justify-center space-x-2 font-medium"
                        >
                          <i className="fas fa-trash-alt"></i>
                          <span>Șterge {stats.extra} înregistrări extra</span>
                        </button>

                        {/* Lista de extra items */}
                        {stats.extraItems && Array.isArray(stats.extraItems) && stats.extraItems.length > 0 && (
                          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <p className="text-xs text-blue-700 font-semibold mb-2">
                              <i className="fas fa-list mr-1"></i>
                              Detalii ({Math.min(stats.extraItems.length, 50)} afișate):
                            </p>
                            <div className="space-y-1.5 max-h-48 overflow-y-auto">
                              {stats.extraItems.slice(0, 50).map((item, index) => {
                                const itemId = item.id ?? index;
                                const fullName = (item.first_name && item.last_name) ? `${item.first_name} ${item.last_name}` : null;
                                const displayTitle = item.title || item.name || item.name_ro || 
                                                    item.title_ro || item.full_name || fullName ||
                                                    item.first_name || item.last_name;
                                const displayText = displayTitle && displayTitle.trim() 
                                  ? displayTitle 
                                  : item.id ? `ID: ${item.id}` : `Înregistrare ${index + 1}`;
                                return (
                                  <div key={itemId}
                                    className="flex items-start space-x-2 text-xs bg-white p-2 rounded border border-blue-100">
                                    {item.id && (
                                      <span className="text-blue-500 font-mono font-semibold min-w-[40px]">#{item.id}</span>
                                    )}
                                    <span className="text-gray-700 flex-1 break-words">{displayText}</span>
                                  </div>
                                );
                              })}
                            </div>
                            {stats.extra > 50 && (
                              <p className="text-xs text-blue-600 mt-2 italic">
                                ... și încă {(stats.extra - 50).toLocaleString('ro-RO')} mai multe
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="p-2 bg-green-50 rounded-lg">
                        <p className="text-sm font-semibold text-green-600">
                          <i className="fas fa-check-circle mr-1"></i>
                          Sincronizat complet
                        </p>
                      </div>
                    )}
                  </div>
                </StandardCard>
              );
            })}
          </div>
        )}        {/* Sync Controls */}
        {syncStats && (
          <StandardCard>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Control sincronizare
                </h3>                {(() => {
                  const tablesWithDifferences = availableTables.filter(table => {
                    const stats = syncStats.tables?.[table.id];
                    return stats && stats.missing > 0;
                  });
                  
                  const tablesWithExtras = availableTables.filter(table => {
                    const stats = syncStats.tables?.[table.id];
                    return stats && stats.extra > 0;
                  });
                  
                  const allSelected = tablesWithDifferences.every(table => 
                    selectedTables.includes(table.id)
                  );
                  
                  if (tablesWithDifferences.length > 0) {
                    return (
                      <button
                        onClick={selectAll}
                        className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center space-x-1"
                      >
                        <i className={`fas ${allSelected ? 'fa-check-square' : 'fa-square'} mr-1`}></i>
                        <span>
                          {allSelected 
                            ? 'Deselectează toate' 
                            : `Selectează toate (${tablesWithDifferences.length})`
                          }
                        </span>
                      </button>
                    );
                  } else if (tablesWithExtras.length > 0) {
                    return (
                      <button
                        onClick={() => {
                          const extraTableIds = tablesWithExtras.map(t => t.id);
                          const totalExtra = tablesWithExtras.reduce((sum, t) => {
                            const stats = syncStats.tables?.[t.id];
                            return sum + (stats?.extra || 0);
                          }, 0);                          if (window.confirm(
                            `Există ${totalExtra} înregistrări extra în ${extraTableIds.length} tabel(e).\n\n` +
                            `Tabele: ${extraTableIds.join(', ')}\n\n` +
                            `Vrei să le ștergi pentru paritate 1:1 cu baza veche?`
                          )) {
                            deleteExtraRecords(extraTableIds, totalExtra);
                          }
                        }}
                        disabled={loading}
                        className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center space-x-1"
                      >
                        <i className="fas fa-exclamation-triangle mr-1"></i>
                        <span>{tablesWithExtras.length} tabel(e) au înregistrări extra</span>
                      </button>
                    );
                  } else {
                    return (
                      <span className="text-sm text-green-600 font-medium">
                        <i className="fas fa-check-circle mr-1"></i>
                        Toate tabelele sunt sincronizate
                      </span>
                    );
                  }
                })()}
              </div>

              {selectedTables.length > 0 && (
                <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
                  <p className="text-sm text-primary-800 mb-3">
                    <i className="fas fa-info-circle mr-2"></i>
                    Ai selectat <strong>{selectedTables.length}</strong> tabel(e) pentru sincronizare:
                  </p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {selectedTables.map(tableId => {
                      const table = availableTables.find(t => t.id === tableId);
                      return (
                        <span 
                          key={tableId}
                          className="inline-flex items-center px-3 py-1 bg-white border border-primary-300 rounded-full text-sm text-primary-700"
                        >
                          <i className={`${table.icon} mr-2`}></i>
                          {table.label}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    onClick={syncData}
                    disabled={loading}
                    className="w-full px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2 font-semibold"
                  >
                    {loading ? (
                      <>
                        <i className="fas fa-spinner animate-spin"></i>
                        <span>Sincronizare în curs...</span>
                      </>
                    ) : (
                      <>
                        <i className="fas fa-sync-alt"></i>
                        <span>Începe sincronizarea</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Progress Display */}
              {syncProgress && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-blue-800 font-medium">
                        {syncProgress.currentTable || 'Se procesează...'}
                      </span>
                      <span className="text-blue-600">
                        {syncProgress.current} / {syncProgress.total}
                      </span>
                    </div>
                    <div className="w-full bg-blue-200 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-blue-600 h-2 transition-all duration-300"
                        style={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
                      ></div>
                    </div>
                    {syncProgress.details && (
                      <p className="text-xs text-blue-700">{syncProgress.details}</p>
                    )}
                  </div>
                </div>
              )}            </div>
          </StandardCard>
        )}

        {/* Full Reset Sync Card */}
        {syncStats && (
          <StandardCard className="bg-red-50 border-red-300">
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <i className="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-red-900 mb-2">
                    Sincronizare Completă (Full Reset)
                  </h3>
                  <div className="text-sm text-red-800 space-y-1">
                    <p>• <strong>ATENȚIE:</strong> Această operațiune este DISTRUCTIVĂ!</p>
                    <p>• Va <strong>ȘTERGE</strong> toate datele din REDACTED_v2</p>
                    <p>• Va <strong>COPIA</strong> toate datele din REDACTED</p>
                    <p>• Datele adăugate manual în aplicație vor fi PIERDUTE!</p>
                  </div>
                </div>
              </div>
              
              <button
                onClick={fullResetSync}
                disabled={loading}
                className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2 font-semibold"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner animate-spin"></i>
                    <span>Sincronizare în curs... (poate dura 10-15 minute)</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-database"></i>
                    <span>Începe Sincronizarea Completă</span>
                  </>
                )}
              </button>
              
              {loading && (
                <div className="mt-3 p-3 bg-yellow-100 border border-yellow-300 rounded-lg">
                  <div className="flex items-center space-x-2 text-yellow-800 text-sm">
                    <i className="fas fa-clock"></i>
                    <span>
                      <strong>Nu închideți această pagină!</strong> Sincronizarea poate dura 10-15 minute 
                      pentru cele 37,000+ înregistrări. Veți primi un mesaj când se termină.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </StandardCard>
        )}

        {/* Loading State */}
        {analyzing && !syncStats && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Analizare diferențe între baze de date...</p>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default DatabaseSync;
