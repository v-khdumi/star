import React, { useState, useEffect } from 'react';
import { StandardCard, StandardAlert } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

const DatabaseVisualization = () => {
  const [schema, setSchema] = useState({
    tables: [],
    columns: [],
    foreignKeys: [],
    primaryKeys: [],
    rowCounts: []
  });
  const [formFields, setFormFields] = useState({
    formFields: [],
    institutionTypes: [],
    correlations: []
  });
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableData, setTableData] = useState({ rows: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('schema');

  useEffect(() => {
    fetchDatabaseSchema();
    fetchFormFields();
  }, []);

  const fetchDatabaseSchema = async () => {
    try {
      const response = await apiAdapter.get('/admin/database/schema');
      if (response.success) {
        setSchema(response.data);
      } else {
        setError('Failed to fetch database schema');
      }
    } catch (err) {
      setError('Error fetching database schema: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchFormFields = async () => {
    try {
      const response = await apiAdapter.get('/admin/database/form-fields');
      if (response.success) {
        setFormFields(response.data);
      } else {
        setError('Failed to fetch form fields mapping');
      }
    } catch (err) {
      setError('Error fetching form fields: ' + err.message);
    }
  };

  const fetchTableData = async (tableName, page = 1) => {
    try {
      setLoading(true);
      const response = await apiAdapter.get(`/admin/database/table/${tableName}?page=${page}&limit=50`);
      if (response.success) {
        setTableData(response.data);
        setSelectedTable(tableName);
      } else {
        setError(`Failed to fetch data for table ${tableName}`);
      }
    } catch (err) {
      setError('Error fetching table data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getTableColumns = (tableName) => {
    return schema.columns.filter(col => col.table_name === tableName);
  };

  const getTableForeignKeys = (tableName) => {
    return schema.foreignKeys.filter(fk => fk.table_name === tableName);
  };

  const getTablePrimaryKeys = (tableName) => {
    return schema.primaryKeys.filter(pk => pk.table_name === tableName);
  };

  const getTableRowCount = (tableName) => {
    const countData = schema.rowCounts.find(rc => rc.table_name === tableName);
    return countData ? countData.row_count : 0;
  };

  const renderSchemaTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {schema.tables.map(table => (
          <StandardCard key={table.table_name} className="cursor-pointer hover:shadow-lg transition-shadow">
            <div onClick={() => fetchTableData(table.table_name)} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-lg text-gray-800">
                  {table.table_name}
                </h3>
                <span className="text-sm text-gray-500">
                  {getTableRowCount(table.table_name)} rows
                </span>
              </div>
              
              <div className="space-y-2">
                <div className="text-sm text-gray-600">
                  <strong>Columns:</strong> {getTableColumns(table.table_name).length}
                </div>
                
                <div className="text-sm text-gray-600">
                  <strong>Primary Keys:</strong> {getTablePrimaryKeys(table.table_name).length}
                </div>
                
                <div className="text-sm text-gray-600">
                  <strong>Foreign Keys:</strong> {getTableForeignKeys(table.table_name).length}
                </div>
                
                <div className="text-sm text-gray-600">
                  <strong>Type:</strong> {table.table_type}
                </div>
              </div>
              
              {getTableForeignKeys(table.table_name).length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="text-xs text-gray-500 mb-1">Relations:</div>
                  {getTableForeignKeys(table.table_name).map(fk => (
                    <div key={fk.constraint_name} className="text-xs text-blue-600">
                      {fk.column_name} → {fk.foreign_table_name}.{fk.foreign_column_name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </StandardCard>
        ))}
      </div>
    </div>
  );

  const renderTableDataTab = () => (
    <div className="space-y-4">
      {selectedTable ? (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold">Table: {selectedTable}</h3>
            <button
              onClick={() => setSelectedTable(null)}
              className="text-gray-500 hover:text-gray-700"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
          
          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-2">
              <strong>Columns:</strong> {getTableColumns(selectedTable).length} |
              <strong> Total Rows:</strong> {tableData.pagination?.total || 0}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {getTableColumns(selectedTable).map(col => (
                <div key={col.column_name} className="text-xs bg-gray-50 p-2 rounded">
                  <div className="font-medium">{col.column_name}</div>
                  <div className="text-gray-500">{col.data_type}{col.character_maximum_length ? `(${col.character_maximum_length})` : ''}</div>
                  <div className="text-gray-400">{col.is_nullable === 'YES' ? 'nullable' : 'not null'}</div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-200 rounded-lg">
              <thead className="bg-gray-50">
                <tr>
                  {getTableColumns(selectedTable).map(col => (
                    <th key={col.column_name} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {col.column_name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {tableData.rows.map((row, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    {getTableColumns(selectedTable).map(col => (
                      <td key={col.column_name} className="px-4 py-2 text-sm text-gray-900 max-w-xs truncate">
                        {row[col.column_name] !== null ? String(row[col.column_name]) : 'NULL'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {tableData.pagination && (
            <div className="mt-4 text-sm text-gray-600">
              Page {tableData.pagination.page} of {tableData.pagination.totalPages}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="text-gray-500">
            <i className="fas fa-table text-4xl mb-4"></i>
            <p>Select a table from the Schema tab to view its data</p>
          </div>
        </div>
      )}
    </div>
  );

  const renderFormFieldsTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StandardCard>
          <div className="p-4">
            <h3 className="font-semibold text-lg mb-4">Institution Types</h3>
            <div className="space-y-2">
              {formFields.institutionTypes.map(type => (
                <div key={type.type_name} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="font-medium">{type.type_name || 'Unknown'}</span>
                  <span className="text-sm text-gray-500">{type.count} institutions</span>
                </div>
              ))}
            </div>
          </div>
        </StandardCard>
        
        <StandardCard>
          <div className="p-4">
            <h3 className="font-semibold text-lg mb-4">Data Correlations</h3>
            <div className="space-y-3">
              {formFields.correlations.map(correlation => (
                <div key={correlation.table_type} className="bg-gray-50 p-3 rounded">
                  <div className="font-medium capitalize mb-2">{correlation.table_type}s</div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>Total: {correlation.total_count}</div>
                    {Object.entries(correlation).map(([key, value]) => {
                      if (key !== 'table_type' && key !== 'total_count') {
                        return (
                          <div key={key}>
                            {key.replace('with_', '').replace('_', ' ')}: {value}
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </StandardCard>
      </div>
      
      <StandardCard>
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-4">Form Fields Configuration</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-200 rounded-lg">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Institution</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Field Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Field Type</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Required</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Order</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {formFields.formFields.map((field, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-sm text-gray-900">{field.institution_name || 'Global'}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{field.field_name}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{field.field_type}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{field.is_required ? 'Yes' : 'No'}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{field.field_order}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </StandardCard>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <h2 className="text-2xl font-bold text-gray-900">Database Visualization</h2>
        <div className="text-sm text-gray-500">
          Tables: {schema.tables.length} | Total Rows: {schema.rowCounts.reduce((sum, rc) => sum + rc.row_count, 0)}
        </div>
      </div>

      {error && (
        <StandardAlert type="error" message={error} />
      )}

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('schema')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'schema' 
                ? 'border-primary-500 text-primary-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-database mr-2"></i>
            Schema Overview
          </button>
          <button
            onClick={() => setActiveTab('data')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'data' 
                ? 'border-primary-500 text-primary-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-table mr-2"></i>
            Table Data
          </button>
          <button
            onClick={() => setActiveTab('forms')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'forms' 
                ? 'border-primary-500 text-primary-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-forms mr-2"></i>
            Form Fields & Correlations
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'schema' && renderSchemaTab()}
        {activeTab === 'data' && renderTableDataTab()}
        {activeTab === 'forms' && renderFormFieldsTab()}
      </div>
    </div>
  );
};

export default DatabaseVisualization;