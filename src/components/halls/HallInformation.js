import React, { useState, useEffect, useCallback } from 'react';
import { StandardCard } from '../common';
import apiClient from '../../services/apiClient';

const HallInformation = ({ institutionId, productionId, showTitle = true, compact = false }) => {
  const [halls, setHalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedHall, setSelectedHall] = useState(null);  const loadHalls = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get(`/api/integrated/institutions/${institutionId}/halls`);

      if (response.data.success) {
        setHalls(response.data.data || []);
        console.log(`🏛️ Loaded ${response.data.data?.length || 0} halls for institution ${institutionId}`);
      } else {
        // Nu afișa eroare dacă nu sunt date disponibile
        setHalls([]);
        console.log(`ℹ️ No halls available for institution ${institutionId}`);
      }
    } catch (err) {
      console.error('Error loading halls:', err);
      // Nu afișa eroare pentru 404 sau lipsa datelor
      if (err.response?.status === 404 || err.response?.status === 500) {
        setHalls([]);
        console.log(`ℹ️ Halls data not available for institution ${institutionId}`);
      } else {
        setError('Eroare la încărcarea informațiilor despre săli');
      }
    } finally {
      setLoading(false);
    }
  }, [institutionId]);

  useEffect(() => {
    if (institutionId) {
      loadHalls();
    }
  }, [institutionId, loadHalls]);

  const getHallCapacityIcon = (capacity) => {
    if (!capacity) return 'fas fa-chair';
    if (capacity < 100) return 'fas fa-chair';
    if (capacity < 500) return 'fas fa-chairs';
    if (capacity < 1000) return 'fas fa-building';
    return 'fas fa-landmark';
  };

  const getHallCapacityColor = (capacity) => {
    if (!capacity) return 'text-gray-500';
    if (capacity < 100) return 'text-green-600';
    if (capacity < 500) return 'text-blue-600';
    if (capacity < 1000) return 'text-orange-600';
    return 'text-red-600';
  };

  if (loading && !compact) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
            Săli / Scene
          </h3>
        )}
        <div className="animate-pulse space-y-3">
          {Array(2).fill().map((_, i) => (
            <div key={i} className="p-3 border rounded-lg">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </StandardCard>
    );
  }

  if (error && !compact) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
            Săli / Scene
          </h3>
        )}
        <div className="text-center py-6">
          <i className="fas fa-exclamation-triangle text-gray-400 text-2xl mb-2"></i>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </StandardCard>
    );
  }
  if (halls.length === 0) {
    // Hide the entire section when no hall information is available
    return null;
  }

  if (compact) {
    // Compact view for inline display
    return (
      <div className="flex flex-wrap gap-2">
        {halls.slice(0, 3).map((hall) => (
          <div
            key={hall.id}
            className="inline-flex items-center px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs"
            title={`${hall.name} ${hall.name_en ? `(${hall.name_en})` : ''}`}
          >
            <i className="fas fa-theater-masks mr-1 text-xs"></i>
            <span className="truncate max-w-24">{hall.name}</span>
          </div>
        ))}
        {halls.length > 3 && (
          <span className="text-xs text-gray-500 px-2 py-1">
            +{halls.length - 3} săli
          </span>
        )}
      </div>
    );
  }

  return (
    <StandardCard>
      {showTitle && (
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
          <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
          Săli / Scene ({halls.length})
        </h3>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {halls.map((hall) => (
          <div
            key={hall.id}
            className={`p-4 border border-gray-200 rounded-lg bg-white hover:border-indigo-300 hover:shadow-sm transition-all cursor-pointer ${
              selectedHall?.id === hall.id ? 'border-indigo-500 bg-indigo-50' : ''
            }`}
            onClick={() => setSelectedHall(selectedHall?.id === hall.id ? null : hall)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-indigo-600 text-sm truncate">
                  {hall.name}
                </h4>
                
                {hall.name_en && (
                  <p className="text-xs text-gray-500 italic truncate mt-1">
                    {hall.name_en}
                  </p>
                )}

                <div className="mt-2 space-y-1">
                  {hall.capacity && (
                    <div className="flex items-center text-xs text-gray-600">
                      <i className={`${getHallCapacityIcon(hall.capacity)} ${getHallCapacityColor(hall.capacity)} mr-2`}></i>
                      <span>{hall.capacity} locuri</span>
                    </div>
                  )}

                  {hall.stage_type && (
                    <div className="flex items-center text-xs text-gray-600">
                      <i className="fas fa-shapes text-gray-500 mr-2"></i>
                      <span>{hall.stage_type}</span>
                    </div>
                  )}

                  {hall.technical_specs && (
                    <div className="flex items-center text-xs text-gray-600">
                      <i className="fas fa-cogs text-gray-500 mr-2"></i>
                      <span className="truncate">Echipament tehnic</span>
                    </div>
                  )}
                </div>

                {hall.code && (
                  <div className="mt-2">
                    <span className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                      {hall.code}
                    </span>
                  </div>
                )}
              </div>

              <div className="ml-2 flex items-center text-gray-400">
                <i className={`fas fa-chevron-${selectedHall?.id === hall.id ? 'up' : 'down'} text-xs`}></i>
              </div>
            </div>

            {/* Expanded Details */}
            {selectedHall?.id === hall.id && (
              <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
                {hall.description && (
                  <div>
                    <p className="text-xs font-medium text-gray-700 mb-1">Descriere:</p>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {hall.description}
                    </p>
                  </div>
                )}

                {hall.technical_specs && (
                  <div>
                    <p className="text-xs font-medium text-gray-700 mb-1">Specificații tehnice:</p>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {hall.technical_specs}
                    </p>
                  </div>
                )}

                {hall.accessibility_features && (
                  <div>
                    <p className="text-xs font-medium text-gray-700 mb-1">Accesibilitate:</p>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {hall.accessibility_features}
                    </p>
                  </div>
                )}

                {hall.performance_count > 0 && (
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <span className="text-xs text-gray-500">
                      {hall.performance_count} reprezentații înregistrate
                    </span>
                    <i className="fas fa-chart-bar text-gray-400 text-xs"></i>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick Stats */}
      {halls.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-xs text-gray-500">Total săli</p>
              <p className="text-sm font-semibold text-gray-900">{halls.length}</p>
            </div>
            
            <div>
              <p className="text-xs text-gray-500">Capacitate totală</p>
              <p className="text-sm font-semibold text-gray-900">
                {halls.reduce((sum, hall) => sum + (hall.capacity || 0), 0).toLocaleString()} locuri
              </p>
            </div>
            
            <div>
              <p className="text-xs text-gray-500">Cea mai mare sală</p>
              <p className="text-sm font-semibold text-gray-900">
                {Math.max(...halls.map(h => h.capacity || 0)).toLocaleString()} locuri
              </p>
            </div>
            
            <div>
              <p className="text-xs text-gray-500">Cu echipament</p>
              <p className="text-sm font-semibold text-gray-900">
                {halls.filter(h => h.technical_specs).length}
              </p>
            </div>
          </div>
        </div>
      )}
    </StandardCard>
  );
};

export default HallInformation;
