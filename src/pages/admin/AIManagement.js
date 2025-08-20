import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert } from '../../components/common';
import { 
  getAISettings, 
  updateAISettings, 
  getAITokenUsage, 
  getAICostEstimate
} from '../../services/adminApi';
import aiSettingsService from '../../services/aiSettingsService';

const AIManagement = () => {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
    const [aiSettings, setAiSettings] = useState({
    enabled: true,
    maxTokens: 1500,
    temperature: 0.7,
    chatEnabled: true,        // Chat AI din colțul paginii
    pageEnabled: true,        // Pagina AI
    searchEnabled: true       // Căutarea inteligentă din formulare
  });
  const [environmentModel, setEnvironmentModel] = useState('');
  const [tokenUsage, setTokenUsage] = useState({
    totalTokens: 0,
    promptTokens: 0,
    completionTokens: 0,
    requestCount: 0
  });
  
  const [costEstimate, setCostEstimate] = useState({
    totalCost: 0,
    promptCost: 0,
    completionCost: 0,
    currency: 'USD'
  });

  const loadAIData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [settingsResponse, usageResponse, costResponse] = await Promise.all([
        getAISettings(),
        getAITokenUsage(),
        getAICostEstimate()
      ]);
      
      if (settingsResponse.success) {
        const settings = settingsResponse.data.settings || {
          enabled: true,
          maxTokens: 1500,
          temperature: 0.7
        };
          // Ensure proper type conversion
        setAiSettings({
          enabled: Boolean(settings.enabled),
          maxTokens: parseInt(settings.maxTokens) || 1500,
          temperature: parseFloat(settings.temperature) || 0.7,
          chatEnabled: Boolean(settings.chatEnabled !== undefined ? settings.chatEnabled : true),
          pageEnabled: Boolean(settings.pageEnabled !== undefined ? settings.pageEnabled : true),
          searchEnabled: Boolean(settings.searchEnabled !== undefined ? settings.searchEnabled : true)
        });
        setEnvironmentModel(settingsResponse.data.environmentModel || '');
      }
      
      if (usageResponse.success) {
        setTokenUsage(usageResponse.data);
      }
      
      if (costResponse.success) {
        setCostEstimate(costResponse.data);
      }
    } catch (err) {
      console.error('Error loading AI data:', err);
      setError('Eroare la încărcarea datelor AI');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAIData();
  }, [loadAIData]);

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const handleUpdateSettings = async () => {    try {
      setLoading(true);
      
      // Ensure proper type conversion before sending to backend
      const settingsToUpdate = {
        enabled: Boolean(aiSettings.enabled),
        maxTokens: parseInt(aiSettings.maxTokens) || 1500,
        temperature: parseFloat(aiSettings.temperature) || 0.7,
        chatEnabled: Boolean(aiSettings.chatEnabled),
        pageEnabled: Boolean(aiSettings.pageEnabled),
        searchEnabled: Boolean(aiSettings.searchEnabled)
      };
      
      console.log('🔍 Updating settings with properly typed values:', settingsToUpdate);
      
      const response = await updateAISettings(settingsToUpdate);
        if (response.success) {
        setSuccess('Setări AI actualizate cu succes');
        
        // Clear cache and notify listeners for real-time updates
        aiSettingsService.clearCache();
        
        // Clear AI cache when settings change
        if (window.localStorage) {
          const keys = Object.keys(window.localStorage);
          keys.forEach(key => {
            if (key.startsWith('ai_cache_')) {
              window.localStorage.removeItem(key);
            }
          });
        }
        
        // Reload data
        await loadAIData();
      } else {
        setError('Eroare la actualizarea setărilor');
      }
    } catch (err) {
      console.error('Error updating settings:', err);
      setError('Eroare la actualizarea setărilor');
    } finally {
      setLoading(false);
    }
  };
  const handleToggleAI = async () => {
    try {
      setLoading(true);
        const newSettings = {
        ...aiSettings,
        enabled: !aiSettings.enabled,
        maxTokens: parseInt(aiSettings.maxTokens) || 1500,
        temperature: parseFloat(aiSettings.temperature) || 0.7,
        chatEnabled: Boolean(aiSettings.chatEnabled),
        pageEnabled: Boolean(aiSettings.pageEnabled),
        searchEnabled: Boolean(aiSettings.searchEnabled)
      };
      
      console.log('🔄 Toggling AI from', aiSettings.enabled, 'to', newSettings.enabled);
      console.log('🔍 Settings being sent:', newSettings);
      
      const response = await updateAISettings(newSettings);
        if (response.success) {
        // Only update state after successful server response
        setAiSettings(newSettings);
        setSuccess('Setări AI actualizate cu succes');
        
        // Clear cache and notify listeners for real-time updates
        aiSettingsService.clearCache();
        
        // Clear AI cache when settings change
        if (window.localStorage) {
          const keys = Object.keys(window.localStorage);
          keys.forEach(key => {
            if (key.startsWith('ai_cache_')) {
              window.localStorage.removeItem(key);
            }
          });
        }
        
        // Update AI settings service cache
        aiSettingsService.updateCache(newSettings.enabled);
        
        console.log('✅ AI toggle successful, new state:', newSettings.enabled);
      } else {
        setError('Eroare la actualizarea setărilor');
        console.error('❌ AI toggle failed:', response.error);
      }
    } catch (err) {
      console.error('❌ Error toggling AI:', err);
      setError('Eroare la modificarea stării AI');
    } finally {
      setLoading(false);
    }
  };

  // Funcție pentru dezactivare/activare Chat AI
  const handleToggleChatAI = async () => {
    try {
      setLoading(true);
        const newSettings = {
        ...aiSettings,
        chatEnabled: !aiSettings.chatEnabled,
        maxTokens: parseInt(aiSettings.maxTokens) || 1500,
        temperature: parseFloat(aiSettings.temperature) || 0.7,
        enabled: Boolean(aiSettings.enabled),
        pageEnabled: Boolean(aiSettings.pageEnabled),
        searchEnabled: Boolean(aiSettings.searchEnabled)
      };
      
      const response = await updateAISettings(newSettings);
        if (response.success) {
        setAiSettings(newSettings);
        setSuccess(`Chat AI ${newSettings.chatEnabled ? 'activat' : 'dezactivat'} cu succes`);
        
        // Clear cache and notify listeners for real-time updates
        aiSettingsService.clearCache();
        
        if (window.localStorage) {
          const keys = Object.keys(window.localStorage);
          keys.forEach(key => {
            if (key.startsWith('ai_cache_') || key.startsWith('chat_')) {
              window.localStorage.removeItem(key);
            }
          });
        }
      } else {
        setError('Eroare la actualizarea setărilor Chat AI');
      }
    } catch (err) {
      console.error('❌ Error toggling Chat AI:', err);
      setError('Eroare la modificarea stării Chat AI');
    } finally {
      setLoading(false);
    }
  };

  // Funcție pentru dezactivare/activare Pagina AI
  const handleTogglePageAI = async () => {
    try {
      setLoading(true);
        const newSettings = {
        ...aiSettings,
        pageEnabled: !aiSettings.pageEnabled,
        maxTokens: parseInt(aiSettings.maxTokens) || 1500,
        temperature: parseFloat(aiSettings.temperature) || 0.7,
        enabled: Boolean(aiSettings.enabled),
        chatEnabled: Boolean(aiSettings.chatEnabled),
        searchEnabled: Boolean(aiSettings.searchEnabled)
      };
      
      const response = await updateAISettings(newSettings);      if (response.success) {
        setAiSettings(newSettings);
        setSuccess(`Pagina AI ${newSettings.pageEnabled ? 'activată' : 'dezactivată'} cu succes`);
        
        // Clear cache and notify listeners for real-time updates
        aiSettingsService.clearCache();
        
        // Clear cache
        if (window.localStorage) {
          const keys = Object.keys(window.localStorage);
          keys.forEach(key => {
            if (key.startsWith('ai_cache_') || key.startsWith('page_')) {
              window.localStorage.removeItem(key);
            }
          });
        }
      } else {
        setError('Eroare la actualizarea setărilor Pagina AI');
      }
    } catch (err) {
      console.error('❌ Error toggling Page AI:', err);
      setError('Eroare la modificarea stării Pagina AI');
    } finally {
      setLoading(false);
    }
  };

  // Funcție pentru dezactivare/activare Căutarea Inteligentă
  const handleToggleSearchAI = async () => {
    try {
      setLoading(true);
        const newSettings = {
        ...aiSettings,
        searchEnabled: !aiSettings.searchEnabled,
        maxTokens: parseInt(aiSettings.maxTokens) || 1500,
        temperature: parseFloat(aiSettings.temperature) || 0.7,
        enabled: Boolean(aiSettings.enabled),
        chatEnabled: Boolean(aiSettings.chatEnabled),
        pageEnabled: Boolean(aiSettings.pageEnabled)
      };
      
      const response = await updateAISettings(newSettings);
        if (response.success) {
        setAiSettings(newSettings);
        setSuccess(`Căutarea Inteligentă ${newSettings.searchEnabled ? 'activată' : 'dezactivată'} cu succes`);
        
        // Clear cache and notify listeners for real-time updates
        aiSettingsService.clearCache();
        
        // Clear cache
        if (window.localStorage) {
          const keys = Object.keys(window.localStorage);
          keys.forEach(key => {
            if (key.startsWith('ai_cache_') || key.startsWith('search_')) {
              window.localStorage.removeItem(key);
            }
          });
        }
      } else {
        setError('Eroare la actualizarea setărilor Căutare Inteligentă');
      }
    } catch (err) {
      console.error('❌ Error toggling Search AI:', err);
      setError('Eroare la modificarea stării Căutare Inteligentă');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: costEstimate.currency
    }).format(amount);
  };

  const formatNumber = (number) => {
    return new Intl.NumberFormat('ro-RO').format(number);
  };

  return (
    <AdminLayout
      title="Management AI"
      subtitle="Configurare și monitorizare servicii AI"
    >
      <div className="space-y-6">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" onClose={() => setError(null)}>
            {error}
          </StandardAlert>
        )}
        
        {success && (
          <StandardAlert type="success" onClose={() => setSuccess('')}>
            {success}
          </StandardAlert>
        )}

        {/* AI Status Card */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
              <div className="mb-4 sm:mb-0">
                <h3 className="text-lg font-semibold text-gray-900">
                  <i className="fas fa-robot mr-2 text-blue-500"></i>
                  Status Azure OpenAI
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Controlează disponibilitatea funcționalităților AI în aplicație
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
                <span className={`px-3 py-1 rounded-full text-xs font-medium self-start sm:self-auto ${
                  aiSettings.enabled 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {aiSettings.enabled ? 'Activ' : 'Inactiv'}
                </span>
                <StandardButton
                  onClick={handleToggleAI}
                  disabled={loading}
                  variant={aiSettings.enabled ? 'danger' : 'primary'}
                  className="w-full sm:w-auto"
                >
                  {loading ? (
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                  ) : (
                    <i className={`fas ${aiSettings.enabled ? 'fa-pause' : 'fa-play'} mr-2`}></i>
                  )}
                  {aiSettings.enabled ? 'Dezactivează toate functionalitatile AI' : 'Activează AI'}
                </StandardButton>
              </div>
            </div>

            {aiSettings.enabled && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center text-blue-700">
                  <i className="fas fa-info-circle mr-2"></i>
                  <span className="text-sm">
                    Când AI este activ, utilizatorii pot accesa "Căutarea Inteligentă" în formulare și pagina AI Chat.
                  </span>
                </div>
              </div>
            )}            {!aiSettings.enabled && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-center text-orange-700">
                  <i className="fas fa-exclamation-triangle mr-2"></i>
                  <span className="text-sm">
                    Când AI este dezactivat, "Căutarea Inteligentă" și pagina AI Chat nu sunt disponibile pentru utilizatori.
                  </span>
                </div>
              </div>
            )}

            {/* Controale Granulare AI - în cadrul Status Azure OpenAI */}
            {aiSettings.enabled && (
              <div className="mt-6">
                <h4 className="text-md font-semibold text-gray-800 mb-4">
                  <i className="fas fa-toggle-on mr-2 text-blue-500"></i>
                  Controale Granulare
                </h4>
                <p className="text-sm text-gray-600 mb-4">
                  Controlează individual fiecare funcționalitate AI din aplicație.
                </p>
                
                <div className="space-y-4">
                  {/* Chat AI Control */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <i className="fas fa-comments mr-2 text-green-500"></i>
                        <span className="font-medium text-gray-900">Chat AI (Colțul Paginii)</span>
                        <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                          aiSettings.chatEnabled 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {aiSettings.chatEnabled ? 'Activ' : 'Dezactivat'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        Controlează chat-ul AI din colțul din dreapta jos al paginii. Utilizatorii pot pune întrebări și primi răspunsuri AI.
                      </p>
                    </div>
                    <StandardButton
                      onClick={handleToggleChatAI}
                      disabled={loading}
                      variant={aiSettings.chatEnabled ? "danger" : "success"}
                      size="sm"
                      className="ml-4"
                    >
                      {aiSettings.chatEnabled ? (
                        <>
                          <i className="fas fa-ban mr-1"></i>
                          Dezactivează
                        </>
                      ) : (
                        <>
                          <i className="fas fa-check mr-1"></i>
                          Activează
                        </>
                      )}
                    </StandardButton>
                  </div>

                  {/* Page AI Control */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <i className="fas fa-robot mr-2 text-blue-500"></i>
                        <span className="font-medium text-gray-900">Pagina AI</span>
                        <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                          aiSettings.pageEnabled 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {aiSettings.pageEnabled ? 'Activă' : 'Dezactivată'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        Controlează accesul la pagina dedicată AI din meniul principal. Utilizatorii pot avea conversații extinse cu AI-ul.
                      </p>
                    </div>
                    <StandardButton
                      onClick={handleTogglePageAI}
                      disabled={loading}
                      variant={aiSettings.pageEnabled ? "danger" : "success"}
                      size="sm"
                      className="ml-4"
                    >
                      {aiSettings.pageEnabled ? (
                        <>
                          <i className="fas fa-ban mr-1"></i>
                          Dezactivează
                        </>
                      ) : (
                        <>
                          <i className="fas fa-check mr-1"></i>
                          Activează
                        </>
                      )}
                    </StandardButton>
                  </div>

                  {/* Search AI Control */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <i className="fas fa-search mr-2 text-purple-500"></i>
                        <span className="font-medium text-gray-900">Căutare Inteligentă</span>
                        <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                          aiSettings.searchEnabled 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {aiSettings.searchEnabled ? 'Activă' : 'Dezactivată'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        Controlează butoanele de "Căutare AI" din toate formularele aplicației (persoane, instituții, producții, opere).
                      </p>
                    </div>
                    <StandardButton
                      onClick={handleToggleSearchAI}
                      disabled={loading}
                      variant={aiSettings.searchEnabled ? "danger" : "success"}
                      size="sm"
                      className="ml-4"
                    >
                      {aiSettings.searchEnabled ? (
                        <>
                          <i className="fas fa-ban mr-1"></i>
                          Dezactivează
                        </>
                      ) : (
                        <>
                          <i className="fas fa-check mr-1"></i>
                          Activează
                        </>
                      )}
                    </StandardButton>
                  </div>
                </div>
              </div>
            )}
          </div>
        </StandardCard>

        {/* Token Usage Statistics */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              <i className="fas fa-chart-line mr-2 text-green-500"></i>
              Utilizare Token-uri (Luna Curentă)
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-blue-600">
                  {formatNumber(tokenUsage.totalTokens)}
                </div>
                <div className="text-xs sm:text-sm text-gray-600">Total Token-uri</div>
              </div>
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-green-600">
                  {formatNumber(tokenUsage.promptTokens)}
                </div>
                <div className="text-xs sm:text-sm text-gray-600">Token-uri Prompt</div>
              </div>
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-purple-600">
                  {formatNumber(tokenUsage.completionTokens)}
                </div>
                <div className="text-xs sm:text-sm text-gray-600">Token-uri Răspuns</div>
              </div>              
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-orange-600">
                  {formatNumber(tokenUsage.requestCount)}
                </div>
                <div className="text-xs sm:text-sm text-gray-600">Cereri AI</div>
              </div>
            </div>
          </div>
        </StandardCard>

        {/* Cost Estimate */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              <i className="fas fa-dollar-sign mr-2 text-red-500"></i>
              Estimare Costuri (Luna Curentă)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              <div className="text-center">
                <div className="text-2xl sm:text-3xl font-bold text-red-600">
                  {formatCurrency(costEstimate.totalCost)}
                </div>
                <div className="text-xs sm:text-sm text-gray-600">Cost Total</div>
              </div>
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-blue-600">
                  {formatCurrency(costEstimate.promptCost)}
                </div>
                <div className="text-xs sm:text-sm text-gray-600">Cost Prompt-uri</div>
              </div>              
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-purple-600">
                  {formatCurrency(costEstimate.completionCost)}
                </div>
                <div className="text-xs sm:text-sm text-gray-600">Cost Răspunsuri</div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center text-yellow-700">
                <i className="fas fa-exclamation-circle mr-2"></i>
                <span className="text-sm">
                  Costurile sunt estimate pe baza prețurilor Azure OpenAI.
                </span>
              </div>
            </div>
          </div>
        </StandardCard>        {/* AI Settings */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              <i className="fas fa-cog mr-2 text-gray-500"></i>
              Configurări AI
            </h3>

            {/* Controale Granulare AI */}
            <div className="mb-8">
              <h4 className="text-md font-semibold text-gray-800 mb-4">
                <i className="fas fa-toggle-on mr-2 text-blue-500"></i>
                Controale Granulare
              </h4>
              <p className="text-sm text-gray-600 mb-4">
                Controlează individual fiecare funcționalitate AI din aplicație.
              </p>
              
              <div className="space-y-4">
                {/* Chat AI Control */}
                <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center mb-1">
                      <i className="fas fa-comments mr-2 text-green-500"></i>
                      <span className="font-medium text-gray-900">Chat AI (Colțul Paginii)</span>
                      <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                        aiSettings.chatEnabled 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {aiSettings.chatEnabled ? 'Activ' : 'Dezactivat'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Controlează chat-ul AI din colțul din dreapta jos al paginii. Utilizatorii pot pune întrebări și primi răspunsuri AI.
                    </p>
                  </div>
                  <StandardButton
                    onClick={handleToggleChatAI}
                    disabled={loading}
                    variant={aiSettings.chatEnabled ? "danger" : "success"}
                    size="sm"
                    className="ml-4"
                  >
                    {aiSettings.chatEnabled ? (
                      <>
                        <i className="fas fa-ban mr-1"></i>
                        Dezactivează
                      </>
                    ) : (
                      <>
                        <i className="fas fa-check mr-1"></i>
                        Activează
                      </>
                    )}
                  </StandardButton>
                </div>

                {/* Page AI Control */}
                <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center mb-1">
                      <i className="fas fa-robot mr-2 text-blue-500"></i>
                      <span className="font-medium text-gray-900">Pagina AI</span>
                      <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                        aiSettings.pageEnabled 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {aiSettings.pageEnabled ? 'Activă' : 'Dezactivată'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Controlează accesul la pagina dedicată AI din meniul principal. Utilizatorii pot avea conversații extinse cu AI-ul.
                    </p>
                  </div>
                  <StandardButton
                    onClick={handleTogglePageAI}
                    disabled={loading}
                    variant={aiSettings.pageEnabled ? "danger" : "success"}
                    size="sm"
                    className="ml-4"
                  >
                    {aiSettings.pageEnabled ? (
                      <>
                        <i className="fas fa-ban mr-1"></i>
                        Dezactivează
                      </>
                    ) : (
                      <>
                        <i className="fas fa-check mr-1"></i>
                        Activează
                      </>
                    )}
                  </StandardButton>
                </div>

                {/* Smart Search Control */}
                <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center mb-1">
                      <i className="fas fa-search mr-2 text-purple-500"></i>
                      <span className="font-medium text-gray-900">Căutarea Inteligentă</span>
                      <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                        aiSettings.searchEnabled 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {aiSettings.searchEnabled ? 'Activă' : 'Dezactivată'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Controlează butoanele de "Căutare AI" din toate formularele aplicației (persoane, instituții, producții, opere).
                    </p>
                  </div>
                  <StandardButton
                    onClick={handleToggleSearchAI}
                    disabled={loading}
                    variant={aiSettings.searchEnabled ? "danger" : "success"}
                    size="sm"
                    className="ml-4"
                  >
                    {aiSettings.searchEnabled ? (
                      <>
                        <i className="fas fa-ban mr-1"></i>
                        Dezactivează
                      </>
                    ) : (
                      <>
                        <i className="fas fa-check mr-1"></i>
                        Activează
                      </>
                    )}
                  </StandardButton>
                </div>
              </div>
            </div>
            
            <div className="space-y-6">
              {/* Current AI Model */}
              {environmentModel && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start sm:items-center text-green-700">
                    <i className="fas fa-robot mr-2 mt-0.5 sm:mt-0 flex-shrink-0"></i>
                    <div>
                      <div className="text-sm">
                        <strong>Model AI Activ:</strong> {environmentModel}
                      </div>
                      <div className="mt-2 text-xs text-green-600">
                        Acest model este configurat în environment și se folosește pentru toate cererile AI.
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Settings Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Token-uri Maximum per Cerere
                  </label>
                  <input
                    type="number"
                    value={aiSettings.maxTokens}
                    onChange={(e) => setAiSettings(prev => ({ ...prev, maxTokens: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                    min="100"
                    max="4000"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Restricționează lungimea răspunsurilor AI (100-4000 tokens)
                  </p>
                </div>
              
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Creativitate ({aiSettings.temperature})
                  </label>
                  <input
                    type="range"
                    value={aiSettings.temperature}
                    onChange={(e) => setAiSettings(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                    className="w-full"
                    disabled={loading}
                    min="0"
                    max="2"
                    step="0.1"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Conservator (0)</span>
                    <span>Echilibrat (1)</span>
                    <span>Creativ (2)</span>
                  </div>
                </div>
              </div>
              
              {/* Action Button */}
              <div className="pt-4">
                <StandardButton
                  onClick={handleUpdateSettings}
                  disabled={loading}
                  variant="primary"
                  className="w-full sm:w-auto"
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Salvează...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-save mr-2"></i>
                      Salvează Setările
                    </>
                  )}
                </StandardButton>
              </div>
            </div>
          </div>
        </StandardCard>
      </div>
    </AdminLayout>
  );
};

export default AIManagement;
