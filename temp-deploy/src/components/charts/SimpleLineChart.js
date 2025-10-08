import React from 'react';

const SimpleLineChart = ({ data, title, height = 200 }) => {
  console.log('SimpleLineChart received data:', data);
  
  if (!data || data.length === 0) {
    return (
      <div className="h-32 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <i className="fas fa-chart-line text-2xl mb-2"></i>
          <p className="text-sm">Nu există date disponibile</p>
        </div>
      </div>
    );
  }

  // Find max value for scaling
  const maxValue = Math.max(...data.map(d => d.totalTokens));
  const maxValueWithPadding = maxValue * 1.1; // Add 10% padding

  // SVG dimensions
  const width = 800;
  const svgHeight = height;
  const margin = { top: 20, right: 30, bottom: 40, left: 60 };
  const chartWidth = width - margin.left - margin.right;
  const chartHeight = svgHeight - margin.top - margin.bottom;

  // Create path for line
  const createPath = (data) => {
    if (data.length === 0) return '';
    
    const points = data.map((d, i) => {
      const x = margin.left + (i * chartWidth) / (data.length - 1);
      const y = margin.top + chartHeight - (d.totalTokens / maxValueWithPadding) * chartHeight;
      return `${x},${y}`;
    });
    
    return `M ${points.join(' L ')}`;
  };

  // Create area path for fill
  const createAreaPath = (data) => {
    if (data.length === 0) return '';
    
    const points = data.map((d, i) => {
      const x = margin.left + (i * chartWidth) / (data.length - 1);
      const y = margin.top + chartHeight - (d.totalTokens / maxValueWithPadding) * chartHeight;
      return `${x},${y}`;
    });
    
    const firstX = margin.left;
    const lastX = margin.left + chartWidth;
    const bottomY = margin.top + chartHeight;
    
    return `M ${firstX},${bottomY} L ${points.join(' L ')} L ${lastX},${bottomY} Z`;
  };

  // Format number for display
  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const linePath = createPath(data);
  const areaPath = createAreaPath(data);

  return (
    <div className="w-full bg-white rounded-lg p-4">
      {title && (
        <h4 className="text-sm font-medium text-gray-700 mb-4">{title}</h4>
      )}
      
      <div className="overflow-x-auto">
        <svg width={width} height={svgHeight} className="w-full">
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#f3f4f6" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width={width} height={svgHeight} fill="url(#grid)" opacity="0.5"/>
          
          {/* Y-axis labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = margin.top + chartHeight - (ratio * chartHeight);
            const value = Math.round(maxValueWithPadding * ratio);
            return (
              <g key={i}>
                <line 
                  x1={margin.left - 5} 
                  y1={y} 
                  x2={margin.left} 
                  y2={y} 
                  stroke="#6b7280" 
                  strokeWidth="1"
                />
                <text 
                  x={margin.left - 10} 
                  y={y + 4} 
                  textAnchor="end" 
                  className="text-xs fill-gray-600"
                >
                  {formatNumber(value)}
                </text>
              </g>
            );
          })}
          
          {/* Area fill */}
          {areaPath && (
            <path
              d={areaPath}
              fill="url(#gradient)"
              opacity="0.3"
            />
          )}
          
          {/* Line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          
          {/* Data points */}
          {data.map((d, i) => {
            const x = margin.left + (i * chartWidth) / (data.length - 1);
            const y = margin.top + chartHeight - (d.totalTokens / maxValueWithPadding) * chartHeight;
            return (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r="4"
                  fill="#3b82f6"
                  stroke="white"
                  strokeWidth="2"
                />
                {/* Tooltip on hover */}
                <circle
                  cx={x}
                  cy={y}
                  r="8"
                  fill="transparent"
                  className="cursor-pointer"
                >
                  <title>{`${d.day}: ${formatNumber(d.totalTokens)} token-uri`}</title>
                </circle>
              </g>
            );
          })}
          
          {/* X-axis labels (show every 5th day) */}
          {data.map((d, i) => {
            if (i % 5 === 0 || i === data.length - 1) {
              const x = margin.left + (i * chartWidth) / (data.length - 1);
              const y = margin.top + chartHeight + 20;
              return (
                <text
                  key={i}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  className="text-xs fill-gray-600"
                >
                  {d.day}
                </text>
              );
            }
            return null;
          })}
          
          {/* Gradient definition */}
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8"/>
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.1"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
      
      {/* Legend */}
      <div className="mt-4 flex items-center justify-center space-x-6 text-sm text-gray-600">
        <div className="flex items-center">
          <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
          <span>Token-uri utilizate</span>
        </div>
        <div className="flex items-center">
          <i className="fas fa-info-circle text-gray-400 mr-2"></i>
          <span>Ultimele 30 de zile</span>
        </div>
      </div>
    </div>
  );
};

export default SimpleLineChart;
