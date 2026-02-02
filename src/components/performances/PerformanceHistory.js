import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { StandardCard } from '../common';
import apiClient from '../../services/apiClient';

const PerformanceHistory = ({ 
  entityType, // 'person' or 'work'
  entityId, 
  showTitle = true, 
  maxResults = 20,
  compact = false 
}) => {
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('date_desc'); // 'date_asc', 'date_desc', 'production'
  const [filterBy, setFilterBy] = useState('all'); // 'all', 'current_year', 'last_year'

  const loadPerformanceHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);      const endpoint = entityType === 'person' 
        ? `/integrated/persons/${entityId}/performance-history`
        : `/integrated/works/${entityId}/performance-history`;

      const response = await apiClient.get(endpoint, {
        params: { 
          page: currentPage,
          limit: maxResults,
          sort: sortBy,
          filter: filterBy
        }
      });

      if (response.data.success) {
        setPerformances(response.data.data || []);
        setTotalPages(response.data.pagination?.pages || 1);
        console.log(`🎭 Loaded ${response.data.data?.length || 0} performance records for ${entityType} ${entityId}`);
      } else {
        setError('Nu s-au putut încărca datele despre reprezentații');
      }
    } catch (err) {
      console.error('Error loading performance history:', err);
      setError('Eroare la încărcarea istoricului reprezentațiilor');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, currentPage, maxResults, sortBy, filterBy]);

  useEffect(() => {
    if (entityId && entityType) {
      loadPerformanceHistory();
    }
  }, [entityId, entityType, loadPerformanceHistory]);
  const getYearFromDate = (dateStr) => {
    if (!dateStr) return null;
    try {
      const year = new Date(dateStr).getFullYear();
      return isNaN(year) ? null : year;
    } catch {
      return null;
    }
  };

  // Get the best available date (performance_date or premiere_date as fallback)
  const getBestDate = (perf) => {
    return perf.performance_date || perf.premiere_date;
  };

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('ro-RO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };  const groupPerformancesByYear = () => {
    const grouped = {};
    performances.forEach(perf => {
      // Use performance_date if available, otherwise use premiere_date as fallback
      const dateToUse = getBestDate(perf);
      const year = getYearFromDate(dateToUse);
      
      // Skip only if neither date exists
      if (!year) {
        return;
      }
      
      if (!grouped[year]) {
        grouped[year] = [];
      }
      grouped[year].push(perf);
    });
    return grouped;
  };
  const getPerformanceStats = () => {
    const currentYear = new Date().getFullYear();
    const thisYear = performances.filter(p => {
      const dateToUse = getBestDate(p);
      return getYearFromDate(dateToUse) === currentYear;
    }).length;
    const lastYear = performances.filter(p => {
      const dateToUse = getBestDate(p);
      return getYearFromDate(dateToUse) === currentYear - 1;
    }).length;
    const uniqueProductions = new Set(performances.map(p => p.production_id)).size;
    const uniqueInstitutions = new Set(performances.map(p => p.institution_id)).size;

    return { thisYear, lastYear, uniqueProductions, uniqueInstitutions };
  };
  if (loading && !compact) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
            <i className="fas fa-history text-indigo-500 mr-2"></i>
            Istoric reprezentații
          </h3>
        )}
        <div className="animate-pulse space-y-3">
          {Array(3).fill().map((_, i) => (
            <div key={i} className="p-3 border rounded-lg">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </StandardCard>
    );
  }  if (error && !compact) {
    return null; // Hide component when there's an error instead of showing error message
  }
  
  if (performances.length === 0) {
    return null; // Hide component when no data at all
  }

  if (compact) {
    const stats = getPerformanceStats();
    return (
      <div className="flex flex-wrap gap-3 text-xs">
        <div className="flex items-center gap-1">
          <i className="fas fa-theater-masks text-indigo-500"></i>
          <span>{performances.length} reprezentații</span>
        </div>
        {stats.uniqueProductions > 0 && (
          <div className="flex items-center gap-1">
            <i className="fas fa-film text-green-500"></i>
            <span>{stats.uniqueProductions} spectacole</span>
          </div>
        )}
        {stats.thisYear > 0 && (
          <div className="flex items-center gap-1">
            <i className="fas fa-calendar text-blue-500"></i>
            <span>{stats.thisYear} anul acesta</span>
          </div>
        )}
      </div>
    );
  }  const groupedPerformances = groupPerformancesByYear();
  const hasValidPerformances = Object.keys(groupedPerformances).length > 0;

  // Hide section completely if no valid performances
  if (!hasValidPerformances) {
    return null;
  }

  const stats = getPerformanceStats();

  return (
    <StandardCard>
      {showTitle && (
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-gray-700 flex items-start">
            <i className="fas fa-history text-indigo-500 mr-2"></i>
            Istoric reprezentații ({performances.length})
          </h3>
          
          <div className="flex items-center gap-2">
            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="date_desc">Data ↓</option>
              <option value="date_asc">Data ↑</option>
              <option value="production">Spectacol</option>
            </select>

            {/* Filter Dropdown */}
            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value)}
              className="text-xs border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">Toate</option>
              <option value="current_year">Anul acesta</option>
              <option value="last_year">Anul trecut</option>
            </select>
          </div>
        </div>
      )}      {/* Statistics Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg border-0 outline-none shadow-none" style={{border: 'none', outline: 'none', boxShadow: 'none'}}>
        <div className="text-center border-0 outline-none">
          <p className="text-xs text-gray-500">Total reprezentații</p>
          <p className="text-lg font-bold text-indigo-600">{performances.length}</p>
        </div>
        <div className="text-center border-0 outline-none">
          <p className="text-xs text-gray-500">Spectacole diferite</p>
          <p className="text-lg font-bold text-green-600">{stats.uniqueProductions}</p>
        </div>
        <div className="text-center border-0 outline-none">
          <p className="text-xs text-gray-500">Anul acesta</p>
          <p className="text-lg font-bold text-blue-600">{stats.thisYear}</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500">Instituții</p>
          <p className="text-lg font-bold text-orange-600">{stats.uniqueInstitutions}</p>
        </div>
      </div>      {/* Performance List */}
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {Object.entries(groupedPerformances)
          .sort(([a], [b]) => b.localeCompare(a))
          .map(([year, yearPerformances]) => (
              <div key={year} className="border-l-4 border-indigo-200 pl-4">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
                  {year} ({yearPerformances.length})
                </h4>
                
                <div className="space-y-2">
                  {yearPerformances.map((performance, index) => (
                    <div
                      key={performance.id || index}
                      className="flex items-start p-3 bg-white border border-gray-200 rounded-lg hover:border-indigo-300 hover:shadow-sm transition-all"
                    >
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">                            {performance.production_title && (
                              <Link
                                to={`/spectacole/${performance.production_id}`}
                                className="font-medium text-gray-900 hover:text-indigo-600 text-sm truncate block"
                              >
                                {performance.production_title}
                              </Link>
                            )}
                            
                            <div className="mt-1 space-y-1">
                              {(() => {
                                const dateToUse = getBestDate(performance);
                                const isPremiereDate = !performance.performance_date && performance.premiere_date;
                                
                                return dateToUse && (
                                  <div className="flex items-center text-xs text-gray-600">
                                    <i className="fas fa-calendar mr-2 text-gray-400"></i>
                                    <span>
                                      {formatDate(dateToUse)}
                                      {isPremiereDate && <span className="ml-1 text-gray-400">(premieră)</span>}
                                    </span>
                                  </div>
                                );
                              })()}
                              
                              {performance.institution_name && (
                                <div className="flex items-center text-xs text-gray-600">
                                  <i className="fas fa-building mr-2 text-gray-400"></i>
                                  <span className="truncate">{performance.institution_name}</span>
                                </div>
                              )}
                              
                              {performance.hall_name && (
                                <div className="flex items-center text-xs text-gray-600">
                                  <i className="fas fa-theater-masks mr-2 text-gray-400"></i>
                                  <span className="truncate">{performance.hall_name}</span>
                                </div>
                              )}
                              
                              {performance.role && entityType === 'person' && (
                                <div className="flex items-center text-xs text-gray-600">
                                  <i className="fas fa-user-tag mr-2 text-gray-400"></i>
                                  <span className="truncate">{performance.role}</span>
                                </div>
                              )}
                            </div>
                            
                            {performance.type_name && (
                              <div className="mt-2">
                                <span className="inline-block px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded-full">
                                  {performance.type_name}
                                </span>
                              </div>
                            )}
                          </div>
                          
                          <div className="ml-3 flex items-center text-gray-400">
                            <i className="fas fa-chevron-right text-xs"></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}                </div>
              </div>
            ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 pt-4 border-t border-gray-200 flex justify-center">
          <div className="flex space-x-1">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className="fas fa-chevron-left"></i>
            </button>
            
            <span className="px-3 py-1 text-xs text-gray-600">
              {currentPage} din {totalPages}
            </span>
            
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>
      )}
    </StandardCard>
  );
};

export default PerformanceHistory;
