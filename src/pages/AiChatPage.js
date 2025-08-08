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
  };  // Format message content to remove markdown formatting
  const formatMessageContent = (content) => {
    if (typeof content !== 'string') return content;
    
    // Split content into lines for processing
    const lines = content.split('\n');
    const formattedLines = [];
    
    lines.forEach((line, index) => {
      // Handle numbered lists
      if (/^\d+\.\s/.test(line)) {
        const cleanLine = line.replace(/^\d+\.\s/, '').replace(/\*\*(.*?)\*\*/g, '$1');
        formattedLines.push(
          <div key={index} className="flex items-start gap-2 mb-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full text-xs flex items-center justify-center font-medium mt-0.5 text-white"
                  style={{ backgroundColor: 'rgb(44, 82, 130)' }}>
              {line.match(/^(\d+)\./)[1]}
            </span>
            <span className="text-gray-700 leading-relaxed">{cleanLine}</span>
          </div>
        );
      }
      // Handle bullet points
      else if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
        const cleanLine = line.replace(/^[•-]\s*/, '').replace(/\*\*(.*?)\*\*/g, '$1');
        formattedLines.push(
          <div key={index} className="flex items-start gap-2 mb-1">
            <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full mt-2"
                  style={{ backgroundColor: 'rgb(44, 82, 130)' }}></span>
            <span className="text-gray-700 leading-relaxed">{cleanLine}</span>
          </div>
        );
      }
      // Handle bold text in paragraphs
      else if (line.includes('**')) {
        const parts = line.split(/(\*\*.*?\*\*)/g);
        const formattedParts = parts.map((part, partIndex) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <span key={partIndex} className="font-semibold text-gray-900">
                {part.slice(2, -2)}
              </span>
            );
          }
          return part;
        });
        formattedLines.push(
          <div key={index} className="mb-2 text-gray-700 leading-relaxed">
            {formattedParts}
          </div>
        );
      }
      // Handle regular paragraphs
      else if (line.trim()) {
        formattedLines.push(
          <div key={index} className="mb-2 text-gray-700 leading-relaxed">
            {line}
          </div>
        );
      }
      // Handle empty lines (spacing)
      else {
        formattedLines.push(<div key={index} className="mb-1"></div>);
      }
    });
    
    return <div>{formattedLines}</div>;
  };// Auto-scroll to bottom when new messages are added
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
      <StandardPageLayout        title="Conversație AI"        subtitle="Verificare disponibilitate AI..."
        icon="fas fa-robot"
        breadcrumbs={breadcrumbs}
        className="bg-gradient-to-b from-sky-50 via-indigo-50 to-white"
      >
        <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16">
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
      <StandardPageLayout        title="Conversație AI"        subtitle="Funcționalitatea AI nu este disponibilă"
        icon="fas fa-robot"
        breadcrumbs={breadcrumbs}
        className="bg-gradient-to-b from-sky-50 via-indigo-50 to-white"
      >
        <div className="max-w-none mx-auto px-4 xl:px-12 2xl:px-16">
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
      subtitle="Asistent AI pentru cultură și artă"      icon="fas fa-robot"
      breadcrumbs={breadcrumbs}
      className="bg-gradient-to-b from-sky-50 via-indigo-50 to-white"
    >
      <div className="max-w-none mx-auto space-y-2 sm:space-y-4 px-4 xl:px-12 2xl:px-16">        {/* Context Selection - Ultra compact for mobile */}        <StandardCard className="p-1.5 sm:p-3">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="text-xs sm:text-sm font-medium text-gray-700 flex items-center gap-1">
              <i className="fas fa-cog text-xs" style={{ color: 'rgb(44, 82, 130)' }}></i>
              <span className="hidden sm:inline">Tip conversație</span>
              <span className="sm:hidden">Tip</span>
            </h3>
            <span className="text-xs text-gray-500 truncate max-w-20 sm:max-w-none">
              {contextOptions.find(opt => opt.value === selectedContext)?.label}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 sm:gap-2">            {contextOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setSelectedContext(option.value)}
                className={`p-1 sm:p-2 text-center rounded border transition-all duration-200 ${
                  selectedContext === option.value
                    ? 'border-[rgb(44,82,130)] bg-blue-50 shadow-sm'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-[rgb(44,82,130)] hover:bg-gray-50'
                }`}
                style={selectedContext === option.value ? { color: 'rgb(44, 82, 130)' } : {}}
                title={option.label}
              >
                <i className={`${option.icon} text-xs sm:text-base block ${
                  selectedContext === option.value ? '' : 'text-gray-400'
                }`} 
                   style={selectedContext === option.value ? { color: 'rgb(44, 82, 130)' } : {}}></i>
                <span className="font-medium text-xs block truncate mt-0.5 hidden sm:block">{option.label}</span>
              </button>
            ))}
          </div>
        </StandardCard>        {/* Modern Chat Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Suggestion Cards - Modern design */}
          <div className="lg:col-span-1 space-y-3">            <div className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
              <i className="fas fa-magic text-purple-500"></i>
              <span>Întrebări inspiraționale</span>
            </div>
            <div className="space-y-2">
              {exampleQuestions[selectedContext].slice(0, 3).map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleExampleClick(question)}
                  className="w-full text-left p-3 bg-gradient-to-r from-white to-sky-50 hover:from-sky-50 hover:to-sky-100 border border-gray-200 rounded-xl transition-all duration-300 group shadow-sm hover:shadow-md"
                  style={{
                    '--tw-gradient-to': 'rgb(44, 82, 130, 0.1)',
                    '--hover-to': 'rgb(44, 82, 130, 0.2)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.borderColor = 'rgb(44, 82, 130, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.borderColor = '';
                  }}
                >
                  <div className="flex items-start gap-2">
                    <i className="fas fa-quote-left text-xs mt-1 group-hover:text-gray-900" 
                       style={{ color: 'rgb(44, 82, 130, 0.6)' }}></i>
                    <span className="text-sm text-gray-700 group-hover:text-gray-900 leading-relaxed">{question}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Chat Interface - Main area */}
          <div className="lg:col-span-3">
            <StandardCard className="p-0 overflow-hidden shadow-lg border-0 rounded-2xl">
              <div className="flex flex-col h-[600px] bg-gradient-to-br from-white via-slate-50/50 to-sky-50/50">                {/* Modern Chat Header */}
                <div className="px-6 py-4 text-white rounded-t-2xl" 
                     style={{ background: `linear-gradient(135deg, rgb(44, 82, 130) 0%, rgb(55, 95, 145) 50%, rgb(44, 82, 130) 100%)` }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm ring-2 ring-white/30">
                        <i className="fas fa-robot text-lg"></i>
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">Asistent AI Cultural</h3>
                        <p className="text-white/80 text-sm opacity-90">
                          {contextOptions.find(opt => opt.value === selectedContext)?.description}
                        </p>
                      </div>
                    </div>
                    {chatMessages.length > 0 && (
                      <button
                        onClick={handleClearChat}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm transition-all duration-200 flex items-center gap-2 backdrop-blur-sm border border-white/20 hover:border-white/30"
                      >
                        <i className="fas fa-refresh"></i>
                        <span>Conversație nouă</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Chat Messages Area */}
                <div 
                  ref={chatMessagesRef}
                  className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-white to-slate-50/30"
                >
                  {chatMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">                      <div className="bg-gradient-to-br from-sky-100 to-indigo-100 rounded-2xl w-20 h-20 flex items-center justify-center mb-4 shadow-lg"
                           style={{ background: `linear-gradient(135deg, rgb(44, 82, 130, 0.1) 0%, rgb(44, 82, 130, 0.2) 100%)` }}>
                        <i className="fas fa-robot text-3xl" style={{ color: 'rgb(44, 82, 130)' }}></i>
                      </div>
                      <h4 className="text-lg font-semibold text-gray-800 mb-2">
                        Bună! Sunt asistentul AI Cultural
                      </h4>
                      <p className="text-gray-600 max-w-md leading-relaxed">
                        Sunt aici să te ajut cu întrebări despre {contextOptions.find(opt => opt.value === selectedContext)?.label.toLowerCase()}. 
                        Poți începe o conversație sau alege una din sugestiile din stânga.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {chatMessages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className="flex gap-3 max-w-[80%]">                            {message.type === 'assistant' && (
                              <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm"
                                   style={{ background: `linear-gradient(135deg, rgb(44, 82, 130, 0.1) 0%, rgb(44, 82, 130, 0.2) 100%)` }}>
                                <i className="fas fa-robot text-sm" style={{ color: 'rgb(44, 82, 130)' }}></i>
                              </div>
                            )}                            <div
                              className={`rounded-2xl px-4 py-3 shadow-sm ${
                                message.type === 'user'
                                  ? 'text-white'
                                  : message.is_error
                                  ? 'bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-800'
                                  : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-800 border border-gray-200'
                              }`}
                              style={message.type === 'user' ? { 
                                background: `linear-gradient(135deg, rgb(44, 82, 130) 0%, rgb(55, 95, 145) 100%)`,
                                color: 'white'
                              } : {}}
                            >
                              <div className={`text-sm leading-relaxed whitespace-pre-wrap ${
                                message.type === 'user' ? 'text-white' : ''
                              }`}>
                                {message.type === 'user' ? message.content : formatMessageContent(message.content)}
                              </div><div className={`text-xs mt-2 opacity-60 ${
                                message.type === 'user' ? 'text-white' : 'text-gray-500'
                              }`}>
                                {new Date(message.timestamp).toLocaleTimeString('ro-RO', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </div>
                            </div>
                            {message.type === 'user' && (
                              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center shadow-sm">
                                <i className="fas fa-user text-sm text-gray-600"></i>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}

                      {/* Modern Loading indicator */}
                      {isChatLoading && (                        <div className="flex justify-start">
                          <div className="flex gap-3">
                            <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm"
                                 style={{ background: `linear-gradient(135deg, rgb(44, 82, 130, 0.1) 0%, rgb(44, 82, 130, 0.2) 100%)` }}>
                              <i className="fas fa-robot text-sm" style={{ color: 'rgb(44, 82, 130)' }}></i>
                            </div>
                            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl px-4 py-3 border border-gray-200">
                              <div className="flex items-center gap-2">
                                <div className="flex space-x-1">
                                  <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'rgb(44, 82, 130, 0.7)' }}></div>
                                  <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'rgb(44, 82, 130, 0.7)', animationDelay: '0.1s' }}></div>
                                  <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'rgb(44, 82, 130, 0.7)', animationDelay: '0.2s' }}></div>
                                </div>
                                <span className="text-sm text-gray-600">Scriu răspunsul...</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Modern Chat Input */}
                <div className="border-t border-gray-200 p-4 bg-white rounded-b-2xl">
                  <div className="flex gap-3 items-end">
                    <div className="flex-1">                      <textarea
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={handleChatKeyDown}
                        placeholder={`Întreabă despre ${contextOptions.find(opt => opt.value === selectedContext)?.label.toLowerCase()}...`}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl resize-none text-sm bg-gray-50 transition-colors focus:outline-none focus:bg-white"
                        style={{
                          '--tw-ring-color': 'rgb(44, 82, 130)',
                          '--tw-border-opacity': '1'
                        }}
                        onFocus={(e) => {
                          e.target.style.borderColor = 'rgb(44, 82, 130)';
                          e.target.style.boxShadow = '0 0 0 2px rgb(44, 82, 130, 0.2)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '';
                          e.target.style.boxShadow = '';
                        }}
                        rows="1"
                        disabled={isChatLoading}
                      />
                    </div>                    <button
                      type="button"
                      onClick={handleSendMessage}
                      disabled={isChatLoading || !chatInput.trim()}
                      className="px-4 py-3 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 text-sm font-medium shadow-md hover:shadow-lg"
                      style={{
                        background: `linear-gradient(135deg, rgb(44, 82, 130) 0%, rgb(55, 95, 145) 100%)`,
                        '--hover-shadow': '0 10px 25px rgb(44, 82, 130, 0.3)'
                      }}
                      onMouseEnter={(e) => {
                        if (!e.target.disabled) {
                          e.target.style.transform = 'translateY(-1px)';
                          e.target.style.boxShadow = '0 10px 25px rgb(44, 82, 130, 0.3)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = '';
                        e.target.style.boxShadow = '';
                      }}
                    >
                      {isChatLoading ? (
                        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <i className="fas fa-paper-plane"></i>
                      )}
                      <span>{isChatLoading ? 'Se trimite...' : 'Trimite'}</span>
                    </button>
                  </div>

                  {/* Helper text and Error display */}
                  <div className="mt-2 flex items-center justify-between">
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      <i className="fas fa-keyboard text-xs"></i>
                      <span>Enter = trimite • Shift+Enter = linie nouă</span>
                    </div>
                  </div>

                  {errors.chat && (
                    <div className="mt-3 text-red-600 text-sm bg-red-50 p-3 rounded-xl border border-red-200 flex items-center gap-2">
                      <i className="fas fa-exclamation-triangle"></i>
                      <span>{errors.chat}</span>
                    </div>
                  )}
                </div>
              </div>
            </StandardCard>
          </div>
        </div>
      </div>
    </StandardPageLayout>
  );
};

export default AiChatPage;
