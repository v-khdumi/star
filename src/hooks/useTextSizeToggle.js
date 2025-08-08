import { useState, useEffect } from 'react';

/**
 * Hook for managing text size toggle between compact and large across forms
 * Persists preference in localStorage
 */
export const useTextSizeToggle = () => {
  // Initialize from localStorage or default to false (compact)
  const [isLargeSize, setIsLargeSize] = useState(() => {
    try {
      const saved = localStorage.getItem('formTextSize');
      return saved === 'large';
    } catch {
      return false;
    }
  });

  // Persist to localStorage when changed
  useEffect(() => {
    try {
      localStorage.setItem('formTextSize', isLargeSize ? 'large' : 'compact');
    } catch (error) {
      console.warn('Failed to save text size preference:', error);
    }
  }, [isLargeSize]);

  const toggleTextSize = () => {
    setIsLargeSize(prev => !prev);
  };

  return {
    isLargeSize,
    toggleTextSize,
    // Helper classes for text size
    textSizeClass: isLargeSize ? 'text-base' : 'text-sm',
    labelSizeClass: isLargeSize ? 'text-sm' : 'text-xs',
    textareaSizeClass: isLargeSize ? 'text-base' : 'text-sm'
  };
};

export default useTextSizeToggle;
