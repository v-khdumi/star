import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SearchForm = ({ initialQuery = '', initialCategory = 'all' }) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Always navigate to search page with query and category parameters
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}&category=${category}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Caută spectacole, persoane, instituții..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="all">Toate categoriile</option>
          <option value="productions">Spectacole</option>
          <option value="works">Lucrări</option>
          <option value="persons">Persoane</option>
          <option value="institutions">Instituții</option>
        </select>
        <button
          type="submit"
          className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors"
        >
          <i className="fas fa-search mr-2"></i>
          Caută
        </button>
      </div>
    </form>
  );
};

export default SearchForm;
