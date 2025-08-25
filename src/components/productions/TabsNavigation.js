import React from 'react';

const TabsNavigation = ({ tabs, activeTab, setActiveTab }) => {
  return (
    <div className="flex border-b border-gray-200 mb-3 overflow-x-auto scrollbar-hide flex-shrink-0 tabs-container">
      <div className="flex min-w-max">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`flex items-center gap-1 px-2 sm:px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0
              ${activeTab === tab.id
                ? 'text-blue-600 border-b-2 border-blue-500'
                : 'text-gray-500 hover:text-blue-600'
              }
            `}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`${tab.icon} text-xs ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}`}></i>
            <span className="hidden sm:inline ml-1">{tab.label}</span>
            <span className="sm:hidden ml-1 text-xs">{tab.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default TabsNavigation;
