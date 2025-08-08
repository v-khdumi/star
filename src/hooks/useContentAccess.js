import { useAuth } from '../context/AuthContext';

export const useContentAccess = () => {
  const { isAdmin, isEditor, getUserInstitution } = useAuth();
  
  // Check if user can manage content (admin or editor)
  const canManageContent = () => {
    return isAdmin() || isEditor();
  };
  
  // Check if user can edit content
  const canEditContent = () => {
    return isAdmin() || isEditor();
  };
  
  // Check if user can delete content
  const canDeleteContent = () => {
    return isAdmin();
  };
  
  // Check if user can manage content for their institution
  const canManageInstitutionContent = (institutionId) => {
    if (isAdmin()) return true;
    if (!isEditor()) return false;
    
    const userInstitution = getUserInstitution();
    return userInstitution && String(userInstitution) === String(institutionId);
  };
  
  return {
    canManageContent,
    canEditContent,
    canDeleteContent,
    canManageInstitutionContent,
    isAdmin: isAdmin(),
    isEditor: isEditor(),
    userInstitution: getUserInstitution()
  };
};
