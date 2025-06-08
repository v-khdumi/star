import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import productionService from '../../services/productionService';

const ProductionHierarchyViewer = ({ productionId, onClose }) => {
  const [hierarchy, setHierarchy] = useState([]);
  const [rootProductions, setRootProductions] = useState([]);
  const [selectedProduction, setSelectedProduction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showFullHierarchy, setShowFullHierarchy] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState(new Set());

  useEffect(() => {
    if (productionId) {
      fetchHierarchy();
    } else {
      fetchRootProductions();
    }
  }, [productionId]);

  const fetchHierarchy = async () => {
    setLoading(true);
    try {
      const result = await productionService.getHierarchy(productionId);
      setHierarchy(result.rows || result);
      
      // Also fetch the current production details
      const production = await productionService.getById(productionId);
      setSelectedProduction(production);
    } catch (error) {
      toast.error('Failed to load production hierarchy');
      console.error('Error fetching hierarchy:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRootProductions = async () => {
    setLoading(true);
    try {
      const result = await productionService.getRoots();
      setRootProductions(result.rows || result);
    } catch (error) {
      toast.error('Failed to load root productions');
      console.error('Error fetching root productions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChildren = async (parentId) => {
    try {
      const children = await productionService.getChildren(parentId);
      return children.rows || children;
    } catch (error) {
      console.error('Error fetching children:', error);
      return [];
    }
  };

  const fetchParent = async (childId) => {
    try {
      const parent = await productionService.getParent(childId);
      return parent;
    } catch (error) {
      console.error('Error fetching parent:', error);
      return null;
    }
  };

  const toggleExpanded = (nodeId) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const renderHierarchyNode = (node, level = 0) => {
    const hasChildren = node.children_count > 0;
    const isExpanded = expandedNodes.has(node.id);
    
    return (
      <div key={node.id} className="mb-2">
        <div 
          className={`flex items-center p-3 rounded-lg border cursor-pointer hover:bg-gray-50 ${
            selectedProduction?.id === node.id ? 'bg-blue-50 border-blue-300' : 'border-gray-200'
          }`}
          style={{ marginLeft: `${level * 20}px` }}
          onClick={() => setSelectedProduction(node)}
        >
          {hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpanded(node.id);
              }}
              className="mr-2 text-gray-400 hover:text-gray-600"
            >
              {isExpanded ? '▼' : '▶'}
            </button>
          )}
          
          <div className="flex-1">
            <div className="font-medium text-gray-900">{node.title}</div>
            <div className="text-sm text-gray-500">
              {node.institution_name && (
                <span className="mr-4">🏛️ {node.institution_name}</span>
              )}
              {node.premiere_date && (
                <span className="mr-4">📅 {new Date(node.premiere_date).toLocaleDateString()}</span>
              )}
              {hasChildren && (
                <span className="text-blue-600">👥 {node.children_count} children</span>
              )}
            </div>
          </div>
          
          <div className="text-sm text-gray-400">
            Level {node.level || level}
          </div>
        </div>
        
        {isExpanded && hasChildren && (
          <ChildrenLoader parentId={node.id} level={level + 1} />
        )}
      </div>
    );
  };

  const ChildrenLoader = ({ parentId, level }) => {
    const [children, setChildren] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
      const loadChildren = async () => {
        setLoading(true);
        try {
          const childrenData = await fetchChildren(parentId);
          setChildren(childrenData);
        } catch (error) {
          console.error('Error loading children:', error);
        } finally {
          setLoading(false);
        }
      };

      loadChildren();
    }, [parentId]);

    if (loading) {
      return (
        <div className="ml-8 text-gray-500 text-sm py-2">
          Loading children...
        </div>
      );
    }

    return (
      <div>
        {children.map(child => renderHierarchyNode(child, level))}
      </div>
    );
  };

  const renderProductionDetails = () => {
    if (!selectedProduction) {
      return (
        <div className="text-center text-gray-500 py-8">
          Select a production to view details
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="border-b pb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {selectedProduction.title}
          </h3>
          {selectedProduction.work_title && (
            <p className="text-gray-600">Based on: {selectedProduction.work_title}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <strong>Institution:</strong> {selectedProduction.institution_name || 'N/A'}
          </div>
          <div>
            <strong>Premiere Date:</strong> {
              selectedProduction.premiere_date 
                ? new Date(selectedProduction.premiere_date).toLocaleDateString()
                : 'N/A'
            }
          </div>
          {selectedProduction.venue && (
            <div>
              <strong>Venue:</strong> {selectedProduction.venue}
            </div>
          )}
          {selectedProduction.city && (
            <div>
              <strong>City:</strong> {selectedProduction.city}
            </div>
          )}
        </div>

        {selectedProduction.description && (
          <div>
            <strong>Description:</strong>
            <p className="mt-1 text-gray-700">{selectedProduction.description}</p>
          </div>
        )}

        <div className="flex gap-2 pt-4 border-t">
          <button
            onClick={() => window.open(`/productions/${selectedProduction.id}`, '_blank')}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm"
          >
            View Full Details
          </button>
          {selectedProduction.children_count > 0 && (
            <button
              onClick={() => toggleExpanded(selectedProduction.id)}
              className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 text-sm"
            >
              {expandedNodes.has(selectedProduction.id) ? 'Collapse' : 'Expand'} Children
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          Production Hierarchy {productionId ? `- ${selectedProduction?.title || 'Loading...'}` : 'Browser'}
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl"
            aria-label="Close"
          >
            ×
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="mb-6 flex gap-4 items-center">
        <button
          onClick={() => setShowFullHierarchy(!showFullHierarchy)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
        >
          {showFullHierarchy ? 'Show Selected Only' : 'Show Full Hierarchy'}
        </button>
        
        <button
          onClick={() => {
            setExpandedNodes(new Set());
            setSelectedProduction(null);
          }}
          className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
        >
          Collapse All
        </button>

        {productionId && (
          <button
            onClick={fetchHierarchy}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
          >
            Refresh
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hierarchy Tree */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {productionId ? 'Production Hierarchy' : 'Root Productions'}
          </h3>
          
          <div className="max-h-96 overflow-y-auto border rounded-lg p-4">
            {loading ? (
              <div className="text-center py-4">Loading...</div>
            ) : productionId && hierarchy.length > 0 ? (
              <div>
                {showFullHierarchy ? (
                  hierarchy.map(node => renderHierarchyNode(node))
                ) : (
                  hierarchy
                    .filter(node => node.id === parseInt(productionId) || node.level === 0)
                    .map(node => renderHierarchyNode(node))
                )}
              </div>
            ) : !productionId && rootProductions.length > 0 ? (
              <div>
                {rootProductions.map(node => renderHierarchyNode(node))}
              </div>
            ) : (
              <div className="text-center text-gray-500">
                {productionId ? 'No hierarchy data found' : 'No root productions found'}
              </div>
            )}
          </div>
        </div>

        {/* Production Details */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Production Details
          </h3>
          
          <div className="border rounded-lg p-4 max-h-96 overflow-y-auto">
            {renderProductionDetails()}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      {(hierarchy.length > 0 || rootProductions.length > 0) && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-md font-semibold mb-2">Quick Stats</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-medium">Total Nodes:</span>{' '}
              {productionId ? hierarchy.length : rootProductions.length}
            </div>
            <div>
              <span className="font-medium">Expanded:</span>{' '}
              {expandedNodes.size}
            </div>
            {hierarchy.length > 0 && (
              <>
                <div>
                  <span className="font-medium">Max Level:</span>{' '}
                  {Math.max(...hierarchy.map(n => n.level || 0))}
                </div>
                <div>
                  <span className="font-medium">Root Nodes:</span>{' '}
                  {hierarchy.filter(n => (n.level || 0) === 0).length}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductionHierarchyViewer;
