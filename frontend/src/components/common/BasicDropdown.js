import React from 'react';

/**
 * A very simple dropdown component with minimal styling
 * that's isolated from global styles
 */
const BasicDropdown = ({ 
  options, 
  onSelect, 
  placeholder = "Select...",
  visible = false,
  filterValue = "",
  style = {}
}) => {
  if (!visible) return null;
  
  console.log("BasicDropdown options:", options); // Debug log
  
  const filteredOptions = filterValue 
    ? options.filter(opt => 
        opt.label && opt.label.toLowerCase().includes(filterValue.toLowerCase())
      )
    : options;

  return (
    <div
      className="basic-dropdown"
      style={{
        position: 'absolute',
        top: '100%',
        left: 0,
        width: '100%',
        zIndex: 9999,
        backgroundColor: '#ffffff',
        border: '1px solid #000000',
        borderRadius: '4px',
        marginTop: '2px',
        maxHeight: '250px',
        overflowY: 'auto',
        boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
        ...style
      }}
    >
      {filteredOptions.length > 0 ? (
        filteredOptions.map((option, idx) => (
          <div
            key={option.value || idx}
            onClick={() => {
              console.log("Option selected:", option); // Debug log
              onSelect(option);
            }}
            style={{
              padding: '8px 12px',
              cursor: 'pointer',
              backgroundColor: '#ffffff',
              color: '#000000',
              borderBottom: idx < filteredOptions.length - 1 ? '1px solid #eeeeee' : 'none',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f0f0f0';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#ffffff';
            }}
          >
            <span style={{ color: '#000000' }}>{option.label || "Persoană"}</span>
          </div>
        ))
      ) : (
        <div style={{ padding: '8px 12px', color: '#666666', fontStyle: 'italic' }}>
          {placeholder || "No options found"}
        </div>
      )}
    </div>
  );
};

export default BasicDropdown;
