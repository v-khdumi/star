import React, { useEffect, useState } from 'react';
// Remove auth imports
// import { useAuth } from '../hooks/useAuth';
// import { Navigate } from 'react-router-dom';

const PersonsPage = () => {
  // Remove auth check
  // const { user } = useAuth();
  // if (!user) return <Navigate to="/login" />;
  
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchPersons();
  }, []);
  
  const fetchPersons = async () => {
    try {
      const response = await fetch('/api/persons');
      const data = await response.json();
      setPersons(data);
    } catch (error) {
      console.error('Error fetching persons:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // ...existing code...
  
  return (
    <div>
      <h1>Persoane</h1>
      {/* ...existing code... */}
    </div>
  );
};

export default PersonsPage;