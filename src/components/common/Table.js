import React, { useState } from 'react';

/**
 * Modern, responsive Table component
 * 
 * @param {Object} props
 * @param {Array} props.columns - Table column configuration
 * @param {Array} props.data - Table data
 * @param {string} props.className - Additional classnames
 * @param {function} props.onRowClick - Row click handler
 * @param {boolean} props.isLoading - Show loading state
 * @param {string} props.emptyMessage - Message to show when no data is available
 * @param {boolean} props.striped - Add striped rows
 * @param {boolean} props.hover - Add hover effect to rows
 * @param {boolean} props.small - Smaller table with reduced padding
 */
const Table = ({ 
  columns, 
  data = [], 
  className = '', 
  onRowClick,
  isLoading = false,
  emptyMessage = 'Nu există date de afișat',
  striped = true,
  hover = true,
  small = false
}) => {
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');

  const handleSort = (column) => {
    if (!column.sortable) return;
    
    if (sortColumn === column.key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column.key);
      setSortDirection('asc');
    }
  };

  // Sort data if a column is selected
  const sortedData = React.useMemo(() => {
    if (!sortColumn) return data;
    
    const sortableColumn = columns.find(col => col.key === sortColumn);
    if (!sortableColumn || !sortableColumn.sortable) return data;
    
    return [...data].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];
      
      // Handle null/undefined values
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return sortDirection === 'asc' ? -1 : 1;
      if (bValue == null) return sortDirection === 'asc' ? 1 : -1;
      
      // Custom sort function
      if (sortableColumn.sortFn) {
        return sortableColumn.sortFn(aValue, bValue) * (sortDirection === 'asc' ? 1 : -1);
      }
      
      // Default sort
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return aValue.localeCompare(bValue) * (sortDirection === 'asc' ? 1 : -1);
      }
      
      return (aValue - bValue) * (sortDirection === 'asc' ? 1 : -1);
    });
  }, [data, sortColumn, sortDirection, columns]);

  // Loading state
  if (isLoading) {
    return (
      <div className="table-container animate-pulse">
        <div className="h-10 bg-secondary-200 rounded mb-2"></div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-16 bg-secondary-100 rounded mb-2"></div>
        ))}
      </div>
    );
  }

  // Empty state
  if (!data.length) {
    return (
      <div className="table-container bg-white border border-secondary-200 rounded-lg p-6 text-center">
        <div className="text-secondary-500">{emptyMessage}</div>
      </div>
    );
  }

  // Responsive wrapper for mobile
  const renderMobileTable = () => (
    <div className="md:hidden">
      {sortedData.map((row, index) => (
        <div 
          key={row.id || index} 
          className={`bg-white border border-secondary-200 rounded-lg mb-4 overflow-hidden ${hover ? 'hover:bg-secondary-50' : ''} ${onRowClick ? 'cursor-pointer' : ''}`}
          onClick={() => onRowClick && onRowClick(row)}
        >
          <div className="p-4 space-y-3">
            {columns.map(col => (
              <div key={col.key} className="flex justify-between">
                <div className="font-medium text-secondary-700">{col.header}</div>
                <div className="text-right">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  // Desktop table
  const renderDesktopTable = () => (
    <div className="hidden md:block table-container">
      <table className={`table-modern ${className}`}>
        <thead>
          <tr>
            {columns.map(column => (
              <th 
                key={column.key} 
                className={`${small ? 'px-3 py-2' : 'px-6 py-3'} ${column.sortable ? 'cursor-pointer select-none' : ''}`}
                onClick={() => handleSort(column)}
              >
                <div className="flex items-center">
                  <span className={column.headerClassName || ''}>{column.header}</span>
                  
                  {column.sortable && (
                    <span className="ml-1">
                      {sortColumn === column.key ? (
                        <i className={`fas fa-sort-${sortDirection === 'asc' ? 'up' : 'down'} text-primary-500`}></i>
                      ) : (
                        <i className="fas fa-sort text-secondary-300"></i>
                      )}
                    </span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row, rowIndex) => (
            <tr 
              key={row.id || rowIndex}
              className={`
                ${onRowClick ? 'cursor-pointer' : ''}
                ${striped && rowIndex % 2 ? 'bg-secondary-50' : ''}
                ${hover ? 'hover:bg-secondary-100' : ''}
              `}
              onClick={() => onRowClick && onRowClick(row)}
            >
              {columns.map(column => (
                <td key={`${rowIndex}-${column.key}`} className={`${small ? 'px-3 py-2' : 'px-6 py-4'}`}>
                  <div className={column.cellClassName || ''}>
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div>
      {renderMobileTable()}
      {renderDesktopTable()}
    </div>
  );
};

export default Table;
