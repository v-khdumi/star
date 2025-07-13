import React, { useState, useRef, useEffect } from 'react';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';
import { useAIEnabled } from '../hooks/useAIEnabled';

const AiChatPage = () => {
  // AI availability state
  const { aiEnabled, checkingAI } = useAIEnabled();
  
  // Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [selectedContext, setSelectedContext] = useState('general');
  const [errors, setErrors] = useState({});
  const chatMessagesRef = useRef(null);

  // Context options for specialized AI conversations
  const contextOptions = [
    { value: 'general', label: 'Conversație generală', icon: 'fas fa-comments', description: 'Discuții generale despre cultura română' },
    { value: 'person', label: 'Personalități', icon: 'fas fa-user', description: 'Întrebări despre actori, regizori și alte personalități' },
    { value: 'work', label: 'Lucrări', icon: 'fas fa-book', description: 'Informații despre cărți, piese de teatru și opere literare' },
    { value: 'production', label: 'Spectacole', icon: 'fas fa-theater-masks', description: 'Detalii despre spectacole și producții teatrale' },
    { value: 'institution', label: 'Instituții', icon: 'fas fa-building', description: 'Informații despre teatre, opere și alte instituții culturale' }
  ];

  // Example questions for each context
  const exampleQuestions = {
    general: [
      "Care sunt cele mai importante teatre din România?",
      "Povestește-mi despre istoria teatrului românesc",
      "Ce caracteristici are literatura română modernă?"
    ],
    person: [
      "Spune-mi despre cariera lui Amza Pellea",
      "Care sunt premiile câștigate de Maia Morgenstern?",
      "În ce filme a jucat Marcel Iureș?"
    ],
    work: [
      "Analizează piesa 'O scrisoare pierdută' de Caragiale",
      "Care este tema principală în 'Moara cu noroc'?",
      "Compară operele lui Eminescu cu cele ale lui Arghezi"
    ],
    production: [
      "Care sunt cele mai apreciate spectacole din ultima perioadă?",
      "Cum se organizează o producție teatrală?",
      "Ce face un spectacol să fie memorabil?"
    ],
    institution: [
      "Care este istoria Teatrului Național București?",
      "Ce facilități oferă Opera Națională?",
      "Cum funcționează sistemul teatral românesc?"
    ]
  };

  // Handle sending messages
  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;

    const userMessage = chatInput.trim();
    const newMessage = {
      id: Date.now(),
      content: userMessage,
      type: 'user',
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, newMessage]);
    setChatInput('');
    setIsChatLoading(true);
    setErrors(prev => ({ ...prev, chat: '' }));    try {
      const response = await apiClient.post('/ai/chat', {
        message: userMessage,
        context: {
          entityType: selectedContext,
          sessionId: `chat_${Date.now()}`
        }
      });

      if (response.data.success) {
        const botMessage = {
          id: Date.now() + 1,
          content: response.data.response || response.data.message,
          type: 'assistant',
          timestamp: new Date(),
          model: response.data.model || 'Azure OpenAI',
          tokens_used: response.data.tokens_used,
          is_fallback: response.data.fallback || false
        };

        setChatMessages(prev => [...prev, botMessage]);

        if (response.data.fallback) {
          console.log('⚠️ Fallback response received from AI chat');
        }
      } else {
        throw new Error(response.data.error || 'Eroare în răspunsul AI');
      }
    } catch (error) {
      console.error('❌ AI Chat error:', error);
      console.error('Error response:', error.response);

      let errorMessage = 'A apărut o eroare în comunicarea cu AI';
      
      if (error.response?.status === 500) {
        // Log the full error details for debugging
        console.error('500 Error details:', {
          data: error.response.data,
          message: error.response.data?.message,
          error: error.response.data?.error,
          stack: error.response.data?.stack
        });
        
        // Check for specific configuration errors
        if (error.response.data?.message?.includes('endpoint') || 
            error.response.data?.error?.includes('endpoint')) {
          errorMessage = 'Configurație AI incompletă: Endpoint-ul AI nu este configurat corect în backend. Contactați administratorul.';
        } else if (error.response.data?.message?.includes('API key') || 
                   error.response.data?.error?.includes('API key')) {
          errorMessage = 'Configurație AI incompletă: Cheia API pentru serviciul AI lipsește. Contactați administratorul.';
        } else if (error.response.data?.message) {
          errorMessage = `Eroare server: ${error.response.data.message}`;
        } else if (error.response.data?.error) {
          errorMessage = `Eroare server: ${error.response.data.error}`;
        } else {
          errorMessage = 'Serviciul AI întâmpină probleme tehnice. Verificați configurația API sau contactați administratorul.';
        }
      } else if (error.response?.status === 429) {
        errorMessage = 'Prea multe cereri. Vă rog să așteptați un moment.';
      } else if (error.response?.status === 400) {
        errorMessage = 'Mesajul este prea lung sau conține caractere nevalide.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Endpoint-ul AI nu a fost găsit. Verificați configurația backend-ului.';
      } else if (error.response?.status === 401 || error.response?.status === 403) {
        errorMessage = 'Nu aveți permisiunea de a utiliza serviciul AI.';
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Cererea a expirat. Încercați din nou.';
      } else if (error.code === 'ERR_NETWORK') {
        errorMessage = 'Eroare de rețea. Verificați conexiunea la internet.';
      }

      setErrors(prev => ({ ...prev, chat: errorMessage }));

      const errorBotMessage = {
        id: Date.now() + 1,
        content: errorMessage,
        type: 'assistant',
        timestamp: new Date(),
        is_error: true
      };

      setChatMessages(prev => [...prev, errorBotMessage]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Handle clearing chat
  const handleClearChat = () => {
    setChatMessages([]);
    setErrors({});
  };

  // Handle keyboard shortcuts
  const handleChatKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handle example question click
  const handleExampleClick = (question) => {
    setChatInput(question);
  };  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [chatMessages, isChatLoading]);
  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Conversație AI' },
  ];

  // Show loading spinner while checking AI availability
  if (checkingAI) {
    return (
      <StandardPageLayout
        title="Conversație AI"
        subtitle="Verificare disponibilitate AI..."
        icon="fas fa-robot"
        breadcrumbs={breadcrumbs}
        className="bg-gradient-to-b from-blue-50 via-indigo-50 to-white"
      >
        <div className="max-w-4xl mx-auto">
          <StandardCard className="p-8">
            <div className="text-center">
              <i className="fas fa-spinner fa-spin text-4xl text-blue-500 mb-4"></i>
              <p className="text-gray-600">Verificare disponibilitate AI...</p>
            </div>
          </StandardCard>
        </div>
      </StandardPageLayout>
    );
  }

  // Show AI disabled message if AI is not available
  if (!aiEnabled) {
    return (
      <StandardPageLayout
        title="Conversație AI"
        subtitle="Funcționalitatea AI nu este disponibilă"
        icon="fas fa-robot"
        breadcrumbs={breadcrumbs}
        className="bg-gradient-to-b from-blue-50 via-indigo-50 to-white"
      >
        <div className="max-w-4xl mx-auto">
          <StandardCard className="p-8">
            <div className="text-center">
              <i className="fas fa-robot text-6xl text-gray-400 mb-4"></i>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                AI temporar indisponibil
              </h3>
              <p className="text-gray-600 mb-6">
                Funcționalitatea de conversație AI nu este disponibilă în acest moment. 
                Vă rugăm să încercați din nou mai târziu.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center text-blue-700">
                  <i className="fas fa-info-circle mr-2"></i>
                  <span className="text-sm">
                    Puteți în continuare să navigați prin conținutul platformei folosind meniul principal.
                  </span>
                </div>
              </div>
            </div>
          </StandardCard>
        </div>
      </StandardPageLayout>
    );
  }
  return (
    <StandardPageLayout
      title="AI Chat"
      subtitle="Asistent AI pentru cultură și artă"
      icon="fas fa-robot"
      breadcrumbs={breadcrumbs}
      className="bg-gradient-to-b from-blue-50 via-indigo-50 to-white"
    >
      <div className="max-w-6xl mx-auto space-y-2 sm:space-y-4">        {/* Context Selection - Ultra compact for mobile */}
        <StandardCard className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="text-xs sm:text-sm font-medium text-gray-700 flex items-center gap-1">
              <i className="fas fa-cog text-blue-500 text-xs"></i>
              <span className="hidden sm:inline">Tip conversație</span>
              <span className="sm:hidden">Tip</span>
            </h3>
            <span className="text-xs text-gray-500 truncate max-w-20 sm:max-w-none">
              {contextOptions.find(opt => opt.value === selectedContext)?.label}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 sm:gap-2">
            {contextOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setSelectedContext(option.value)}
                className={`p-1 sm:p-2 text-center rounded border transition-all duration-200 ${
                  selectedContext === option.value
                    ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:bg-gray-50'
                }`}
                title={option.label}
              >
                <i className={`${option.icon} text-xs sm:text-base block ${
                  selectedContext === option.value ? 'text-blue-600' : 'text-gray-400'
                }`}></i>
                <span className="font-medium text-xs block truncate mt-0.5 hidden sm:block">{option.label}</span>
              </button>
            ))}
          </div>
        </StandardCard>        {/* Combined Chat and Examples - Ultra compact for mobile */}
        <StandardCard className="p-0 overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:h-[600px]">
            {/* Left side - Example Questions (Mobile: Top, Desktop: Left) */}
            <div className="lg:w-64 bg-gray-50 border-b lg:border-b-0 lg:border-r border-gray-200 p-2 sm:p-3 max-h-24 sm:max-h-32 lg:max-h-none overflow-y-auto">
              <h4 className="text-xs font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <i className="fas fa-lightbulb text-yellow-500 text-xs"></i>
                <span className="hidden sm:inline">Întrebări sugerate</span>
                <span className="sm:hidden">Idei</span>
              </h4>
              <div className="space-y-1">
                {exampleQuestions[selectedContext].slice(0, 2).map((question, index) => (
                  <button
                    key={index}
                    onClick={() => handleExampleClick(question)}
                    className="w-full text-left p-1.5 sm:p-2 bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-300 rounded transition-all duration-200 text-xs leading-snug group"
                  >
                    <i className="fas fa-chevron-right text-gray-400 group-hover:text-blue-500 mr-1 text-xs"></i>
                    <span className="line-clamp-2">{question}</span>
                  </button>
                ))}
                {/* Show more questions on larger screens */}
                <div className="hidden sm:block space-y-1">
                  {exampleQuestions[selectedContext].slice(2, 3).map((question, index) => (
                    <button
                      key={index + 2}
                      onClick={() => handleExampleClick(question)}
                      className="w-full text-left p-1.5 sm:p-2 bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-300 rounded transition-all duration-200 text-xs leading-snug group"
                    >
                      <i className="fas fa-chevron-right text-gray-400 group-hover:text-blue-500 mr-1 text-xs"></i>
                      <span className="line-clamp-2">{question}</span>
                    </button>
                  ))}
                </div>
                {/* Show all questions on desktop */}
                <div className="hidden lg:block space-y-1">
                  {exampleQuestions[selectedContext].slice(3).map((question, index) => (
                    <button
                      key={index + 3}
                      onClick={() => handleExampleClick(question)}
                      className="w-full text-left p-1.5 sm:p-2 bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-300 rounded transition-all duration-200 text-xs leading-snug group"
                    >
                      <i className="fas fa-chevron-right text-gray-400 group-hover:text-blue-500 mr-1 text-xs"></i>
                      <span className="line-clamp-2">{question}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right side - Chat Interface */}
            <div className="flex-1 flex flex-col min-h-[350px] sm:min-h-[400px] lg:min-h-0">
              {/* Chat Header - Ultra compact */}
              <div className="px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-medium flex items-center gap-1.5">
                  <i className="fas fa-comments text-xs"></i>
                  <span className="hidden sm:inline">Asistent AI</span>
                  <span className="sm:hidden">AI</span>
                </h3>
                {chatMessages.length > 0 && (
                  <button
                    onClick={handleClearChat}
                    className="px-2 py-1 bg-white/20 hover:bg-white/30 rounded text-xs transition-colors flex items-center gap-1"
                  >
                    <i className="fas fa-trash text-xs"></i>
                    <span className="hidden sm:inline">Șterge</span>
                  </button>
                )}
              </div>

              {/* Chat Messages */}
              <div 
                ref={chatMessagesRef}
                className="flex-1 overflow-y-auto p-2 sm:p-4 bg-white"
              >
                {chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="bg-blue-50 rounded-full w-12 sm:w-16 h-12 sm:h-16 flex items-center justify-center mb-2 sm:mb-3">
                      <i className="fas fa-robot text-lg sm:text-2xl text-blue-500"></i>
                    </div>
                    <h4 className="text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Bună! Sunt asistentul AI
                    </h4>
                    <p className="text-xs text-gray-500 max-w-xs">
                      Întreabă-mă despre {contextOptions.find(opt => opt.value === selectedContext)?.label.toLowerCase()}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 sm:space-y-3">
                    {chatMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className="flex gap-1.5 sm:gap-2 max-w-[85%] sm:max-w-[75%]">
                          {message.type === 'assistant' && (
                            <div className="flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-blue-100 flex items-center justify-center">
                              <i className="fas fa-robot text-xs text-blue-600"></i>
                            </div>
                          )}
                          <div
                            className={`rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 ${
                              message.type === 'user'
                                ? 'bg-blue-600 text-white'
                                : message.is_error
                                ? 'bg-red-50 border border-red-200 text-red-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            <div className="text-xs leading-relaxed whitespace-pre-wrap">
                              {message.content}
                            </div>
                            <div className={`text-xs mt-0.5 opacity-60 ${
                              message.type === 'user' ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              {new Date(message.timestamp).toLocaleTimeString('ro-RO', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </div>
                          </div>
                          {message.type === 'user' && (
                            <div className="flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gray-300 flex items-center justify-center">
                              <i className="fas fa-user text-xs text-gray-600"></i>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Loading indicator */}
                    {isChatLoading && (
                      <div className="flex justify-start">
                        <div className="flex gap-1.5 sm:gap-2">
                          <div className="flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-blue-100 flex items-center justify-center">
                            <i className="fas fa-robot text-xs text-blue-600"></i>
                          </div>
                          <div className="bg-gray-100 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2">
                            <div className="flex items-center gap-1">
                              <div className="flex space-x-1">
                                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Chat Input - Ultra compact */}
              <div className="border-t border-gray-200 p-2 sm:p-3 bg-gray-50">
                <div className="flex gap-1.5 sm:gap-2">
                  <textarea
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleChatKeyDown}
                    placeholder={`Întreabă despre ${contextOptions.find(opt => opt.value === selectedContext)?.label.toLowerCase()}...`}
                    className="flex-1 px-2.5 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent resize-none text-xs sm:text-sm"
                    rows="1"
                    disabled={isChatLoading}
                  />
                  <button
                    type="button"
                    onClick={handleSendMessage}
                    disabled={isChatLoading || !chatInput.trim()}
                    className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1 text-xs sm:text-sm"
                  >
                    {isChatLoading ? (
                      <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <i className="fas fa-paper-plane text-xs"></i>
                    )}
                    <span className="hidden sm:inline">{isChatLoading ? 'Se trimite...' : 'Trimite'}</span>
                  </button>
                </div>

                {/* Compact helper text */}
                <div className="mt-1 text-xs text-gray-500 flex items-center gap-1">
                  <i className="fas fa-keyboard text-xs"></i>
                  <span className="hidden sm:inline">Enter = trimite • Shift+Enter = linie nouă</span>
                  <span className="sm:hidden">Enter = trimite</span>
                </div>

                {/* Error display */}
                {errors.chat && (
                  <div className="mt-2 text-red-600 text-xs bg-red-50 p-2 rounded border border-red-200 flex items-center gap-1.5">
                    <i className="fas fa-exclamation-triangle text-xs"></i>
                    <span>{errors.chat}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default AiChatPage;
