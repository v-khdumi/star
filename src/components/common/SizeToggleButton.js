import React from 'react';

/**
 * Text Size Toggle Button Component
 * Provides a button to switch between compact and larger text sizes
 */
const SizeToggleButton = ({ isLargeSize, onToggle, className = '' }) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`
        inline-flex items-center gap-2 px-3 py-2 
        bg-gray-100 hover:bg-gray-200 
        border border-gray-300 hover:border-gray-400
        rounded-lg 
        text-sm font-medium text-gray-700 hover:text-gray-900
        transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        ${className}
      `}
      title={isLargeSize ? 'Treci la text compact' : 'Treci la text mai mare'}
    >
      <i className={`fas ${isLargeSize ? 'fa-compress-alt' : 'fa-expand-alt'}`}></i>
      <span className="hidden sm:inline">
        {isLargeSize ? 'Compact' : 'Mare'}
      </span>
    </button>
  );
};

export default SizeToggleButton;
