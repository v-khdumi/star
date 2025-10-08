import React from 'react';

/**
 * ViewToggleButtons - A component for toggling between different view types (cards or list)
 * 
 * @param {string} viewType - The current view type ('cards' or 'list')
 * @param {function} setViewType - Function to update the view type
 * @param {string} className - Additional classes for styling
 * @returns {JSX.Element}
 */
const ViewToggleButtons = ({ viewType, setViewType, className = '' }) => {
  return (
    <div className={`inline-flex rounded-md shadow-sm ${className}`}>
      <button
        type="button"
        className={`px-4 py-2 text-sm font-medium rounded-l-lg border ${
          viewType === 'cards'
            ? 'bg-primary-100 text-primary-700 border-primary-300'
            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
        }`}
        onClick={() => setViewType('cards')}
        aria-current={viewType === 'cards' ? 'page' : undefined}
      >
        <i className="fas fa-th-large mr-2"></i>
        Carduri
      </button>
      <button
        type="button"
        className={`px-4 py-2 text-sm font-medium rounded-r-lg border-t border-r border-b ${
          viewType === 'list'
            ? 'bg-primary-100 text-primary-700 border-primary-300'
            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
        }`}
        onClick={() => setViewType('list')}
        aria-current={viewType === 'list' ? 'page' : undefined}
      >
        <i className="fas fa-list mr-2"></i>
        Listă
      </button>
    </div>
  );
};

export default ViewToggleButtons;