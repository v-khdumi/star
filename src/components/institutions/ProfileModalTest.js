import React from 'react';
import Modal from '../Modal';

const ProfileModalTest = ({ institution, open, onClose }) => {
  if (!institution) return null;

  return (
    <Modal 
      open={open} 
      onClose={onClose} 
      title="Test Modal"
      maxWidth="w-4/5 max-w-6xl"
    >
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Simplified Test Modal</h2>
        
        {/* Test Flex Layout */}
        <div className="flex flex-col md:flex-row gap-4" style={{border: "2px dashed green"}}>
          {/* Left Column */}
          <div className="md:w-1/3" style={{border: "1px solid red", padding: "15px", minHeight: "200px"}}>
            <p className="font-bold">Left Column</p>
            <p>This is the left column content.</p>
          </div>
          
          {/* Right Column */}
          <div className="md:w-2/3" style={{backgroundColor: "#f0f8ff", padding: "15px", border: "1px solid blue", minHeight: "200px"}}>
            <p className="font-bold">Right Column</p>
            <p>This is the right column content.</p>
            <p>This should be visible.</p>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ProfileModalTest;
