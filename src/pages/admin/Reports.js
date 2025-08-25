import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert } from '../../components/common';
import { getUserActivity, getContentStats, getInstitutionStats } from '../../services/adminApi';

const Reports = () => {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [reportData, setReportData] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    endDate: new Date().toISOString().split('T')[0] // today
  });

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }
  const reportTypes = [
    {
      id: 'user-activity',
      title: 'Activitate utilizatori',
      description: 'Raport detaliat cu activitatea utilizatorilor în sistem',
      icon: 'fas fa-users',
      color: 'from-blue-500 to-blue-600',
      api: getUserActivity,
      requiresDateRange: true
    },
    {
      id: 'content-stats',
      title: 'Statistici conținut',
      description: 'Analiză completă a conținutului pe instituții',
      icon: 'fas fa-chart-bar',
      color: 'from-green-500 to-green-600',
      api: getContentStats,
      requiresDateRange: true
    },
    {
      id: 'institution-stats',
      title: 'Raport instituții',
      description: 'Statistici detaliate pentru fiecare instituție',
      icon: 'fas fa-building',
      color: 'from-purple-500 to-purple-600',
      api: getInstitutionStats,
      requiresDateRange: false
    }
  ];
  const generateReport = async (reportType) => {
    try {
      setLoading(true);
      setError(null);
      setSelectedReport(reportType);
      
      // Prepare options based on report type
      let options = {};
      if (reportType.requiresDateRange) {
        options = {
          start_date: dateRange.startDate,
          end_date: dateRange.endDate
        };
      }
        const response = await reportType.api(options);
      
      console.log('Report response:', response);
      console.log('Report data:', response.data);
      
      if (response.success) {
        setReportData(response.data);
        setSuccess(`Raportul "${reportType.title}" a fost generat cu succes`);
      } else {
        setError(`Eroare la generarea raportului: ${response.error}`);
      }
    } catch (err) {
      console.error('Error generating report:', err);
      setError(`Eroare la generarea raportului: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };
  const downloadCSV = async (reportType) => {
    try {
      setLoading(true);
      
      // Prepare options based on report type
      let options = { format: 'csv' };
      if (reportType.requiresDateRange) {
        options = {
          ...options,
          start_date: dateRange.startDate,
          end_date: dateRange.endDate
        };
      }
      
      const response = await reportType.api(options);
      
      // Handle different response formats
      let csvContent;
      if (typeof response === 'string') {
        // Direct CSV string response
        csvContent = response;
      } else if (response.success && response.data) {
        // JSON wrapped response
        csvContent = response.data;
      } else if (response.data) {
        // Direct data response
        csvContent = response.data;
      } else {
        throw new Error(response.error || 'Răspuns invalid de la server');
      }
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType.id}-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setSuccess(`Raportul CSV "${reportType.title}" a fost descărcat`);
    } catch (err) {
      console.error('Error downloading CSV:', err);
      setError(`Eroare la descărcarea raportului: ${err.message || 'undefined'}`);
    } finally {
      setLoading(false);
    }
  };
  const renderReportData = () => {
    if (!reportData || !selectedReport) return null;

    return (
      <StandardCard>
        <div className="p-6">          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
            <h3 className="text-lg font-semibold text-gray-900">
              <i className={`${selectedReport.icon} mr-2 text-gray-500`}></i>
              {selectedReport.title}
            </h3>
            <StandardButton
              variant="outline"
              size="small"
              onClick={() => downloadCSV(selectedReport)}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              <i className="fas fa-download mr-2"></i>
              Descarcă CSV
            </StandardButton>
          </div>
            {/* Report Summary */}
          {reportData.summary && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Sumar raport</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                {Object.entries(reportData.summary).map(([key, value]) => (
                  <div key={key} className="text-center p-2 bg-white rounded border">
                    <div className="text-lg font-semibold text-gray-900">{value}</div>
                    <div className="text-gray-600 text-xs sm:text-sm">{key.replace(/_/g, ' ')}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Report Period */}
          {reportData.period && (
            <div className="mb-4 text-sm text-gray-600">
              <i className="fas fa-calendar-alt mr-2"></i>
              Perioada: {reportData.period.start_date} - {reportData.period.end_date}
            </div>
          )}
            {/* Report Data Table */}
          {(() => {
            // Determine what data to display based on report type
            let dataToDisplay = [];
            if (selectedReport.id === 'user-activity' && reportData.users) {
              dataToDisplay = reportData.users;
            } else if (selectedReport.id === 'content-stats' && reportData.institutions) {
              dataToDisplay = reportData.institutions;
            } else if (selectedReport.id === 'institution-stats' && reportData.institutions) {
              dataToDisplay = reportData.institutions;
            } else if (Array.isArray(reportData)) {
              dataToDisplay = reportData;
            }              return Array.isArray(dataToDisplay) && dataToDisplay.length > 0 ? (              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <div className="min-w-full inline-block align-middle">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        {Object.keys(dataToDisplay[0] || {}).map(key => {
                          // Hide certain columns on small screens for institution reports
                          const isHiddenOnSmall = selectedReport.id === 'institution-stats' && 
                            ['founded_year', 'county', 'phone', 'email', 'website'].includes(key);
                          
                          return (
                            <th
                              key={key}
                              className={`px-3 py-3 sm:px-6 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                                isHiddenOnSmall ? 'hidden lg:table-cell' : ''
                              }`}
                            >
                              {key.replace(/_/g, ' ')}
                            </th>
                          );
                        })}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {dataToDisplay.map((row, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        {Object.entries(row).map(([key, value], cellIndex) => {
                          // Hide certain columns on small screens for institution reports
                          const isHiddenOnSmall = selectedReport.id === 'institution-stats' && 
                            ['founded_year', 'county', 'phone', 'email', 'website'].includes(key);
                          
                          // Truncate long text for email and website
                          let displayValue = value || '-';
                          if (key === 'email' || key === 'website') {
                            displayValue = value && value.length > 25 ? value.substring(0, 25) + '...' : (value || '-');
                          }
                          
                          return (
                            <td 
                              key={cellIndex}
                              className={`px-3 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm text-gray-900 ${
                                isHiddenOnSmall ? 'hidden lg:table-cell' : ''
                              } ${key === 'email' || key === 'website' ? 'max-w-xs' : ''}`}
                              title={value} // Show full value on hover
                            >
                              {key === 'last_access' && value ? 
                                new Date(value).toLocaleDateString('ro-RO') : 
                                displayValue
                              }
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <i className="fas fa-chart-line text-4xl text-gray-400 mb-4"></i>
                <p className="text-gray-500">Nu există date disponibile pentru această perioadă</p>
              </div>
            );
          })()}
          
          {/* Generated timestamp */}
          {reportData.generated_at && (
            <div className="mt-4 text-xs text-gray-500">
              <i className="fas fa-clock mr-1"></i>
              Generat la: {new Date(reportData.generated_at).toLocaleString('ro-RO')}
            </div>
          )}
        </div>
      </StandardCard>
    );
  };

  return (
    <AdminLayout
      title="Rapoarte și analize"
      subtitle="Generează rapoarte detaliate despre activitatea platformei"
    >
      <div className="space-y-6">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}        {/* Date Range Selector */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              <i className="fas fa-calendar-alt mr-2 text-gray-500"></i>
              Perioada de analiză
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data de început
                </label>                <input
                  type="text"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                  placeholder="ex: 2023, Ianuarie 2023, 1 ianuarie 2023"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data de sfârșit
                </label>                <input
                  type="text"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                  placeholder="ex: 2024, Decembrie 2024, 31 decembrie 2024"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <StandardButton
                variant="outline"
                size="small"
                onClick={() => setDateRange({
                  startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                  endDate: new Date().toISOString().split('T')[0]
                })}
                className="w-full"
              >
                <span className="hidden sm:inline">Ultima săptămână</span>
                <span className="sm:hidden">7 zile</span>
              </StandardButton>
              <StandardButton
                variant="outline"
                size="small"
                onClick={() => setDateRange({
                  startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                  endDate: new Date().toISOString().split('T')[0]
                })}
                className="w-full"
              >
                <span className="hidden sm:inline">Ultima lună</span>
                <span className="sm:hidden">30 zile</span>
              </StandardButton>
              <StandardButton
                variant="outline"
                size="small"
                onClick={() => setDateRange({
                  startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                  endDate: new Date().toISOString().split('T')[0]
                })}
                className="w-full"
              >
                <span className="hidden sm:inline">Ultimele 3 luni</span>
                <span className="sm:hidden">90 zile</span>
              </StandardButton>
            </div>
          </div>
        </StandardCard>        {/* Report Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {reportTypes.map((reportType) => (
            <StandardCard key={reportType.id}>
              <div className="p-4 sm:p-6">
                <div className="flex items-center mb-4">
                  <div className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gradient-to-r ${reportType.color} flex items-center justify-center`}>
                    <i className={`${reportType.icon} text-white text-lg sm:text-xl`}></i>
                  </div>
                  <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">{reportType.title}</h3>
                  </div>
                </div>
                  <p className="text-sm text-gray-600 mb-4">
                  {reportType.description}
                  {reportType.requiresDateRange && (
                    <span className="block text-xs text-orange-600 mt-1">
                      <i className="fas fa-calendar-alt mr-1"></i>
                      Necesită perioada de analiză
                    </span>
                  )}
                </p>
                  <div className="flex flex-col gap-2 mt-4">
                  <StandardButton
                    onClick={() => generateReport(reportType)}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading && selectedReport?.id === reportType.id ? (
                      <>
                        <i className="fas fa-spinner fa-spin mr-2"></i>
                        <span className="hidden sm:inline">Generare...</span>
                        <span className="sm:hidden">Se generează...</span>
                      </>
                    ) : (
                      <>
                        <i className="fas fa-eye mr-2"></i>
                        Vizualizează
                      </>
                    )}
                  </StandardButton>
                  <StandardButton
                    variant="outline"
                    onClick={() => downloadCSV(reportType)}
                    disabled={loading}
                    className="w-full"
                  >
                    <i className="fas fa-download mr-2"></i>
                    <span className="hidden sm:inline">Descarcă CSV</span>
                    <span className="sm:hidden">CSV</span>
                  </StandardButton>
                </div>
              </div>
            </StandardCard>
          ))}
        </div>

        {/* Report Data Display */}
        {renderReportData()}
      </div>
    </AdminLayout>
  );
};

export default Reports;

