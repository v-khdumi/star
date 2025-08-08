// Content Access Control Service for STAR-CEMEC Platform
import { useAuth } from '../context/AuthContext';
import { useCallback, useMemo } from 'react';

class ContentAccessService {
  /**
   * Apply data filtering for API requests based on user permissions
   */  static applyDataFilter(apiParams = {}, userContext) {
    const { isAdmin, isEditor, getUserInstitution, user } = userContext;

    // Admins can see everything
    if (isAdmin()) {
      return apiParams;
    }

    // editors can only see content from their institution or content they created
    if (isEditor()) {
      const userInstitution = getUserInstitution();
      const userId = user?.id;

      // Add filter to the API parameters
      const filteredParams = {
        ...apiParams,
        filter: {
          ...apiParams.filter,
          $or: [
            { institution_id: userInstitution },
            { created_by: userId }
          ]
        }
      };

      return filteredParams;
    }

    // Non-privileged users get no data
    return {
      ...apiParams,
      filter: {
        ...apiParams.filter,
        id: null // This will return empty results
      }
    };
  }

  /**
   * Check if user can view specific content
   */
  static canViewContent(contentItem, userContext) {
    const { isAdmin, iseditor, getUserInstitution, user } = userContext;

    if (isAdmin()) return true;

    if (iseditor()) {
      const userInstitution = getUserInstitution();
      const userId = user?.id;

      return (
        contentItem.institution_id === userInstitution ||
        contentItem.created_by === userId
      );
    }

    return false;
  }

  /**
   * Check if user can edit specific content
   */
  static canEditContent(contentItem, userContext) {
    const { isAdmin, iseditor, getUserInstitution, user } = userContext;

    if (isAdmin()) return true;

    if (iseditor()) {
      const userInstitution = getUserInstitution();
      const userId = user?.id;

      return (
        contentItem.institution_id === userInstitution ||
        contentItem.created_by === userId
      );
    }

    return false;
  }

  /**
   * Check if user can delete specific content
   */
  static canDeleteContent(contentItem, userContext) {
    const { isAdmin, iseditor, getUserInstitution, user } = userContext;

    if (isAdmin()) return true;

    if (iseditor()) {
      const userInstitution = getUserInstitution();
      const userId = user?.id;

      // editors can delete content from their institution or that they created
      return (
        contentItem.institution_id === userInstitution ||
        contentItem.created_by === userId
      );
    }

    return false;
  }

  /**
   * Filter a list of content items based on user permissions
   */
  static filterContentList(contentList, userContext) {
    const { isAdmin } = userContext;

    if (isAdmin()) return contentList;

    return contentList.filter(item => 
      this.canViewContent(item, userContext)
    );
  }

  /**
   * Get institution options for forms based on user permissions
   */
  static getAvailableInstitutions(allInstitutions, userContext) {
    const { isAdmin, iseditor, getUserInstitution } = userContext;

    if (isAdmin()) {
      return allInstitutions;
    }

    if (iseditor()) {
      const userInstitution = getUserInstitution();
      return allInstitutions.filter(inst => inst.id === userInstitution);
    }

    return [];
  }

  /**
   * Get default institution for new content based on user permissions
   */
  static getDefaultInstitution(userContext) {
    const { isAdmin, iseditor, getUserInstitution } = userContext;

    if (iseditor()) {
      return getUserInstitution();
    }

    return null; // Admins need to choose explicitly
  }

  /**
   * Add user context to content when creating/editing
   */
  static addUserContext(contentData, userContext) {
    const { user } = userContext;

    return {
      ...contentData,
      created_by: user?.id,
      updated_by: user?.id,
      updated_at: new Date().toISOString()
    };
  }
}

/**
 * React hook for content access control
 */
export function useContentAccess() {
  const authContext = useAuth();

  const getAvailableInstitutions = useCallback((allInstitutions) => 
    ContentAccessService.getAvailableInstitutions(allInstitutions, authContext), 
    [authContext]
  );

  const getDefaultInstitution = useCallback(() => 
    ContentAccessService.getDefaultInstitution(authContext), 
    [authContext]
  );

  const addUserContext = useCallback((contentData) => 
    ContentAccessService.addUserContext(contentData, authContext), 
    [authContext]
  );

  return useMemo(() => ({
    applyDataFilter: (apiParams) => 
      ContentAccessService.applyDataFilter(apiParams, authContext),
    
    canViewContent: (contentItem) => 
      ContentAccessService.canViewContent(contentItem, authContext),
    
    canEditContent: (contentItem) => 
      ContentAccessService.canEditContent(contentItem, authContext),
    
    canDeleteContent: (contentItem) => 
      ContentAccessService.canDeleteContent(contentItem, authContext),
    
    filterContentList: (contentList) => 
      ContentAccessService.filterContentList(contentList, authContext),
    
    getAvailableInstitutions,
    getDefaultInstitution,
    addUserContext
  }), [authContext, getAvailableInstitutions, getDefaultInstitution, addUserContext]);
}

export default ContentAccessService;
