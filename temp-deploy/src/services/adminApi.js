// Admin API Service for STAR-CIMEC Platform
import apiClient from './apiClient';

class AdminApiService {
  // ============= DASHBOARD STATISTICS =============
  
  /**
   * Get dashboard statistics
   */
  async getDashboardStats() {
    try {
      const response = await apiClient.get('/admin/dashboard/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get data completeness metrics
   */
  async getDataCompleteness() {
    try {
      const response = await apiClient.get('/admin/dashboard/completeness');
      return response.data;
    } catch (error) {
      console.error('Error fetching data completeness:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get recent activity
   */
  async getRecentActivity(limit = 10) {
    try {
      const response = await apiClient.get(`/admin/dashboard/activity?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching recent activity:', error);
      throw this.handleError(error);
    }
  }

  // ============= USER MANAGEMENT =============

  /**
   * Get all users with filters
   */
  async getUsers(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.role) params.append('role', filters.role);
      if (filters.institution_id) params.append('institution_id', filters.institution_id);
      if (filters.search) params.append('search', filters.search);
      if (filters.page) params.append('page', filters.page);
      if (filters.limit) params.append('limit', filters.limit);

      const response = await apiClient.get(`/admin/users?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get a single user by ID
   */
  async getUser(userId) {
    try {
      const response = await apiClient.get(`/admin/users/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user:', error);
      throw this.handleError(error);
    }
  }
  /**
   * Create a new editor
   */
  async createEditor(userData) {
    try {
      const response = await apiClient.post('/admin/users/editor', userData);
      return response.data;
    } catch (error) {
      console.error('Error creating editor:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a new administrator
   */
  async createAdmin(userData) {
    try {
      const response = await apiClient.post('/admin/users/admin', userData);
      return response.data;
    } catch (error) {
      console.error('Error creating admin:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Update user information
   */
  async updateUser(userId, userData) {
    try {
      const response = await apiClient.put(`/admin/users/${userId}`, userData);
      return response.data;
    } catch (error) {
      console.error('Error updating user:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Approve a pending user
   */
  async approveUser(userId, institutionId = null) {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/approve`, {
        institution_id: institutionId
      });
      return response.data;
    } catch (error) {
      console.error('Error approving user:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Reject a pending user
   */
  async rejectUser(userId, reason = null) {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/reject`, {
        reason
      });
      return response.data;
    } catch (error) {
      console.error('Error rejecting user:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Activate/Deactivate a user
   */
  async toggleUserStatus(userId, active) {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/toggle-status`, {
        active
      });
      return response.data;
    } catch (error) {
      console.error('Error toggling user status:', error);
      throw this.handleError(error);
    }
  }
  /**
   * Delete a user
   */
  async deleteUser(userId) {
    try {
      const response = await apiClient.delete(`/admin/users/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Reset user password with temporary password
   */
  async resetUserPassword(userId) {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/reset-password`);
      return response.data;
    } catch (error) {
      console.error('Error resetting user password:', error);
      throw this.handleError(error);
    }
  }

  // ============= REGISTRATION LINKS =============

  /**
   * Get all registration links
   */
  async getRegistrationLinks() {
    try {
      const response = await apiClient.get('/admin/registration-links');
      return response.data;
    } catch (error) {
      console.error('Error fetching registration links:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a new registration link
   */
  async createRegistrationLink(linkData) {
    try {
      const response = await apiClient.post('/admin/registration-links', linkData);
      return response.data;
    } catch (error) {
      console.error('Error creating registration link:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Update a registration link
   */
  async updateRegistrationLink(linkId, linkData) {
    try {
      const response = await apiClient.put(`/admin/registration-links/${linkId}`, linkData);
      return response.data;
    } catch (error) {
      console.error('Error updating registration link:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Deactivate a registration link
   */
  async deactivateRegistrationLink(linkId) {
    try {
      const response = await apiClient.post(`/admin/registration-links/${linkId}/deactivate`);
      return response.data;
    } catch (error) {
      console.error('Error deactivating registration link:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a registration link
   */
  async deleteRegistrationLink(linkId) {
    try {
      const response = await apiClient.delete(`/admin/registration-links/${linkId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting registration link:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Validate a registration token
   */
  async validateRegistrationToken(token) {
    try {
      const response = await apiClient.get(`/auth/validate-token/${token}`);
      return response.data;
    } catch (error) {
      console.error('Error validating registration token:', error);
      throw this.handleError(error);
    }
  }

  // ============= INSTITUTIONS MANAGEMENT =============

  /**
   * Get all institutions for admin purposes
   */
  async getInstitutionsForAdmin() {
    try {
      const response = await apiClient.get('/admin/institutions');
      return response.data;
    } catch (error) {
      console.error('Error fetching institutions for admin:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get institution statistics
   */
  async getInstitutionStats(institutionId) {
    try {
      const response = await apiClient.get(`/admin/institutions/${institutionId}/stats`);
      return response.data;
    } catch (error) {
      console.error('Error fetching institution stats:', error);
      throw this.handleError(error);
    }
  }

  // ============= CONTENT MANAGEMENT =============

  /**
   * Get content statistics by institution
   */
  async getContentStatsByInstitution() {
    try {
      const response = await apiClient.get('/admin/content/stats-by-institution');
      return response.data;
    } catch (error) {
      console.error('Error fetching content stats by institution:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get incomplete content records
   */
  async getIncompleteContent(type, limit = 50) {
    try {
      const response = await apiClient.get(`/admin/content/incomplete/${type}?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching incomplete content:', error);
      throw this.handleError(error);
    }
  }

  // ============= REPORTS =============

  /**
   * Generate user activity report
   */
  async generateUserActivityReport(startDate, endDate, format = 'json') {
    try {
      const response = await apiClient.get('/admin/reports/user-activity', {
        params: { start_date: startDate, end_date: endDate, format }
      });
      return response.data;
    } catch (error) {
      console.error('Error generating user activity report:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Generate content report
   */
  async generateContentReport(startDate, endDate, institutionId = null, format = 'json') {
    try {
      const params = { start_date: startDate, end_date: endDate, format };
      if (institutionId) params.institution_id = institutionId;
      
      const response = await apiClient.get('/admin/reports/content', { params });
      return response.data;
    } catch (error) {
      console.error('Error generating content report:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Generate institution report
   */
  async generateInstitutionReport(format = 'json') {
    try {
      const response = await apiClient.get('/admin/reports/institutions', {
        params: { format }
      });
      return response.data;
    } catch (error) {
      console.error('Error generating institution report:', error);
      throw this.handleError(error);
    }
  }

  // ============= SYSTEM MANAGEMENT =============

  /**
   * Get system health status
   */
  async getSystemHealth() {
    try {
      const response = await apiClient.get('/admin/system/health');
      return response.data;
    } catch (error) {
      console.error('Error fetching system health:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get system logs
   */
  async getSystemLogs(level = 'all', limit = 100) {
    try {
      const response = await apiClient.get('/admin/system/logs', {
        params: { level, limit }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching system logs:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Backup database
   */
  async backupDatabase() {
    try {
      const response = await apiClient.post('/admin/system/backup');
      return response.data;
    } catch (error) {
      console.error('Error creating database backup:', error);
      throw this.handleError(error);
    }
  }

  // ============= BULK OPERATIONS =============

  /**
   * Bulk approve users
   */
  async bulkApproveUsers(userIds, institutionId = null) {
    try {
      const response = await apiClient.post('/admin/users/bulk-approve', {
        user_ids: userIds,
        institution_id: institutionId
      });
      return response.data;
    } catch (error) {
      console.error('Error bulk approving users:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Bulk reject users
   */
  async bulkRejectUsers(userIds, reason = null) {
    try {
      const response = await apiClient.post('/admin/users/bulk-reject', {
        user_ids: userIds,
        reason
      });
      return response.data;
    } catch (error) {
      console.error('Error bulk rejecting users:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Export users data
   */
  async exportUsers(filters = {}, format = 'csv') {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.role) params.append('role', filters.role);
      if (filters.institution_id) params.append('institution_id', filters.institution_id);
      params.append('format', format);

      const response = await apiClient.get(`/admin/users/export?${params.toString()}`, {
        responseType: 'blob'
      });
      
      return response.data;
    } catch (error) {
      console.error('Error exporting users:', error);
      throw this.handleError(error);
    }
  }

  // ============= AI MANAGEMENT =============
  /**
   * Get AI settings
   */
  async getAISettings() {
    try {
      // Configure request to suppress browser error logging for expected 401s
      const response = await apiClient.get('/admin/ai/settings', {
        validateStatus: function (status) {
          // Don't throw for 401 - treat it as a valid response to avoid console spam
          return (status >= 200 && status < 300) || status === 401;
        }
      });
      
      // If we got a 401, handle it gracefully
      if (response.status === 401) {
        const error = new Error('Unauthorized access to AI settings');
        error.status = 401;
        throw error;
      }
      
      return response.data;
    } catch (error) {
      // Only log non-401 errors to avoid console spam
      if (error.status !== 401) {
        console.error('Error fetching AI settings:', error);
      }
      throw this.handleError(error);
    }
  }

  /**
   * Update AI settings
   */
  async updateAISettings(settings) {
    try {
      const response = await apiClient.put('/admin/ai/settings', settings);
      return response.data;
    } catch (error) {
      console.error('Error updating AI settings:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get AI token usage statistics
   */
  async getAITokenUsage() {
    try {
      const response = await apiClient.get('/admin/ai/token-usage');
      return response.data;
    } catch (error) {
      console.error('Error fetching AI token usage:', error);
      throw this.handleError(error);
    }
  }
  /**
   * Get AI cost estimate
   */
  async getAICostEstimate() {
    try {
      const response = await apiClient.get('/admin/ai/cost-estimate');
      return response.data;
    } catch (error) {
      console.error('Error fetching AI cost estimate:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get AI daily usage data for chart
   */
  async getAIDailyUsage() {
    try {
      const response = await apiClient.get('/admin/ai/daily-usage');
      return response.data;
    } catch (error) {
      console.error('Error fetching AI daily usage:', error);
      throw this.handleError(error);
    }
  }

  // ============= DUPLICATE DETECTION =============

  /**
   * Get duplicate persons
   */
  async getDuplicatePersons() {
    try {
      const response = await apiClient.get('/admin/duplicates/persons');
      return response.data;
    } catch (error) {
      console.error('Error fetching duplicate persons:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get duplicate productions
   */
  async getDuplicateProductions() {
    try {
      const response = await apiClient.get('/admin/duplicates/productions');
      return response.data;
    } catch (error) {
      console.error('Error fetching duplicate productions:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get duplicate works
   */
  async getDuplicateWorks() {
    try {
      const response = await apiClient.get('/admin/duplicates/works');
      return response.data;
    } catch (error) {
      console.error('Error fetching duplicate works:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get duplicate institutions
   */
  async getDuplicateInstitutions() {
    try {
      const response = await apiClient.get('/admin/duplicates/institutions');
      return response.data;
    } catch (error) {
      console.error('Error fetching duplicate institutions:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get duplicate detection summary
   */
  async getDuplicateSummary() {
    try {
      const response = await apiClient.get('/admin/duplicates/summary');
      return response.data;
    } catch (error) {
      console.error('Error fetching duplicate summary:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a duplicate person
   */
  async deleteDuplicatePerson(id) {
    try {
      const response = await apiClient.delete(`/admin/duplicates/persons/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting duplicate person:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a duplicate production
   */
  async deleteDuplicateProduction(id) {
    try {
      const response = await apiClient.delete(`/admin/duplicates/productions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting duplicate production:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a duplicate work
   */
  async deleteDuplicateWork(id) {
    try {
      const response = await apiClient.delete(`/admin/duplicates/works/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting duplicate work:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a duplicate institution
   */
  async deleteDuplicateInstitution(id) {
    try {
      const response = await apiClient.delete(`/admin/duplicates/institutions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting duplicate institution:', error);
      throw this.handleError(error);
    }
  }

  // ============= ORPHAN ITEMS DETECTION =============

  /**
   * Get productions without institutions
   */
  async getOrphanProductionsWithoutInstitutions() {
    try {
      const response = await apiClient.get('/admin/duplicates/orphans/productions-without-institutions');
      return response.data;
    } catch (error) {
      console.error('Error fetching orphan productions without institutions:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get completely isolated productions
   */
  async getOrphanProductionsIsolated() {
    try {
      const response = await apiClient.get('/admin/duplicates/orphans/productions-isolated');
      return response.data;
    } catch (error) {
      console.error('Error fetching isolated productions:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get works without productions
   */
  async getOrphanWorksWithoutProductions() {
    try {
      const response = await apiClient.get('/admin/duplicates/orphans/works-without-productions');
      return response.data;
    } catch (error) {
      console.error('Error fetching orphan works without productions:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get orphan items summary
   */
  async getOrphanItemsSummary() {
    try {
      const response = await apiClient.get('/admin/duplicates/orphans/summary');
      return response.data;
    } catch (error) {
      console.error('Error fetching orphan items summary:', error);
      throw this.handleError(error);
    }
  }

  // ============= UTILITY METHODS =============

  /**
   * Handle API errors consistently
   */
  handleError(error) {
    if (error.response) {
      // Server responded with error status
      const message = error.response.data?.message || error.response.data?.error || 'Server error occurred';
      return new Error(message);
    } else if (error.request) {
      // Network error
      return new Error('Network error - please check your connection');
    } else {
      // Other error
      return new Error(error.message || 'An unexpected error occurred');
    }
  }
  /**
   * Check if current user has admin privileges
   */
  async verifyAdminAccess() {
    try {
      const response = await apiClient.get('/admin/verify-access');
      return response.data;
    } catch (error) {
      console.error('Error verifying admin access:', error);
      throw this.handleError(error);
    }  }

  // ============= REPORTS =============

  /**
   * Get user activity report
   */
  async getUserActivity(options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.start_date) params.append('start_date', options.start_date);
      if (options.end_date) params.append('end_date', options.end_date);
      if (options.format) params.append('format', options.format);
      
      const requestConfig = {
        params: Object.fromEntries(params)
      };
      
      // For CSV format, expect text response
      if (options.format === 'csv') {
        requestConfig.responseType = 'text';
      }
      
      const response = await apiClient.get('/admin/reports/user-activity', requestConfig);
      
      // For CSV, return the raw text data
      if (options.format === 'csv') {
        return response.data;
      }
      
      return response.data;
    } catch (error) {
      console.error('Error fetching user activity report:', error);
      throw this.handleError(error);
    }
  }
  /**
   * Get content statistics report
   */
  async getContentStats(options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.start_date) params.append('start_date', options.start_date);
      if (options.end_date) params.append('end_date', options.end_date);
      if (options.format) params.append('format', options.format);
      
      const requestConfig = {
        params: Object.fromEntries(params)
      };
      
      // For CSV format, expect text response
      if (options.format === 'csv') {
        requestConfig.responseType = 'text';
      }
      
      const response = await apiClient.get('/admin/reports/content', requestConfig);
      
      // For CSV, return the raw text data
      if (options.format === 'csv') {
        return response.data;
      }
      
      return response.data;
    } catch (error) {
      console.error('Error fetching content stats report:', error);      throw this.handleError(error);
    }
  }

  /**
   * Get institution statistics report
   */
  async getInstitutionStatsReport(options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.format) params.append('format', options.format);
      
      const requestConfig = {
        params: Object.fromEntries(params)
      };
      
      // For CSV format, expect text response
      if (options.format === 'csv') {
        requestConfig.responseType = 'text';
      }
        
      const response = await apiClient.get('/admin/reports/institutions', requestConfig);
      
      // For CSV, return the raw text data
      if (options.format === 'csv') {
        return response.data;
      }
      
      return response.data;
    } catch (error) {
      console.error('Error fetching institution stats report:', error);
      throw this.handleError(error);
    }
  }

  // ============= BLOG MANAGEMENT =============

  /**
   * Get all blog posts for admin
   */
  async getBlogPosts(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.page) params.append('page', filters.page);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.status) params.append('status', filters.status);
      if (filters.category) params.append('category', filters.category);
      if (filters.search) params.append('search', filters.search);

      const response = await apiClient.get(`/admin/blog/posts?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get a single blog post by ID
   */
  async getBlogPost(id) {
    try {
      const response = await apiClient.get(`/admin/blog/posts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a new blog post
   */
  async createBlogPost(postData) {
    try {
      const response = await apiClient.post('/admin/blog/posts', postData);
      return response.data;
    } catch (error) {
      console.error('Error creating blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Update a blog post
   */
  async updateBlogPost(id, postData) {
    try {
      const response = await apiClient.put(`/admin/blog/posts/${id}`, postData);
      return response.data;
    } catch (error) {
      console.error('Error updating blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a blog post
   */
  async deleteBlogPost(id) {
    try {
      const response = await apiClient.delete(`/admin/blog/posts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get blog categories
   */
  async getBlogCategories() {
    try {
      const response = await apiClient.get('/admin/blog/categories');
      return response.data;
    } catch (error) {
      console.error('Error fetching blog categories:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a blog category
   */
  async createBlogCategory(categoryData) {
    try {
      const response = await apiClient.post('/admin/blog/categories', categoryData);
      return response.data;
    } catch (error) {
      console.error('Error creating blog category:', error);
      throw this.handleError(error);
    }
  }
  /**
   * Get blog statistics
   */
  async getBlogStats() {
    try {
      const response = await apiClient.get('/admin/blog/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching blog stats:', error);
      throw this.handleError(error);
    }
  }

  // ============= ABOUT US CONTENT MANAGEMENT =============

  /**
   * Get about us content for editing
   */
  async getAboutContent() {
    try {
      const response = await apiClient.get('/admin/about-content');
      return response.data;
    } catch (error) {
      console.error('Error fetching about content:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Update about us content
   */
  async updateAboutContent(content) {
    try {
      const response = await apiClient.put('/admin/about-content', { content });
      return response.data;
    } catch (error) {
      console.error('Error updating about content:', error);
      throw this.handleError(error);
    }
  }
}

// Export singleton instance
const adminApiService = new AdminApiService();
export default adminApiService;

// Export individual functions for easier importing
export const getUserActivity = (options) => adminApiService.getUserActivity(options);
export const getContentStats = (options) => adminApiService.getContentStats(options);
export const getInstitutionStats = (options) => adminApiService.getInstitutionStatsReport(options);
export const getAISettings = () => adminApiService.getAISettings();
export const updateAISettings = (settings) => adminApiService.updateAISettings(settings);
export const getAITokenUsage = () => adminApiService.getAITokenUsage();
export const getAICostEstimate = () => adminApiService.getAICostEstimate();
export const getAIDailyUsage = () => adminApiService.getAIDailyUsage();

// Duplicate detection exports
export const getDuplicatePersons = () => adminApiService.getDuplicatePersons();
export const getDuplicateProductions = () => adminApiService.getDuplicateProductions();
export const getDuplicateWorks = () => adminApiService.getDuplicateWorks();
export const getDuplicateInstitutions = () => adminApiService.getDuplicateInstitutions();
export const getDuplicateSummary = () => adminApiService.getDuplicateSummary();
export const deleteDuplicatePerson = (id) => adminApiService.deleteDuplicatePerson(id);
export const deleteDuplicateProduction = (id) => adminApiService.deleteDuplicateProduction(id);
export const deleteDuplicateWork = (id) => adminApiService.deleteDuplicateWork(id);
export const deleteDuplicateInstitution = (id) => adminApiService.deleteDuplicateInstitution(id);

// Orphan items detection exports
export const getOrphanProductionsWithoutInstitutions = () => adminApiService.getOrphanProductionsWithoutInstitutions();
export const getOrphanProductionsIsolated = () => adminApiService.getOrphanProductionsIsolated();
export const getOrphanWorksWithoutProductions = () => adminApiService.getOrphanWorksWithoutProductions();
export const getOrphanItemsSummary = () => adminApiService.getOrphanItemsSummary();
