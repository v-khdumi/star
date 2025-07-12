import React from 'react';
import PropTypes from 'prop-types';
import { StandardCard, StandardTable, StandardPagination, StandardButton, StandardAlert } from './';

/**
 * StandardListView - Unified list view component for absolute consistency
 * Ensures all list pages (persons, institutions, productions, works) look identical
 */
const StandardListView = ({
  data = [],
  columns = [],
  loading = false,
  error = null,
  emptyMessage = "Nu există date disponibile",
  emptyIcon = "fas fa-inbox",
  
  // Pagination props
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  
  // Admin functionality
  showAddButton = false,
  addButtonText = "Adaugă",
  addButtonIcon = "fas fa-plus",
  onAdd,
  
  // Additional props
  title,
  subtitle,
  className = ''
}) => {
  // Calculate displayed items info
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Loading state
  if (loading) {
    return (
      <div className={`standard-card ${className}`}>
        <div className="standard-card-body">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="loading-spinner mx-auto mb-4"></div>
              <p className="text-gray-500">Se încarcă datele...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <StandardAlert type="error" message={error} className={className} />
    );
  }

  // Empty state
  if (!data.length) {
    return (
      <div className={`standard-card ${className}`}>
        <div className="standard-card-body">
          <div className="text-center py-12">
            <i className={`${emptyIcon} text-gray-300 text-4xl mb-4`}></i>
            <p className="text-gray-500 text-lg">{emptyMessage}</p>
            {showAddButton && (
              <div className="mt-6">
                <StandardButton
                  variant="primary"
                  onClick={onAdd}
                  icon={addButtonIcon}
                >
                  {addButtonText}
                </StandardButton>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`table-wrapper ${className}`}>
      {/* Card Header with title and add button */}
      {(title || showAddButton) && (
        <div className="standard-card-header">
          <div className="flex items-center justify-between">
            <div>
              {title && (
                <h3 className="heading-sm mb-0">{title}</h3>
              )}
              {subtitle && (
                <p className="text-muted mt-1">{subtitle}</p>
              )}
            </div>
            {showAddButton && (
              <StandardButton
                variant="primary"
                onClick={onAdd}
                icon={addButtonIcon}
                size="sm"
              >
                {addButtonText}
              </StandardButton>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <StandardTable
        data={data}
        columns={columns}
        loading={loading}
        emptyMessage={emptyMessage}
        emptyIcon={emptyIcon}
      />

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="pagination-wrapper">
          <div className="pagination-info">
            <p>
              Afișez <span className="font-medium">{startItem}</span> - <span className="font-medium">{endItem}</span> din <span className="font-medium">{totalItems}</span> rezultate
            </p>
          </div>
          <StandardPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};

StandardListView.propTypes = {
  data: PropTypes.array,
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      header: PropTypes.string.isRequired,
      render: PropTypes.func,
      sortable: PropTypes.bool,
      className: PropTypes.string
    })
  ).isRequired,
  loading: PropTypes.bool,
  error: PropTypes.string,
  emptyMessage: PropTypes.string,
  emptyIcon: PropTypes.string,
  
  // Pagination
  currentPage: PropTypes.number,
  totalPages: PropTypes.number,
  totalItems: PropTypes.number,
  pageSize: PropTypes.number,
  onPageChange: PropTypes.func,
  
  // Admin functionality
  showAddButton: PropTypes.bool,
  addButtonText: PropTypes.string,
  addButtonIcon: PropTypes.string,
  onAdd: PropTypes.func,
  
  // Additional
  title: PropTypes.string,
  subtitle: PropTypes.string,
  className: PropTypes.string
};

export default StandardListView;
