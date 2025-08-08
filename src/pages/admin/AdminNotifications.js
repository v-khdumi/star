import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/common/AdminLayout';
import apiClient from '../../services/apiClient';

const AdminNotifications = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('notifications');
  
  // Notifications state
  const [notifications, setNotifications] = useState([]);
  const [notificationCounts, setNotificationCounts] = useState({ unread: 0, read: 0 });
  
  // Vocabulary requests state
  const [vocabularyRequests, setVocabularyRequests] = useState([]);
  const [vocabularyPagination, setVocabularyPagination] = useState({ page: 1, total: 0 });
  
  // Content approvals state
  const [contentApprovals, setContentApprovals] = useState([]);
  const [contentPagination, setContentPagination] = useState({ page: 1, total: 0 });
  
  // Filters
  const [notificationFilter, setNotificationFilter] = useState('all');
  const [vocabularyFilter, setVocabularyFilter] = useState('all');
  const [contentFilter, setContentFilter] = useState('all');  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const response = await apiClient.get(`/admin/notifications?status=${notificationFilter}&limit=50`);
      
      if (response?.data?.success) {
        setNotifications(response.data.data || []);
        setNotificationCounts(response.data.counts || { unread: 0, read: 0 });
      } else {
        setError('Failed to fetch notifications');
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setError('Error loading notifications');
    }
  }, [notificationFilter]);  // Fetch vocabulary requests
  const fetchVocabularyRequests = useCallback(async (page = 1) => {
    try {
      const response = await apiClient.get(`/admin/vocabulary-requests?status=${vocabularyFilter}&page=${page}&limit=20`);
      
      if (response?.data?.success) {
        setVocabularyRequests(response.data.data || []);
        setVocabularyPagination(response.data.pagination || { page: 1, total: 0 });
      } else {
        setError('Failed to fetch vocabulary requests');
      }
    } catch (error) {
      console.error('Error fetching vocabulary requests:', error);
      setError('Error loading vocabulary requests');
    }
  }, [vocabularyFilter]);  // Fetch content approvals
  const fetchContentApprovals = useCallback(async (page = 1) => {
    try {
      const response = await apiClient.get(`/admin/content-approvals?status=${contentFilter}&page=${page}&limit=20`);
      
      if (response?.data?.success) {
        setContentApprovals(response.data.data || []);
        setContentPagination(response.data.pagination || { page: 1, total: 0 });
      } else {
        setError('Failed to fetch content approvals');
      }
    } catch (error) {
      console.error('Error fetching content approvals:', error);
      setError('Error loading content approvals');
    }  }, [contentFilter]);

  // Load data on component mount and filter changes
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      
      try {
        if (activeTab === 'notifications') {
          await fetchNotifications();
        } else if (activeTab === 'vocabulary') {
          await fetchVocabularyRequests();
        } else if (activeTab === 'content') {
          await fetchContentApprovals();
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [activeTab, notificationFilter, vocabularyFilter, contentFilter, fetchNotifications, fetchVocabularyRequests, fetchContentApprovals]);
  // Mark notification as read
  const markAsRead = async (notificationId) => {
    try {
      const response = await apiClient.post(`/admin/notifications/${notificationId}/read`);
      
      if (response?.data?.success) {
        await fetchNotifications(); // Refresh notifications
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };
  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const response = await apiClient.post('/admin/notifications/mark-all-read');
      
      if (response?.data?.success) {
        await fetchNotifications(); // Refresh notifications
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };
  // Approve vocabulary request
  const approveVocabularyRequest = async (requestId, reviewNotes = '') => {
    try {
      const response = await apiClient.post(`/admin/vocabulary-requests/${requestId}/approve`, {
        review_notes: reviewNotes
      });
      
      if (response?.data?.success) {
        await fetchVocabularyRequests(vocabularyPagination.page); // Refresh list
        await fetchNotifications(); // Refresh notifications
      } else {
        setError(response?.data?.error || 'Failed to approve request');
      }
    } catch (error) {
      console.error('Error approving vocabulary request:', error);
      setError('Error approving request');
    }
  };
  // Reject vocabulary request
  const rejectVocabularyRequest = async (requestId, reviewNotes = '') => {
    try {
      const response = await apiClient.post(`/admin/vocabulary-requests/${requestId}/reject`, {
        review_notes: reviewNotes
      });
      
      if (response?.data?.success) {
        await fetchVocabularyRequests(vocabularyPagination.page); // Refresh list
        await fetchNotifications(); // Refresh notifications
      } else {
        setError(response?.data?.error || 'Failed to reject request');
      }
    } catch (error) {
      console.error('Error rejecting vocabulary request:', error);
      setError('Error rejecting request');
    }
  };
  // Approve content
  const approveContent = async (requestId, reviewNotes = '') => {
    try {
      const response = await apiClient.post(`/admin/content-approvals/${requestId}/approve`, {
        review_notes: reviewNotes
      });
      
      if (response?.data?.success) {
        await fetchContentApprovals(contentPagination.page); // Refresh list
        await fetchNotifications(); // Refresh notifications
      } else {
        setError(response?.data?.error || 'Failed to approve content');
      }
    } catch (error) {
      console.error('Error approving content:', error);
      setError('Error approving content');
    }
  };
  // Reject content
  const rejectContent = async (requestId, reviewNotes = '') => {
    try {
      const response = await apiClient.post(`/admin/content-approvals/${requestId}/reject`, {
        review_notes: reviewNotes
      });
      
      if (response?.data?.success) {
        await fetchContentApprovals(contentPagination.page); // Refresh list
        await fetchNotifications(); // Refresh notifications
      } else {
        setError(response?.data?.error || 'Failed to reject content');
      }
    } catch (error) {
      console.error('Error rejecting content:', error);
      setError('Error rejecting content');
    }
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('ro-RO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get status badge class
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'unread':
        return 'bg-blue-100 text-blue-800';
      case 'read':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const renderTabContent = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          <span className="ml-2 text-gray-600">Se încarcă...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <i className="fas fa-exclamation-circle text-red-400"></i>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Eroare</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'notifications':
        return renderNotifications();
      case 'vocabulary':
        return renderVocabularyRequests();
      case 'content':
        return renderContentApprovals();
      default:
        return null;
    }
  };

  const renderNotifications = () => (
    <div className="space-y-4">      {/* Filter and actions */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex items-center space-x-4">
          <select
            value={notificationFilter}
            onChange={(e) => setNotificationFilter(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 w-full sm:w-auto text-sm"
          >
            <option value="all">Toate notificările</option>
            <option value="unread">Necitite ({notificationCounts.unread})</option>
            <option value="read">Citite ({notificationCounts.read})</option>
          </select>
        </div>
        
        {notificationCounts.unread > 0 && (
          <button
            onClick={markAllAsRead}
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 transition-colors w-full sm:w-auto text-sm"
          >
            <i className="fas fa-check-double mr-2"></i>
            <span className="sm:hidden">Toate ca citite</span>
            <span className="hidden sm:inline">Marchează toate ca citite</span>
          </button>
        )}
      </div>

      {/* Notifications list */}
      {notifications.length === 0 ? (
        <div className="text-center py-12">
          <i className="fas fa-bell-slash text-gray-400 text-4xl mb-4"></i>
          <p className="text-gray-500">Nu există notificări</p>
        </div>
      ) : (        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`border rounded-lg p-4 ${
                notification.status === 'unread' 
                  ? 'bg-blue-50 border-blue-200' 
                  : 'bg-white border-gray-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                    <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">{notification.title}</h4>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(notification.status)}`}>
                        {notification.status === 'unread' ? 'Necitit' : 'Citit'}
                      </span>
                      {notification.priority === 'urgent' && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          Urgent
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-700 mb-2 text-sm">{notification.message}</p>
                  <p className="text-xs sm:text-sm text-gray-500">
                    {formatDate(notification.created_at)}
                    {notification.created_by_name && ` • De la: ${notification.created_by_name}`}
                  </p>
                </div>
                
                {notification.status === 'unread' && (
                  <button
                    onClick={() => markAsRead(notification.id)}
                    className="text-sm text-primary-600 hover:text-primary-800 whitespace-nowrap self-start sm:ml-4"
                  >
                    <i className="fas fa-check mr-1 sm:hidden"></i>
                    <span className="sm:hidden">Citit</span>
                    <span className="hidden sm:inline">Marchează ca citit</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderVocabularyRequests = () => (
    <div className="space-y-4">      {/* Filter */}
      <div className="flex items-center space-x-4">
        <select
          value={vocabularyFilter}
          onChange={(e) => setVocabularyFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 w-full sm:w-auto text-sm"
        >
          <option value="all">Toate cererile</option>
          <option value="pending">În așteptare</option>
          <option value="approved">Aprobate</option>
          <option value="rejected">Respinse</option>
        </select>
      </div>

      {/* Requests list */}
      {vocabularyRequests.length === 0 ? (
        <div className="text-center py-12">
          <i className="fas fa-tags text-gray-400 text-4xl mb-4"></i>
          <p className="text-gray-500">Nu există cereri de vocabular</p>
        </div>
      ) : (        <div className="space-y-4">
          {vocabularyRequests.map((request) => (
            <div key={request.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                    <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                      {request.requested_value}
                    </h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(request.status)} self-start`}>
                      {request.status === 'pending' ? 'În așteptare' : 
                       request.status === 'approved' ? 'Aprobat' : 'Respins'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    <strong>Tip:</strong> {request.request_type} pentru {request.entity_type}
                  </p>
                  {request.description && (
                    <p className="text-gray-700 mb-2 text-sm">{request.description}</p>
                  )}
                  {request.justification && (
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>Justificare:</strong> {request.justification}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-gray-500">
                    Cerut de: {request.requester_name} ({request.requester_institution})
                    <br />
                    Data: {formatDate(request.created_at)}
                  </p>
                  {request.review_notes && (
                    <div className="mt-2 p-2 bg-gray-50 rounded">
                      <p className="text-sm text-gray-700">
                        <strong>Note de revizuire:</strong> {request.review_notes}
                      </p>
                      {request.reviewer_name && (
                        <p className="text-xs text-gray-500 mt-1">
                          Revizuit de: {request.reviewer_name}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                
                {request.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row gap-2 sm:ml-4">
                    <button
                      onClick={() => approveVocabularyRequest(request.id)}
                      className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 transition-colors w-full sm:w-auto"
                    >
                      <i className="fas fa-check mr-1 sm:hidden"></i>
                      Aprobă
                    </button>
                    <button
                      onClick={() => rejectVocabularyRequest(request.id)}
                      className="bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700 transition-colors w-full sm:w-auto"
                    >
                      <i className="fas fa-times mr-1 sm:hidden"></i>
                      Respinge
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}      {/* Pagination */}
      {vocabularyPagination.pages > 1 && (
        <div className="flex justify-center mt-6">
          <div className="flex flex-wrap justify-center gap-2">
            {Array.from({ length: vocabularyPagination.pages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => fetchVocabularyRequests(page)}
                className={`px-3 py-2 rounded text-sm ${
                  page === vocabularyPagination.page
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {page}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderContentApprovals = () => (
    <div className="space-y-4">      {/* Filter */}
      <div className="flex items-center space-x-4">
        <select
          value={contentFilter}
          onChange={(e) => setContentFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 w-full sm:w-auto text-sm"
        >
          <option value="all">Toate cererile</option>
          <option value="pending">În așteptare</option>
          <option value="approved">Aprobate</option>
          <option value="rejected">Respinse</option>
        </select>
      </div>

      {/* Approvals list */}
      {contentApprovals.length === 0 ? (
        <div className="text-center py-12">
          <i className="fas fa-file-alt text-gray-400 text-4xl mb-4"></i>
          <p className="text-gray-500">Nu există cereri de aprobare conținut</p>
        </div>
      ) : (        <div className="space-y-4">
          {contentApprovals.map((approval) => (
            <div key={approval.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                    <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                      {approval.is_update ? 'Actualizare' : 'Creare'} {approval.content_type}
                    </h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(approval.status)} self-start`}>
                      {approval.status === 'pending' ? 'În așteptare' : 
                       approval.status === 'approved' ? 'Aprobat' : 'Respins'}
                    </span>
                  </div>
                  {approval.submission_notes && (
                    <p className="text-gray-700 mb-2 text-sm">{approval.submission_notes}</p>
                  )}
                  <p className="text-xs sm:text-sm text-gray-500">
                    Trimis de: {approval.submitter_name} ({approval.submitter_institution})
                    <br />
                    Data: {formatDate(approval.created_at)}
                  </p>
                  {approval.review_notes && (
                    <div className="mt-2 p-2 bg-gray-50 rounded">
                      <p className="text-sm text-gray-700">
                        <strong>Note de revizuire:</strong> {approval.review_notes}
                      </p>
                      {approval.reviewer_name && (
                        <p className="text-xs text-gray-500 mt-1">
                          Revizuit de: {approval.reviewer_name}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                
                {approval.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row gap-2 sm:ml-4">
                    <button
                      onClick={() => approveContent(approval.id)}
                      className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 transition-colors w-full sm:w-auto"
                    >
                      <i className="fas fa-check mr-1 sm:hidden"></i>
                      Aprobă
                    </button>
                    <button
                      onClick={() => rejectContent(approval.id)}
                      className="bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700 transition-colors w-full sm:w-auto"
                    >
                      <i className="fas fa-times mr-1 sm:hidden"></i>
                      Respinge
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}      {/* Pagination */}
      {contentPagination.pages > 1 && (
        <div className="flex justify-center mt-6">
          <div className="flex flex-wrap justify-center gap-2">
            {Array.from({ length: contentPagination.pages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => fetchContentApprovals(page)}
                className={`px-3 py-2 rounded text-sm ${
                  page === contentPagination.page
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {page}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AdminLayout
      title="Notificări și Aprobări"
      subtitle="Gestionați cererile de aprobare și notificările din sistem"
    >      {/* Tab Navigation - Mobile Responsive */}
      <div className="mb-6">
        {/* Mobile: Dropdown */}
        <div className="sm:hidden mb-4">
          <select
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="notifications">
              Notificări {notificationCounts.unread > 0 ? `(${notificationCounts.unread})` : ''}
            </option>
            <option value="vocabulary">Cereri Vocabular</option>
            <option value="content">Aprobare Conținut</option>
          </select>
        </div>

        {/* Desktop: Tabs */}
        <div className="hidden sm:block border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('notifications')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'notifications'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-bell mr-2"></i>
              Notificări
              {notificationCounts.unread > 0 && (
                <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                  {notificationCounts.unread}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('vocabulary')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'vocabulary'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-tags mr-2"></i>
              Cereri Vocabular
            </button>
            <button
              onClick={() => setActiveTab('content')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'content'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-file-alt mr-2"></i>
              Aprobare Conținut
            </button>
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      {renderTabContent()}
    </AdminLayout>
  );
};

export default AdminNotifications;
