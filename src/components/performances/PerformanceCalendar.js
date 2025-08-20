import React, { useState, useEffect, useCallback } from 'react';
import { StandardCard } from '../common';
import apiClient from '../../services/apiClient';

const PerformanceCalendar = ({ productionId, showTitle = true }) => {
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month'); // 'month', 'list'
  const loadPerformances = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get(`/api/integrated/productions/${productionId}/performances`, {
        params: { limit: 100 }
      });

      if (response.data.success) {
        setPerformances(response.data.data || []);
        console.log(`🎭 Loaded ${response.data.data?.length || 0} performances for production ${productionId}`);
      } else {
        // Nu afișa eroare dacă nu sunt date disponibile
        setPerformances([]);
        console.log(`ℹ️ No performances available for production ${productionId}`);
      }
    } catch (err) {
      console.error('Error loading performances:', err);
      // Nu afișa eroare pentru 404 sau lipsa datelor
      if (err.response?.status === 404 || err.response?.status === 500) {
        setPerformances([]);
        console.log(`ℹ️ Performances data not available for production ${productionId}`);
      } else {
        setError('Eroare la încărcarea reprezentațiilor');
      }
    } finally {
      setLoading(false);
    }
  }, [productionId]);

  useEffect(() => {
    if (productionId) {
      loadPerformances();
    }
  }, [productionId, loadPerformances]);

  const getPerformancesByDate = () => {
    const performancesByDate = {};
    performances.forEach(perf => {
      if (perf.performance_date) {
        const date = perf.performance_date.split('T')[0]; // Get YYYY-MM-DD format
        if (!performancesByDate[date]) {
          performancesByDate[date] = [];
        }
        performancesByDate[date].push(perf);
      }
    });
    return performancesByDate;
  };
  const getCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay()); // Start from Sunday

    const days = [];
    const performancesByDate = getPerformancesByDate();

    for (let i = 0; i < 42; i++) { // 6 weeks
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      days.push({
        date,
        dateStr,
        isCurrentMonth: date.getMonth() === month,
        isToday: dateStr === new Date().toISOString().split('T')[0],
        performances: performancesByDate[dateStr] || []
      });
    }

    return days;
  };

  const formatPerformanceTime = (perf) => {
    if (perf.performance_date) {
      try {
        const date = new Date(perf.performance_date);
        return date.toLocaleTimeString('ro-RO', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });
      } catch (e) {
        return '';
      }
    }
    return '';
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  if (loading) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
            Calendar Reprezentații
          </h3>
        )}
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded"></div>
          <div className="grid grid-cols-7 gap-2">
            {Array(21).fill().map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </StandardCard>
    );
  }

  if (error) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
            Calendar Reprezentații
          </h3>
        )}
        <div className="text-center py-8">
          <i className="fas fa-exclamation-triangle text-gray-400 text-2xl mb-2"></i>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </StandardCard>
    );
  }
  if (performances.length === 0) {
    // Hide the entire calendar section when no performances are available
    return null;
  }

  const monthNames = [
    'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
    'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'
  ];

  const dayNames = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

  return (
    <StandardCard>
      {showTitle && (
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center">
            <i className="fas fa-calendar-alt text-indigo-500 mr-2"></i>
            Calendar Reprezentații ({performances.length})
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'month' ? 'list' : 'month')}
              className="px-2 py-1 text-xs text-gray-600 hover:text-indigo-600 transition-colors"
              title={viewMode === 'month' ? 'Vezi ca listă' : 'Vezi calendar'}
            >
              <i className={`fas fa-${viewMode === 'month' ? 'list' : 'calendar'}`}></i>
            </button>
          </div>
        </div>
      )}

      {viewMode === 'month' ? (
        <div>
          {/* Calendar Header */}
          <div className="flex justify-between items-center mb-4">
            <button
              onClick={() => navigateMonth(-1)}
              className="p-2 hover:bg-gray-100 rounded transition-colors"
            >
              <i className="fas fa-chevron-left text-gray-600"></i>
            </button>
            <h4 className="font-medium text-gray-900">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h4>
            <button
              onClick={() => navigateMonth(1)}
              className="p-2 hover:bg-gray-100 rounded transition-colors"
            >
              <i className="fas fa-chevron-right text-gray-600"></i>
            </button>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {dayNames.map(day => (
              <div key={day} className="p-2 text-center text-xs font-medium text-gray-500">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {getCalendarDays().map((day, index) => (
              <div
                key={index}
                className={`
                  p-1 min-h-[3rem] border border-gray-100 rounded-sm
                  ${!day.isCurrentMonth ? 'bg-gray-50 text-gray-400' : 'bg-white'}
                  ${day.isToday ? 'ring-2 ring-indigo-300' : ''}
                  ${day.performances.length > 0 ? 'bg-indigo-50 hover:bg-indigo-100' : ''}
                  transition-colors cursor-default
                `}
              >
                <div className="text-xs font-medium mb-1">{day.date.getDate()}</div>
                {day.performances.length > 0 && (
                  <div className="space-y-1">
                    {day.performances.slice(0, 2).map((perf, i) => (
                      <div
                        key={i}
                        className="text-xs bg-indigo-600 text-white px-1 rounded truncate"
                        title={`${formatPerformanceTime(perf)} - ${perf.hall_name || 'Sală necunoscută'}`}
                      >
                        {formatPerformanceTime(perf)}
                      </div>
                    ))}
                    {day.performances.length > 2 && (
                      <div className="text-xs text-indigo-600 font-medium">
                        +{day.performances.length - 2}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* List View */
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {performances
            .sort((a, b) => new Date(a.performance_date) - new Date(b.performance_date))
            .map((perf, index) => (
              <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center text-sm">
                    <i className="fas fa-calendar text-indigo-500 mr-2"></i>
                    <span className="font-medium">
                      {perf.performance_date ? 
                        new Date(perf.performance_date).toLocaleDateString('ro-RO', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        }) : 'Dată necunoscută'
                      }
                    </span>
                  </div>
                  <div className="flex items-center mt-1 text-xs text-gray-600">
                    {formatPerformanceTime(perf) && (
                      <>
                        <i className="fas fa-clock mr-1"></i>
                        <span className="mr-3">{formatPerformanceTime(perf)}</span>
                      </>
                    )}
                    {perf.hall_name && (
                      <>
                        <i className="fas fa-theater-masks mr-1"></i>
                        <span>{perf.hall_name}</span>
                      </>
                    )}
                  </div>
                  {perf.type_name && (
                    <div className="mt-1">
                      <span className="inline-block px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded-full">
                        {perf.type_name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}
    </StandardCard>
  );
};

export default PerformanceCalendar;
