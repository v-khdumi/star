import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardTable - Componenta table standard pentru listari
 * 
 * @param {Object} props
 * @param {Array} props.columns - Definitiile coloanelor
 * @param {Array} props.data - Datele pentru tabel
 * @param {boolean} props.loading - Stare de loading
 * @param {string} props.emptyMessage - Mesaj pentru tabel gol
 * @param {boolean} props.hoverable - Efecte de hover pe randuri
 * @param {function} props.onRowClick - Handler pentru click pe rand
 * @param {string} props.className - Clase CSS suplimentare
 */
const StandardTable = ({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = 'Nu există date disponibile',
  hoverable = true,
  onRowClick,
  className = ''
}) => {
  if (loading) {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}>
        <div className="animate-pulse">
          {/* Table header skeleton */}
          <div className="border-b border-gray-200 bg-gray-50">
            <div className="px-6 py-3">
              <div className="flex space-x-4">
                {[...Array(columns.length || 3)].map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded flex-1"></div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Table body skeleton */}
          {[...Array(5)].map((_, i) => (
            <div key={i} className="border-b border-gray-100 px-6 py-4">
              <div className="flex space-x-4">
                {[...Array(columns.length || 3)].map((_, j) => (
                  <div key={j} className="h-4 bg-gray-200 rounded flex-1"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}>
        <div className="text-center py-12">
          <i className="fas fa-table text-gray-300 text-4xl mb-4"></i>
          <p className="text-gray-500 text-lg">{emptyMessage}</p>
        </div>
      </div>
    );
  }  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 ${className}`}>
      <div className="overflow-x-auto max-w-full">
        <table className="w-full divide-y divide-gray-200 table-fixed">
          {/* Table Header */}
          <thead className="bg-gray-50">
            <tr>              {columns.map((column, index) => (
                <th
                  key={index}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap ${
                    column.key === 'actions' ? 'w-48 min-w-48' : ''
                  }`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                onClick={() => onRowClick && onRowClick(row, rowIndex)}
                className={`
                  ${hoverable ? 'hover:bg-gray-50 transition-colors duration-150' : ''}
                  ${onRowClick ? 'cursor-pointer' : ''}
                `}
              >                {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    className={`px-6 py-4 text-sm ${
                      column.cellClassName || 'text-gray-900'
                    } ${
                      column.key === 'actions' ? 'w-48 min-w-48' : ''
                    }`}
                  >
                    {column.render 
                      ? column.render(row[column.key], row, rowIndex)
                      : row[column.key] || '-'
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

StandardTable.propTypes = {
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      header: PropTypes.string.isRequired,
      render: PropTypes.func,
      cellClassName: PropTypes.string
    })
  ).isRequired,
  data: PropTypes.array.isRequired,
  loading: PropTypes.bool,
  emptyMessage: PropTypes.string,
  hoverable: PropTypes.bool,
  onRowClick: PropTypes.func,
  className: PropTypes.string
};

export default StandardTable;
