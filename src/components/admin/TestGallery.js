import React from 'react';

const TestGallery = () => {
  return (
    <div style={{ 
      border: '10px solid purple', 
      padding: '30px', 
      backgroundColor: '#ff00ff', 
      color: 'white',
      textAlign: 'center',
      margin: '20px 0'
    }}>
      <h1 style={{ fontSize: '30px', fontWeight: 'bold' }}>
        🎯 TEST GALLERY COMPONENT VISIBLE! - {new Date().toLocaleTimeString()}
      </h1>
      <p style={{ fontSize: '18px', margin: '10px 0' }}>
        Dacă vezi acest mesaj, componenta funcționează!
      </p>
    </div>
  );
};

export default TestGallery;
