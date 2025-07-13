import React from 'react';

const AIUsageForecast = ({ data, title }) => {  // Calculează prognoza pe baza datelor de utilizare
  const calculateForecast = () => {
    if (!data || data.length === 0) {
      return {
        dailyAverage: 0,
        estimatedEndOfMonth: 0,
        estimatedCost: 0,
        daysInMonth: 30,
        daysElapsed: 0,
        daysRemaining: 0
      };
    }

    // Debug: afișează datele primite
    console.log('AIUsageForecast - Data received:', data);

    // Calculează câte zile au trecut în luna curentă
    const currentDate = new Date();
    const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();
    const daysElapsed = currentDate.getDate();
    const daysRemaining = daysInMonth - daysElapsed;

    // Calculează media zilnică de token-uri
    const totalTokens = data.reduce((sum, day) => sum + (day.totalTokens || 0), 0);
    console.log('Total tokens accumulated:', totalTokens);
    
    // Calculează media zilnică bazată pe zilele trecute din lună, nu pe zile cu utilizare
    const dailyAverage = daysElapsed > 0 ? totalTokens / daysElapsed : 0;
    console.log('Daily average calculated:', dailyAverage, 'based on', daysElapsed, 'days elapsed');

    // Estimează token-urile până la sfârșitul lunii
    // Formula corectă: Total estimat = token-uri acumulate până azi + (media zilnică × zile rămase)
    const estimatedRemainingTokens = dailyAverage * daysRemaining;
    const estimatedEndOfMonth = totalTokens + estimatedRemainingTokens;
    
    console.log('Forecast calculation:', {
      totalTokens,
      dailyAverage,
      daysElapsed,
      daysRemaining,
      estimatedRemainingTokens,
      estimatedEndOfMonth
    });    // Calculează costul estimat (prețurile GPT-4.1-nano)
    // Input: $0.10 per 1M tokens, Output: $0.40 per 1M tokens
    // Presupunem un ratio de 70% input, 30% output
    const inputTokens = estimatedEndOfMonth * 0.7;
    const outputTokens = estimatedEndOfMonth * 0.3;
    const inputCost = (inputTokens / 1000000) * 0.10;  // $0.10 per 1M tokens
    const outputCost = (outputTokens / 1000000) * 0.40;  // $0.40 per 1M tokens
    const estimatedCost = inputCost + outputCost;

    return {
      dailyAverage,
      estimatedEndOfMonth,
      estimatedCost,
      daysInMonth,
      daysElapsed,
      daysRemaining,
      totalTokensUsed: totalTokens,
      estimatedRemainingTokens
    };
  };

  const forecast = calculateForecast();

  const formatNumber = (number) => {
    return new Intl.NumberFormat('ro-RO').format(Math.round(number));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4
    }).format(amount);
  };

  const formatPercentage = (value) => {
    return `${Math.round(value)}%`;
  };

  // Calculează procentul de progres prin lună
  const monthProgress = (forecast.daysElapsed / forecast.daysInMonth) * 100;

  return (
    <div className="mt-8">
      <h4 className="text-lg font-semibold text-gray-900 mb-4">
        <i className="fas fa-chart-line mr-2 text-blue-500"></i>
        {title || 'Prognoză Utilizare Token-uri'}
      </h4>

      {/* Progress Bar - Progresul lunii */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">
            Progres prin lună
          </span>
          <span className="text-sm text-gray-500">
            Ziua {forecast.daysElapsed} din {forecast.daysInMonth}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${monthProgress}%` }}
          ></div>
        </div>
        <div className="text-xs text-gray-500 mt-1">
          {formatPercentage(monthProgress)} din lună completă
        </div>
      </div>

      {/* Statistici de prognoză */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-calculator text-blue-500 mr-2"></i>
            <div>
              <div className="text-sm font-medium text-blue-700">Media Zilnică</div>
              <div className="text-lg font-bold text-blue-900">
                {formatNumber(forecast.dailyAverage)}
              </div>
              <div className="text-xs text-blue-600">token-uri/zi</div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-clock text-green-500 mr-2"></i>
            <div>
              <div className="text-sm font-medium text-green-700">Zile Rămase</div>
              <div className="text-lg font-bold text-green-900">
                {forecast.daysRemaining}
              </div>
              <div className="text-xs text-green-600">până la sfârșitul lunii</div>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-trending-up text-purple-500 mr-2"></i>
            <div>
              <div className="text-sm font-medium text-purple-700">Prognoză Totală</div>
              <div className="text-lg font-bold text-purple-900">
                {formatNumber(forecast.estimatedEndOfMonth)}
              </div>
              <div className="text-xs text-purple-600">token-uri/lună</div>
            </div>
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-dollar-sign text-red-500 mr-2"></i>
            <div>
              <div className="text-sm font-medium text-red-700">Cost Estimat</div>
              <div className="text-lg font-bold text-red-900">
                {formatCurrency(forecast.estimatedCost)}
              </div>
              <div className="text-xs text-red-600">pentru luna curentă</div>
            </div>
          </div>
        </div>
      </div>

      {/* Detalii prognoză */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h5 className="font-medium text-gray-900 mb-3">
          <i className="fas fa-info-circle mr-2 text-gray-500"></i>
          Detalii Prognoză
        </h5>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="flex justify-between py-1">
              <span className="text-gray-600">Token-uri utilizate până acum:</span>
              <span className="font-medium text-gray-900">
                {formatNumber(forecast.totalTokensUsed)}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-gray-600">Token-uri estimate restante:</span>
              <span className="font-medium text-gray-900">
                {formatNumber(forecast.estimatedRemainingTokens)}
              </span>
            </div>
          </div>
          
          <div>            <div className="flex justify-between py-1">
              <span className="text-gray-600">Zile cu utilizare activă:</span>
              <span className="font-medium text-gray-900">
                {data.filter(day => (day.totalTokens || 0) > 0).length}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-gray-600">Bazat pe ratios:</span>
              <span className="font-medium text-gray-900">
                70% input, 30% output
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Avertizare */}
      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center text-yellow-700">
          <i className="fas fa-exclamation-triangle mr-2"></i>
          <span className="text-sm">
            Prognoza este calculată pe baza utilizării curente și poate varia în funcție de activitatea reală.
          </span>
        </div>
      </div>
    </div>
  );
};

export default AIUsageForecast;
