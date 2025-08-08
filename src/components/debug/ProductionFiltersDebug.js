import React, { useState, useEffect } from 'react';
import apiAdapter from '../../services/apiAdapter';

function ProductionFiltersDebug() {
  const [filterData, setFilterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const testFilters = async () => {
      try {
        console.log('🔍 Testing production filters...');
        const response = await apiAdapter.getProductionFilterOptions();
        
        console.log('🔍 Raw response:', response);
        setFilterData(response);
        setLoading(false);
      } catch (err) {
        console.error('❌ Filter test error:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    testFilters();
  }, []);

  if (loading) return <div>Loading filters test...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div style={{ padding: '20px', border: '2px solid green', margin: '20px' }}>
      <h2>🧪 Production Filters Debug</h2>
      <div>
        <h3>Success: {filterData?.success ? '✅' : '❌'}</h3>
        {filterData?.data && (
          <div>
            <h4>Genres ({filterData.data.genres?.length || 0}):</h4>
            <ul>
              {filterData.data.genres?.slice(0, 5).map((genre, index) => (
                <li key={index}>{genre}</li>
              ))}
            </ul>
            
            <h4>Types ({filterData.data.types?.length || 0}):</h4>
            <ul>
              {filterData.data.types?.slice(0, 5).map((type, index) => (
                <li key={index}>{type}</li>
              ))}
            </ul>
            
            <h4>Cities ({filterData.data.cities?.length || 0}):</h4>
            <ul>
              {filterData.data.cities?.slice(0, 5).map((city, index) => (
                <li key={index}>{city}</li>
              ))}
            </ul>
            
            <h4>Institutions ({filterData.data.institutions?.length || 0}):</h4>
            <ul>
              {filterData.data.institutions?.slice(0, 5).map((institution, index) => (
                <li key={index}>{institution}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductionFiltersDebug;
