import React from 'react';
import PropTypes from 'prop-types';

/**
 * StandardPagination - Componenta paginare standard
 * 
 * @param {Object} props
 * @param {number} props.currentPage - Pagina curenta
 * @param {number} props.totalPages - Numarul total de pagini
 * @param {function} props.onPageChange - Handler pentru schimbarea paginii
 * @param {number} props.totalItems - Numarul total de elemente (optional)
 * @param {number} props.itemsPerPage - Numarul de elemente per pagina (optional)
 * @param {string} props.className - Clase CSS suplimentare
 * @param {boolean} props.showInfo - Daca sa afiseze informatii despre pagina
 */
const StandardPagination = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
  className = '',
  showInfo = true
}) => {
  if (totalPages <= 1) return null;

  const getVisiblePages = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];

    for (let i = Math.max(2, currentPage - delta); 
         i <= Math.min(totalPages - 1, currentPage + delta); 
         i++) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, '...');
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push('...', totalPages);
    } else {
      rangeWithDots.push(totalPages);
    }

    return rangeWithDots;
  };

  const visiblePages = getVisiblePages();

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between ${className}`}>
      {/* Info Text */}
      {showInfo && totalItems && itemsPerPage && (
        <div className="text-sm text-gray-700 mb-4 sm:mb-0">
          Afișând{' '}
          <span className="font-medium">
            {Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)}
          </span>{' '}
          -{' '}
          <span className="font-medium">
            {Math.min(currentPage * itemsPerPage, totalItems)}
          </span>{' '}
          din{' '}
          <span className="font-medium">{totalItems}</span>{' '}
          rezultate
        </div>
      )}

      {/* Pagination Controls */}
      <nav className="flex items-center space-x-1">
        {/* Previous Button */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="
            relative inline-flex items-center px-3 py-2 text-sm font-medium
            text-gray-500 bg-white border border-gray-300 rounded-l-md
            hover:bg-gray-50 hover:text-gray-700 transition-colors
            disabled:opacity-50 disabled:cursor-not-allowed
          "
          title="Pagina anterioară"
        >
          <i className="fas fa-chevron-left"></i>
        </button>

        {/* Page Numbers */}
        {visiblePages.map((page, index) => {
          if (page === '...') {
            return (
              <span
                key={index}
                className="
                  relative inline-flex items-center px-4 py-2 text-sm font-medium
                  text-gray-700 bg-white border border-gray-300
                "
              >
                ...
              </span>
            );
          }

          const isActive = page === currentPage;
          return (
            <button
              key={index}
              onClick={() => onPageChange(page)}
              className={`
                relative inline-flex items-center px-4 py-2 text-sm font-medium
                border transition-colors
                ${isActive
                  ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                }
              `}
            >
              {page}
            </button>
          );
        })}

        {/* Next Button */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="
            relative inline-flex items-center px-3 py-2 text-sm font-medium
            text-gray-500 bg-white border border-gray-300 rounded-r-md
            hover:bg-gray-50 hover:text-gray-700 transition-colors
            disabled:opacity-50 disabled:cursor-not-allowed
          "
          title="Pagina următoare"
        >
          <i className="fas fa-chevron-right"></i>
        </button>
      </nav>
    </div>
  );
};

StandardPagination.propTypes = {
  currentPage: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  onPageChange: PropTypes.func.isRequired,
  totalItems: PropTypes.number,
  itemsPerPage: PropTypes.number,
  className: PropTypes.string,
  showInfo: PropTypes.bool
};

export default StandardPagination;
