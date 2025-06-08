import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import workPerformanceService from '../../services/workPerformanceService';

const WorkPerformanceManager = ({ workId, onClose }) => {
  const [performances, setPerformances] = useState([]);
  const [performanceTypes, setPerformanceTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPerformance, setSelectedPerformance] = useState(null);
  const [searchFilters, setSearchFilters] = useState({
    workTitle: '',
    performerName: '',
    performanceType: '',
    creationYear: '',
    nationality: ''
  });
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  
  const [formData, setFormData] = useState({
    workId: workId || '',
    performerId: '',
    performanceTypeId: '',
    personVariantId: '',
    rank: 1,
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, [workId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [performancesResult, typesResult] = await Promise.all([
        workId ? workPerformanceService.getByWorkId(workId) : workPerformanceService.getAll(),
        workPerformanceService.getPerformanceTypes()
      ]);
      setPerformances(performancesResult.rows || performancesResult);
      setPerformanceTypes(typesResult.rows || typesResult);
    } catch (error) {
      toast.error('Failed to load work performance data');
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const results = await workPerformanceService.search(searchFilters);
      setPerformances(results.rows || results);
    } catch (error) {
      toast.error('Failed to search work performances');
      console.error('Error searching:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchFilters({
      workTitle: '',
      performerName: '',
      performanceType: '',
      creationYear: '',
      nationality: ''
    });
    fetchData();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        rank: parseInt(formData.rank) || 1,
        personVariantId: formData.personVariantId || null
      };

      if (isEditing && selectedPerformance) {
        await workPerformanceService.update(selectedPerformance.id, submitData);
        toast.success('Work performance updated successfully');
      } else {
        await workPerformanceService.create(submitData);
        toast.success('Work performance created successfully');
      }
      
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(isEditing ? 'Failed to update work performance' : 'Failed to create work performance');
      console.error('Error saving work performance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (performance) => {
    setSelectedPerformance(performance);
    setFormData({
      workId: performance.work_id,
      performerId: performance.performer_id,
      performanceTypeId: performance.performance_type_id,
      personVariantId: performance.person_variant_id || '',
      rank: performance.rank || 1,
      notes: performance.notes || ''
    });
    setIsEditing(true);
  };

  const handleDelete = async (performanceId) => {
    if (!window.confirm('Are you sure you want to delete this work performance relationship?')) {
      return;
    }

    try {
      await workPerformanceService.delete(performanceId);
      toast.success('Work performance deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete work performance');
      console.error('Error deleting performance:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      workId: workId || '',
      performerId: '',
      performanceTypeId: '',
      personVariantId: '',
      rank: 1,
      notes: ''
    });
    setIsEditing(false);
    setSelectedPerformance(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setSearchFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {workId ? 'Work Performance Relationships' : 'Work Performance Manager'}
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

      {/* Advanced Search Section */}
      {!workId && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Search Work Performances</h3>
            <button
              onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
              className="text-blue-600 hover:text-blue-800"
            >
              {showAdvancedSearch ? 'Hide' : 'Show'} Advanced Search
            </button>
          </div>
          
          {showAdvancedSearch && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <input
                type="text"
                name="workTitle"
                placeholder="Work title..."
                value={searchFilters.workTitle}
                onChange={handleFilterChange}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                name="performerName"
                placeholder="Performer name..."
                value={searchFilters.performerName}
                onChange={handleFilterChange}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                name="performanceType"
                value={searchFilters.performanceType}
                onChange={handleFilterChange}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All performance types</option>
                {performanceTypes.map((type) => (
                  <option key={type.id} value={type.name}>
                    {type.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                name="creationYear"
                placeholder="Creation year..."
                value={searchFilters.creationYear}
                onChange={handleFilterChange}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                name="nationality"
                placeholder="Nationality..."
                value={searchFilters.nationality}
                onChange={handleFilterChange}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
          
          <div className="flex gap-2">
            <button
              onClick={handleSearch}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              Search
            </button>
            <button
              onClick={clearSearch}
              className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Form Section */}
      <div className="mb-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold mb-4">
          {isEditing ? 'Edit Work Performance' : 'Add New Work Performance'}
        </h3>
        
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {!workId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Work ID *
              </label>
              <input
                type="text"
                name="workId"
                value={formData.workId}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter work ID"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Performer ID *
            </label>
            <input
              type="text"
              name="performerId"
              value={formData.performerId}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter performer ID"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Performance Type *
            </label>
            <select
              name="performanceTypeId"
              value={formData.performanceTypeId}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select performance type</option>
              {performanceTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name} {type.description && `- ${type.description}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Person Variant ID
            </label>
            <input
              type="text"
              name="personVariantId"
              value={formData.personVariantId}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Optional person variant ID"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rank
            </label>
            <input
              type="number"
              name="rank"
              value={formData.rank}
              onChange={handleInputChange}
              min="1"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Optional notes about this performance..."
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? 'Saving...' : (isEditing ? 'Update' : 'Add')}
            </button>
            
            {isEditing && (
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Performances List */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Work Performance Relationships</h3>
        
        {loading ? (
          <div className="text-center py-4">Loading...</div>
        ) : performances.length === 0 ? (
          <div className="text-center py-4 text-gray-500">No work performance relationships found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Work
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Performer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Performance Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Variant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {performances.map((performance) => (
                  <tr key={performance.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div>
                        <div className="font-medium">{performance.work_title}</div>
                        {performance.original_title && (
                          <div className="text-gray-500 text-xs">{performance.original_title}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div>
                        <div className="font-medium">
                          {performance.first_name} {performance.last_name}
                        </div>
                        {performance.nationality && (
                          <div className="text-gray-500 text-xs">{performance.nationality}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.performance_type_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.rank}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.variant_name || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleEdit(performance)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(performance.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkPerformanceManager;
