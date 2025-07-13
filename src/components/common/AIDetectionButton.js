import React from 'react';

/**
 * Buton specializat pentru detectarea cu AI
 * Se foloseste pentru a detecta entități cu AI (persoane, instituții)
 * și afișează starea de procesare
 */
const AIDetectionButton = ({
  onClick,
  isProcessing = false,
  className = 'bg-purple-100 text-purple-700 hover:bg-purple-200',
  position = 'right',
  text = 'Detectează cu AI',
  icon = 'fas fa-magic'
}) => {
  return (
    <button 
      type="button" 
      onClick={onClick}
      disabled={isProcessing}
      className={`px-3 py-2 ${
        isProcessing 
          ? 'bg-gray-100 text-gray-500 cursor-not-allowed' 
          : className
      } rounded text-xs font-semibold shadow flex items-center ${
        position === 'right' ? 'ml-auto' : ''
      }`}
    >
      {isProcessing ? (
        <>
          <i className="fas fa-spinner fa-spin mr-1"></i>
          Se procesează...
        </>
      ) : (
        <>
          <i className={`${icon} mr-1`}></i>
          {text}
        </>
      )}
    </button>
  );
};

export default AIDetectionButton;
