import React, { useState, useEffect } from 'react';
import productionService from '../../services/productionService';

const ProductionHierarchyViewer = ({ productionId }) => {
  const [hierarchy, setHierarchy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedNodes, setExpandedNodes] = useState(new Set());  useEffect(() => {
    const loadHierarchy = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await productionService.getHierarchy(productionId);
        setHierarchy(response);
        
        // Auto-expand all descendant nodes for better visibility
        if (response && response.descendants) {
          const getAllIds = (nodes) => {
            let ids = [];
            nodes.forEach(node => {
              ids.push(node.id);
              if (node.children) {
                ids = ids.concat(getAllIds(node.children));
              }
            });
            return ids;
          };
          
          const allIds = getAllIds(response.descendants);
          setExpandedNodes(new Set(allIds));
        }
        
        console.log('✅ Production hierarchy loaded:', response);
      } catch (err) {
        console.error('❌ Error loading production hierarchy:', err);
        setError('Eroare la încărcarea structurii spectacolului.');
      }
      setLoading(false);
    };

    if (productionId) {
      loadHierarchy();
    }
  }, [productionId]);

  const loadHierarchy = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await productionService.getHierarchy(productionId);
      setHierarchy(response);
      console.log('✅ Production hierarchy loaded:', response);
    } catch (err) {
      console.error('❌ Error loading production hierarchy:', err);
      setError('Eroare la încărcarea structurii spectacolului.');
    }
    setLoading(false);
  };

  const toggleExpand = (nodeId) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const renderHierarchyNode = (node, level = 0) => {
    if (!node) return null;

    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const isCurrent = node.id === parseInt(productionId);

    return (
      <div key={node.id} className="hierarchy-node">
        <div 
          className={`flex items-center py-2 px-3 rounded-md mb-1 transition-colors ${
            isCurrent 
              ? 'bg-blue-50 border-l-4 border-blue-500 font-medium text-blue-900' 
              : 'hover:bg-gray-50'
          }`}
          style={{ marginLeft: `${level * 24}px` }}
        >
          {hasChildren && (
            <button
              onClick={() => toggleExpand(node.id)}
              className="mr-2 w-4 h-4 flex items-center justify-center text-gray-500 hover:text-gray-700"
            >
              <i className={`fas fa-chevron-${isExpanded ? 'down' : 'right'} text-xs`}></i>
            </button>
          )}
          
          {!hasChildren && (
            <div className="mr-2 w-4 h-4"></div>
          )}

          <div className="flex items-center flex-1">
            <i className="fas fa-theater-masks text-gray-400 mr-2"></i>
            <div className="flex-1">
              <div className={`text-sm ${isCurrent ? 'font-semibold' : 'font-medium'}`}>
                {node.title || node.name}
              </div>
              {node.premiere_date && (
                <div className="text-xs text-gray-500">
                  Premiera: {new Date(node.premiere_date).toLocaleDateString()}
                </div>
              )}
              {node.venue && (
                <div className="text-xs text-gray-500">
                  Locație: {node.venue}
                </div>
              )}
            </div>
            
            {isCurrent && (
              <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full">
                Curent
              </span>
            )}
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="children">
            {node.children.map(child => renderHierarchyNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const renderAncestors = (ancestors) => {
    if (!ancestors || ancestors.length === 0) return null;

    return (
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
          <i className="fas fa-arrow-up text-gray-500 mr-2"></i>
          Spectacole părinte
        </h4>
        <div className="bg-gray-50 rounded-lg p-3">
          {ancestors.map((ancestor, index) => (
            <div key={ancestor.id} className="flex items-center py-1">
              {index > 0 && (
                <i className="fas fa-chevron-right text-gray-400 mx-2 text-xs"></i>
              )}
              <i className="fas fa-theater-masks text-gray-400 mr-2"></i>
              <span className="text-sm text-gray-700">{ancestor.title || ancestor.name}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };
  const renderDescendants = (descendants) => {
    if (!descendants || descendants.length === 0) return null;

    return (
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
          <i className="fas fa-arrow-down text-gray-500 mr-2"></i>
          Spectacole derivate
        </h4>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          {descendants.map(descendant => renderHierarchyNode(descendant, 0))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="inline-flex items-center">
          <i className="fas fa-spinner fa-spin text-gray-400 mr-2"></i>
          <span className="text-gray-500">Încărcăm structura spectacolului...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 bg-red-50 border border-red-200 rounded-lg p-4">
          <i className="fas fa-exclamation-triangle mr-2"></i>
          {error}
        </div>
        <button
          onClick={loadHierarchy}
          className="mt-3 text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          Încearcă din nou
        </button>
      </div>
    );
  }

  if (!hierarchy) {
    return (
      <div className="text-center py-8">
        <i className="fas fa-sitemap text-gray-300 text-3xl mb-3"></i>
        <p className="text-gray-500">Nu sunt disponibile informații despre structura spectacolului.</p>
      </div>
    );
  }

  const { ancestors, descendants, current } = hierarchy;
  const hasAncestors = ancestors && ancestors.length > 0;
  const hasDescendants = descendants && descendants.length > 0;

  if (!hasAncestors && !hasDescendants) {
    return (
      <div className="text-center py-8">
        <i className="fas fa-sitemap text-gray-300 text-3xl mb-3"></i>
        <p className="text-gray-500">
          Acest spectacol nu face parte dintr-o structură ierarhică.
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Nu există spectacole părinte sau derivate conectate.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Production Info */}
      {current && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-blue-900 mb-2 flex items-center">
            <i className="fas fa-play-circle text-blue-600 mr-2"></i>
            Spectacolul curent
          </h4>
          <div className="text-sm text-blue-800">
            <div className="font-medium">{current.title || current.name}</div>
            {current.venue && (
              <div className="text-xs text-blue-700 mt-1">Locație: {current.venue}</div>
            )}
          </div>
        </div>
      )}

      {/* Ancestors */}
      {hasAncestors && renderAncestors(ancestors)}

      {/* Descendants */}
      {hasDescendants && renderDescendants(descendants)}

      {/* Legend */}
      <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
        <h5 className="text-xs font-semibold text-gray-700 mb-2">Legendă:</h5>
        <div className="flex flex-wrap gap-4 text-xs text-gray-600">
          <div className="flex items-center">
            <i className="fas fa-arrow-up text-gray-400 mr-1"></i>
            <span>Spectacole părinte (sursa originală)</span>
          </div>
          <div className="flex items-center">
            <i className="fas fa-arrow-down text-gray-400 mr-1"></i>
            <span>Spectacole derivate (adaptări, reprize)</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-blue-100 border-l-2 border-blue-500 mr-1"></div>
            <span>Spectacolul curent vizualizat</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionHierarchyViewer;
