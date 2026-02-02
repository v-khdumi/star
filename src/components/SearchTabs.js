import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * SearchTabs - A component that provides search tabs similar to homepage search
 * 
 * @param {string} initialQuery - Initial search query to prefill
 * @returns {JSX.Element}
 */
const SearchTabs = ({ initialQuery = '' }) => {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const navigate = useNavigate();
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Folosește 'type' în loc de 'category' pentru consistență cu homepage
      if (activeTab !== 'all') {
        navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}&type=${activeTab}`);
      } else {
        navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
      <div className="flex flex-col">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 overflow-x-auto hide-scrollbar pb-2">
          <button
            className={`py-2 px-4 font-medium text-sm border-b-2 -mb-px flex items-center whitespace-nowrap ${
              activeTab === 'all' ? 'text-primary-600 border-primary-500' : 'text-gray-500 border-transparent'
            }`}
            onClick={() => setActiveTab('all')}
          >
            <i className="fas fa-search mr-2"></i>
            Toate
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm border-b-2 -mb-px flex items-center whitespace-nowrap ${
              activeTab === 'productions' ? 'text-primary-600 border-primary-500' : 'text-gray-500 border-transparent'
            }`}
            onClick={() => setActiveTab('productions')}
          >
            <i className="fas fa-theater-masks mr-2"></i>
            Spectacole
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm border-b-2 -mb-px flex items-center whitespace-nowrap ${
              activeTab === 'works' ? 'text-primary-600 border-primary-500' : 'text-gray-500 border-transparent'
            }`}
            onClick={() => setActiveTab('works')}
          >
            <i className="fas fa-book mr-2"></i>
            Lucrări
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm border-b-2 -mb-px flex items-center whitespace-nowrap ${
              activeTab === 'persons' ? 'text-primary-600 border-primary-500' : 'text-gray-500 border-transparent'
            }`}
            onClick={() => setActiveTab('persons')}
          >
            <i className="fas fa-user mr-2"></i>
            Persoane
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm border-b-2 -mb-px flex items-center whitespace-nowrap ${
              activeTab === 'institutions' ? 'text-primary-600 border-primary-500' : 'text-gray-500 border-transparent'
            }`}
            onClick={() => setActiveTab('institutions')}
          >
            <i className="fas fa-building mr-2"></i>
            Instituții
          </button>
        </div>
        
        {/* Search form */}
        <div className="pt-3">
          <form onSubmit={handleSearch} className="relative flex">
            <input
              type="text"
              placeholder={`Caută ${
                activeTab === 'all' ? 'în toate categoriile' :
                activeTab === 'productions' ? 'spectacole' :
                activeTab === 'works' ? 'lucrări' :
                activeTab === 'persons' ? 'persoane' :
                'instituții'
              }...`}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring focus:ring-primary-500 focus:ring-opacity-50 pl-4 pr-10 py-2"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
              aria-label="Search"
            >
              <i className="fas fa-search"></i>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SearchTabs;
