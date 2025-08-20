import React from 'react';

const TabsNavigation = ({ tabs, activeTab, setActiveTab }) => {
  return (
    <div className="flex border-b border-gray-200 mb-3 overflow-x-auto scrollbar-hide flex-shrink-0">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`flex items-center gap-1 px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors
            ${activeTab === tab.id
              ? 'text-blue-600 border-b-2 border-blue-500'
              : 'text-gray-500 hover:text-blue-600'
            }
          `}
          onClick={() => setActiveTab(tab.id)}
        >
          <i className={`${tab.icon} ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}`}></i>
          {tab.label}
        </button>
      ))}
    </div>
  );
};

export default TabsNavigation;
