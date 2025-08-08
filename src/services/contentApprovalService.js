import axios from 'axios';
import { useAuth } from '../context/AuthContext';

class ContentApprovalService {
  constructor() {
    this.baseURL = '/api';
  }

  /**
   * Submit content for admin approval
   * @param {string} contentType - Type of content (person, institution, production, work)
   * @param {Object} contentData - The content data to be submitted
   * @param {Object} metadata - Additional metadata (form fields, etc.)
   * @returns {Promise} API response
   */
  async submitForApproval(contentType, contentData, metadata = {}) {
    try {
      console.log(`📋 Submitting ${contentType} for approval:`, contentData);

      // Prepare the approval request payload
      const approvalData = {
        content_type: contentType,
        content_data: contentData,
        metadata: {
          ...metadata,
          submitted_at: new Date().toISOString(),
          form_version: '1.0',
          submission_method: 'form'
        },
        status: 'pending'
      };

      // Submit to content approval endpoint
      const response = await axios.post(`${this.baseURL}/content-approval`, approvalData);
      
      if (response.data.success) {
        console.log(`✅ ${contentType} submitted for approval successfully:`, response.data);
        return {
          success: true,
          data: response.data.data,
          message: 'Conținutul a fost trimis pentru aprobare. Veți fi notificat când va fi aprobat.',
          approvalId: response.data.data.id,
          status: 'pending_approval'
        };
      } else {
        throw new Error(response.data.error || 'Eroare la trimiterea pentru aprobare');
      }

    } catch (error) {
      console.error(`❌ Error submitting ${contentType} for approval:`, error);
      throw {
        success: false,
        error: error.response?.data?.error || error.message || 'Eroare la trimiterea pentru aprobare',
        status: error.response?.status
      };
    }
  }

  /**
   * Check if user needs approval workflow
   * Admins can bypass approval, editors need approval
   * @returns {boolean}
   */
  needsApproval() {
    // This would typically use auth context
    // For now, return true for non-admin users
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    const userRole = userData.role;
    
    // Admins can bypass approval workflow
    return userRole !== 'admin' && userRole !== 'administrator';
  }

  /**
   * Get user's pending approval requests
   * @returns {Promise} List of pending approvals
   */
  async getUserPendingApprovals() {
    try {
      const response = await axios.get(`${this.baseURL}/content-approval/user-requests`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user pending approvals:', error);
      throw error;
    }
  }

  /**
   * Get approval status for a specific request
   * @param {string} approvalId - The approval request ID
   * @returns {Promise} Approval status
   */
  async getApprovalStatus(approvalId) {
    try {
      const response = await axios.get(`${this.baseURL}/content-approval/${approvalId}/status`);
      return response.data;
    } catch (error) {
      console.error('Error fetching approval status:', error);
      throw error;
    }
  }

  /**
   * Cancel a pending approval request
   * @param {string} approvalId - The approval request ID
   * @returns {Promise} Cancellation result
   */
  async cancelApprovalRequest(approvalId) {
    try {
      const response = await axios.delete(`${this.baseURL}/content-approval/${approvalId}`);
      return response.data;
    } catch (error) {
      console.error('Error canceling approval request:', error);
      throw error;
    }
  }

  /**
   * Wrapper function to handle form submissions with approval workflow
   * @param {string} contentType - Type of content
   * @param {Object} formData - Form submission data
   * @param {Function} originalSubmitFn - Original submit function (for admins)
   * @param {Object} options - Additional options
   * @returns {Promise} Submission result
   */
  async handleFormSubmission(contentType, formData, originalSubmitFn, options = {}) {
    try {
      // Check if approval is needed
      if (this.needsApproval() && !options.bypassApproval) {
        // Submit for approval instead of direct creation
        return await this.submitForApproval(contentType, formData, options.metadata);
      } else {
        // Admin or bypass - use original submission function
        console.log(`🔑 Admin submission - bypassing approval for ${contentType}`);
        return await originalSubmitFn(formData);
      }
    } catch (error) {
      console.error(`❌ Error in form submission for ${contentType}:`, error);
      throw error;
    }
  }

  /**
   * Format success message based on submission type
   * @param {string} contentType - Type of content
   * @param {boolean} needsApproval - Whether approval was needed
   * @returns {string} Success message
   */
  getSuccessMessage(contentType, needsApproval) {
    const contentTypeNames = {
      person: 'Persoana',
      institution: 'Instituția',
      production: 'Producția',
      work: 'Opera'
    };

    const entityName = contentTypeNames[contentType] || 'Conținutul';

    if (needsApproval) {
      return `${entityName} a fost trimisă pentru aprobare. Veți fi notificat când va fi aprobată de un administrator.`;
    } else {
      return `${entityName} a fost salvată cu succes.`;
    }
  }

  /**
   * Get pending approval count for user
   * @returns {Promise<number>} Number of pending approvals
   */
  async getPendingCount() {
    try {
      const response = await axios.get(`${this.baseURL}/content-approval/user-requests/count`);
      return response.data.count || 0;
    } catch (error) {
      console.error('Error fetching pending approval count:', error);
      return 0;
    }
  }
}

// Create singleton instance
const contentApprovalService = new ContentApprovalService();

export default contentApprovalService;

// Export hook for React components
export const useContentApproval = () => {
  return {
    submitForApproval: contentApprovalService.submitForApproval.bind(contentApprovalService),
    needsApproval: contentApprovalService.needsApproval.bind(contentApprovalService),
    handleFormSubmission: contentApprovalService.handleFormSubmission.bind(contentApprovalService),
    getSuccessMessage: contentApprovalService.getSuccessMessage.bind(contentApprovalService),
    getUserPendingApprovals: contentApprovalService.getUserPendingApprovals.bind(contentApprovalService),
    getApprovalStatus: contentApprovalService.getApprovalStatus.bind(contentApprovalService),
    cancelApprovalRequest: contentApprovalService.cancelApprovalRequest.bind(contentApprovalService),
    getPendingCount: contentApprovalService.getPendingCount.bind(contentApprovalService)
  };
};
