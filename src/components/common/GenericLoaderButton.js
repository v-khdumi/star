import React from 'react';

/**
 * Button component that shows a loader when processing and can be disabled
 */
const GenericLoaderButton = ({
  onClick,
  isLoading = false,
  disabled = false,
  className = '',
  loadingText = 'Se procesează...',
  children,
  ...props
}) => {
  const baseClass = 'px-3 py-2 rounded text-xs font-semibold shadow flex items-center';
  const stateClass = isLoading || disabled 
    ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
    : `${className} hover:bg-opacity-80`;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLoading || disabled}
      className={`${baseClass} ${stateClass}`}
      {...props}
    >
      {isLoading ? (
        <>
          <i className="fas fa-spinner fa-spin mr-1"></i>
          {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  );
};

export default GenericLoaderButton;
