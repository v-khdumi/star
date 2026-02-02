import React, { useState, useEffect, useCallback } from 'react';
import { StandardCard } from '../common';
import apiClient from '../../services/apiClient';

const PersonVariants = ({ personId, showTitle = true, compact = false }) => {
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAll, setShowAll] = useState(false);  const loadPersonVariants = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get(`/integrated/persons/${personId}/variants`);

      if (response.data.success) {
        setVariants(response.data.data || []);
        console.log(`👤 Loaded ${response.data.data?.length || 0} name variants for person ${personId}`);
        // Nu seta eroare dacă nu sunt variante - e normal
      } else {
        // Doar dacă chiar a fost o eroare la server
        console.warn('Server returned success=false for variants:', response.data);
        setVariants([]); // Setează array gol în loc de eroare
      }
    } catch (err) {
      console.error('Error loading person variants:', err);
      // Doar pentru erori reale de rețea/server
      if (err.response && err.response.status !== 404) {
        setError('Eroare la încărcarea variantelor numelui');
      } else {
        // 404 sau alte erori care indică lipsa datelor = nu e o eroare reală
        setVariants([]);
      }
    } finally {
      setLoading(false);
    }
  }, [personId]);

  useEffect(() => {
    if (personId) {
      loadPersonVariants();
    }
  }, [personId, loadPersonVariants]);

  const getVariantDisplayName = (variant) => {
    const firstName = variant.first_name || '';
    const lastName = variant.last_name || '';
    return `${firstName} ${lastName}`.trim();
  };

  const getVariantTypeIcon = (variant) => {
    // Determine variant type based on differences
    const mainName = variants.find(v => v.rank === 1);
    if (!mainName) return 'fas fa-user';
    
    const isFirstNameVariant = variant.first_name !== mainName.first_name;
    const isLastNameVariant = variant.last_name !== mainName.last_name;
    
    if (isFirstNameVariant && isLastNameVariant) return 'fas fa-exchange-alt';
    if (isFirstNameVariant) return 'fas fa-user-edit';
    if (isLastNameVariant) return 'fas fa-signature';
    return 'fas fa-user';
  };

  const getVariantTypeColor = (variant) => {
    if (variant.rank === 1) return 'text-green-600'; // Main variant
    if (variant.rank <= 3) return 'text-blue-600';  // Common variants
    return 'text-gray-600'; // Other variants
  };

  const groupVariantsByType = () => {
    const grouped = {
      main: [],
      firstName: [],
      lastName: [],
      full: []
    };

    const mainVariant = variants.find(v => v.rank === 1);
    if (mainVariant) {
      grouped.main.push(mainVariant);
    }

    variants.filter(v => v.rank !== 1).forEach(variant => {
      if (!mainVariant) {
        grouped.full.push(variant);
        return;
      }

      const isFirstNameVariant = variant.first_name !== mainVariant.first_name;
      const isLastNameVariant = variant.last_name !== mainVariant.last_name;

      if (isFirstNameVariant && isLastNameVariant) {
        grouped.full.push(variant);
      } else if (isFirstNameVariant) {
        grouped.firstName.push(variant);
      } else if (isLastNameVariant) {
        grouped.lastName.push(variant);
      } else {
        grouped.full.push(variant);
      }
    });

    return grouped;
  };

  if (loading && !compact) {
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
            <i className="fas fa-tags text-indigo-500 mr-2"></i>
            Variante nume
          </h3>
        )}
        <div className="animate-pulse space-y-2">
          {Array(3).fill().map((_, i) => (
            <div key={i} className="h-8 bg-gray-200 rounded"></div>
          ))}
        </div>
      </StandardCard>
    );
  }
  if (error && !compact) {
    // Nu afișa erori dacă e doar lipsa variantelor
    return (
      <StandardCard>
        {showTitle && (
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-start">
            <i className="fas fa-tags text-indigo-500 mr-2"></i>
            Variante nume
          </h3>
        )}
        <div className="text-center py-6">
          <i className="fas fa-exclamation-triangle text-gray-400 text-2xl mb-2"></i>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </StandardCard>
    );
  }
    // Nu afișa componenta deloc dacă nu există variante SAU dacă există doar 1 variantă (numele principal)
  if (variants.length === 0 || variants.length === 1) {
    return null;
  }

  if (compact) {
    return (
      <div className="flex flex-wrap gap-1">
        {variants.slice(0, 3).map((variant, index) => (
          <span
            key={variant.id || index}
            className={`inline-block px-2 py-0.5 text-xs rounded-full ${
              variant.rank === 1 
                ? 'bg-green-100 text-green-700' 
                : 'bg-gray-100 text-gray-600'
            }`}
            title={`Rang: ${variant.rank}`}
          >
            {getVariantDisplayName(variant)}
          </span>
        ))}
        {variants.length > 3 && (
          <span className="text-xs text-gray-500 px-2 py-0.5">
            +{variants.length - 3}
          </span>
        )}
      </div>
    );
  }
  const groupedVariants = groupVariantsByType();

  return (
    <StandardCard>
      {showTitle && (
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-gray-700 flex items-start">
            <i className="fas fa-tags text-indigo-500 mr-2"></i>
            Variante nume ({variants.length})
          </h3>
          
          {variants.length > 8 && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
            >
              {showAll ? 'Vezi mai puțin' : 'Vezi toate'}
            </button>
          )}
        </div>
      )}

      {/* Main Variant */}
      {groupedVariants.main.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-gray-500 mb-2 flex items-center">
            <i className="fas fa-award text-green-500 mr-1"></i>
            Numele principal
          </h4>
          <div className="flex flex-wrap gap-2">
            {groupedVariants.main.map((variant, index) => (
              <span
                key={variant.id || index}
                className="inline-flex items-center px-3 py-1.5 bg-green-50 border border-green-200 text-green-800 text-sm font-medium rounded-lg"
              >
                <i className={`${getVariantTypeIcon(variant)} ${getVariantTypeColor(variant)} mr-2 text-xs`}></i>
                {getVariantDisplayName(variant)}
                <span className="ml-2 px-1.5 py-0.5 bg-green-200 text-green-700 text-xs rounded-full">
                  #{variant.rank}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Other Variants */}
      <div className="space-y-3">
        {groupedVariants.firstName.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 mb-2 flex items-center">
              <i className="fas fa-user-edit text-blue-500 mr-1"></i>
              Variante prenume ({groupedVariants.firstName.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {groupedVariants.firstName
                .filter(variant => showAll || variants.indexOf(variant) < 8)
                .map((variant, index) => (
                  <span
                    key={variant.id || index}
                    className="inline-flex items-center px-2 py-1 bg-blue-50 border border-blue-200 text-blue-700 text-xs rounded"
                    title={`Rang: ${variant.rank}`}
                  >
                    <i className={`${getVariantTypeIcon(variant)} mr-1 text-xs`}></i>
                    {getVariantDisplayName(variant)}
                    <span className="ml-1 text-blue-500">#{variant.rank}</span>
                  </span>
                ))}
            </div>
          </div>
        )}

        {groupedVariants.lastName.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 mb-2 flex items-center">
              <i className="fas fa-signature text-orange-500 mr-1"></i>
              Variante nume familie ({groupedVariants.lastName.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {groupedVariants.lastName
                .filter(variant => showAll || variants.indexOf(variant) < 8)
                .map((variant, index) => (
                  <span
                    key={variant.id || index}
                    className="inline-flex items-center px-2 py-1 bg-orange-50 border border-orange-200 text-orange-700 text-xs rounded"
                    title={`Rang: ${variant.rank}`}
                  >
                    <i className={`${getVariantTypeIcon(variant)} mr-1 text-xs`}></i>
                    {getVariantDisplayName(variant)}
                    <span className="ml-1 text-orange-500">#{variant.rank}</span>
                  </span>
                ))}
            </div>
          </div>
        )}

        {groupedVariants.full.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 mb-2 flex items-center">
              <i className="fas fa-exchange-alt text-purple-500 mr-1"></i>
              Alte variante ({groupedVariants.full.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {groupedVariants.full
                .filter(variant => showAll || variants.indexOf(variant) < 8)
                .map((variant, index) => (
                  <span
                    key={variant.id || index}
                    className="inline-flex items-center px-2 py-1 bg-purple-50 border border-purple-200 text-purple-700 text-xs rounded"
                    title={`Rang: ${variant.rank}`}
                  >
                    <i className={`${getVariantTypeIcon(variant)} mr-1 text-xs`}></i>
                    {getVariantDisplayName(variant)}
                    <span className="ml-1 text-purple-500">#{variant.rank}</span>
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Usage Statistics */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-xs text-gray-500">Total variante</p>
            <p className="text-sm font-semibold text-gray-900">{variants.length}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Variante prenume</p>
            <p className="text-sm font-semibold text-blue-600">{groupedVariants.firstName.length}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Variante nume</p>
            <p className="text-sm font-semibold text-orange-600">{groupedVariants.lastName.length}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Rang maxim</p>
            <p className="text-sm font-semibold text-purple-600">
              {Math.max(...variants.map(v => v.rank || 0))}
            </p>
          </div>
        </div>
        
        <div className="mt-3 text-center">
          <p className="text-xs text-gray-500">
            Variantele sunt ordonate după relevanță (rang 1 = principală)
          </p>
        </div>
      </div>
    </StandardCard>
  );
};

export default PersonVariants;
