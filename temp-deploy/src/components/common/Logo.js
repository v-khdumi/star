import React from 'react';

const Logo = ({ className = '', size = 'medium' }) => {  const sizeClasses = {
    small: 'h-10',
    medium: 'h-12', 
    large: 'h-16',
    xlarge: 'h-20'
  };

  return (
    <div className={`flex items-center ${className}`}>
      <img 
        src="/assets/images/logo_inp_directia_patrimoniului_digital.jpg" 
        alt="Institutul Național al Patrimoniului - Direcția Patrimoniu Digital" 
        className={`${sizeClasses[size]} w-auto object-contain rounded-sm shadow-sm`}
        onError={(e) => {
          // Fallback to text if image fails to load
          e.target.style.display = 'none';
          e.target.nextSibling.style.display = 'block';
        }}
      />
      <div 
        className="hidden text-blue-800 font-semibold text-sm"
        style={{ display: 'none' }}
      >
        Institutul Național al Patrimoniului
      </div>
    </div>
  );
};

export default Logo;
