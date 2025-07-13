import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import workPerformanceService from '../../services/workPerformanceService';

const WorkPerformanceManager = ({ workId, onClose }) => {
  const [performances, setPerformances] = useState([]);
  const [performanceTypes, setPerformanceTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPerformance, setSelectedPerformance] = useState(null);
  const [formData, setFormData] = useState({
    workId: workId || '',
    performerId: '',
    performanceTypeId: '',
    performanceDate: '',
    venue: '',
    notes: '',
    isActive: true
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [performancesResult, typesResult] = await Promise.all([
        workId ? workPerformanceService.getByWorkId(workId) : workPerformanceService.getAll(),
        workPerformanceService.getPerformanceTypes()
      ]);
      setPerformances(Array.isArray(performancesResult?.rows) ? performancesResult.rows : (Array.isArray(performancesResult) ? performancesResult : []));
      setPerformanceTypes(Array.isArray(typesResult?.rows) ? typesResult.rows : (Array.isArray(typesResult) ? typesResult : []));
    } catch (error) {
      toast.error('Failed to load performance data');
      console.error('Error fetching data:', error);
      // Ensure arrays are set even on error
      setPerformances([]);
      setPerformanceTypes([]);
    } finally {
      setLoading(false);
    }
  }, [workId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEditing && selectedPerformance) {
        await workPerformanceService.update(selectedPerformance.id, formData);
        toast.success('Performance relationship updated successfully');
      } else {
        await workPerformanceService.create(formData);
        toast.success('Performance relationship created successfully');
      }
      
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(isEditing ? 'Failed to update performance' : 'Failed to create performance');
      console.error('Error saving performance:', error);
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
      performanceDate: performance.performance_date ? performance.performance_date.split('T')[0] : '',
      venue: performance.venue || '',
      notes: performance.notes || '',
      isActive: performance.is_active
    });
    setIsEditing(true);
  };

  const handleDelete = async (performanceId) => {
    if (!window.confirm('Are you sure you want to delete this performance relationship?')) {
      return;
    }

    try {
      await workPerformanceService.delete(performanceId);
      toast.success('Performance relationship deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete performance');
      console.error('Error deleting performance:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      workId: workId || '',
      performerId: '',
      performanceTypeId: '',
      performanceDate: '',
      venue: '',
      notes: '',
      isActive: true
    });
    setIsEditing(false);
    setSelectedPerformance(null);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {workId ? 'Work Performance Relationships' : 'Performance Relationships Manager'}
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

      {/* Form Section */}
      <div className="mb-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold mb-4">
          {isEditing ? 'Edit Performance Relationship' : 'Add New Performance Relationship'}
        </h3>
        
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {!workId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Work ID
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
              Performer ID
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
              {Array.isArray(performanceTypes) && performanceTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name} {type.description && `- ${type.description}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Performance Date
            </label>
            <input
              type="date"
              name="performanceDate"
              value={formData.performanceDate}
              onChange={handleInputChange}
              placeholder="zi/lună/an"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Venue
            </label>
            <input
              type="text"
              name="venue"
              value={formData.venue}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Performance venue"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Additional notes about this performance"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              name="isActive"
              checked={formData.isActive}
              onChange={handleInputChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label className="ml-2 block text-sm text-gray-700">
              Active
            </label>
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
        <h3 className="text-lg font-semibold mb-4">Current Performance Relationships</h3>
        
        {loading ? (
          <div className="text-center py-4">Loading...</div>
        ) : performances.length === 0 ? (
          <div className="text-center py-4 text-gray-500">No performance relationships found</div>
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
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Venue
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {Array.isArray(performances) && performances.map((performance) => (
                  <tr key={performance.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.work_title || performance.work_name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.performer_name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.performance_type_name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.performance_date && new Date(performance.performance_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {performance.venue || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        performance.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {performance.is_active ? 'Active' : 'Inactive'}
                      </span>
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
