import { useAuth } from '../context/AuthContext';

export const useContentAccess = () => {
  const { user, isAdmin, isModerator, getUserInstitution } = useAuth();
  
  // Check if user can manage content (admin or moderator)
  const canManageContent = () => {
    return isAdmin() || isModerator();
  };
  
  // Check if user can edit content
  const canEditContent = () => {
    return isAdmin() || isModerator();
  };
  
  // Check if user can delete content
  const canDeleteContent = () => {
    return isAdmin();
  };
  
  // Check if user can manage content for their institution
  const canManageInstitutionContent = (institutionId) => {
    if (isAdmin()) return true;
    if (!isModerator()) return false;
    
    const userInstitution = getUserInstitution();
    return userInstitution && String(userInstitution) === String(institutionId);
  };
  
  return {
    canManageContent,
    canEditContent,
    canDeleteContent,
    canManageInstitutionContent,
    isAdmin: isAdmin(),
    isModerator: isModerator(),
    userInstitution: getUserInstitution()
  };
};
