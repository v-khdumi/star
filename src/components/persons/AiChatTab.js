import React from 'react';

const AiChatTab = ({ 
  chatMessages, 
  chatInput, 
  setChatInput, 
  isChatLoading, 
  handleSendMessage, 
  handleClearChat, 
  handleChatKeyDown, 
  chatMessagesRef, 
  errors 
}) => {
  return (
    <div className="space-y-3 bg-gray-50 rounded-lg p-4">
      <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1 justify-between">
        {chatMessages.length > 0 && (
          <button
            type="button"
            onClick={handleClearChat}
            className="px-2 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600 flex items-center gap-1"
          >
            <i className="fas fa-trash text-xs"></i>
            Șterge conversația
          </button>
        )}
      </h3>
        <div className="bg-white rounded-lg border border-gray-200 flex flex-col" style={{height: '400px', minHeight: '300px'}}>
        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3" ref={chatMessagesRef}>
          {chatMessages.length === 0 ? (
            <div className="text-center py-8">
              <i className="fas fa-robot text-3xl text-gray-300 mb-3"></i>
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Întrebați-mă despre personalități din teatru și film!
              </h4>
              <p className="text-xs text-gray-500 mb-4">
                Puteți întreba despre:
              </p>              <div className="grid grid-cols-1 gap-2 max-w-sm mx-auto">
                <button
                  type="button"
                  onClick={() => setChatInput("Spune-mi despre cariera lui Amza Pellea")}
                  className="text-xs bg-blue-50 border border-blue-200 rounded-lg p-2 hover:bg-blue-100 text-blue-700 text-left"
                >
                  <i className="fas fa-user mr-1"></i>
                  "Spune-mi despre cariera lui Amza Pellea"
                </button>
                <button
                  type="button"
                  onClick={() => setChatInput("Care sunt premiile câștigate de Maia Morgenstern?")}
                  className="text-xs bg-green-50 border border-green-200 rounded-lg p-2 hover:bg-green-100 text-green-700 text-left"
                >
                  <i className="fas fa-award mr-1"></i>
                  "Care sunt premiile câștigate de Maia Morgenstern?"
                </button>
                <button
                  type="button"
                  onClick={() => setChatInput("În ce filme a jucat Marcel Iureș?")}
                  className="text-xs bg-purple-50 border border-purple-200 rounded-lg p-2 hover:bg-purple-100 text-purple-700 text-left"
                >
                  <i className="fas fa-film mr-1"></i>
                  "În ce filme a jucat Marcel Iureș?"
                </button>
              </div>
            </div>
          ) : (            chatMessages.map((message, index) => (
              <div key={index} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-lg p-3 ${
                  message.type === 'user' 
                    ? 'bg-blue-500 text-white' 
                    : message.is_error 
                      ? 'bg-red-50 border border-red-200 text-red-800'
                      : message.is_fallback 
                        ? 'bg-orange-50 border border-orange-200 text-orange-800'
                        : 'bg-gray-100 text-gray-800'
                }`}>
                  {message.type === 'assistant' && (
                    <div className={`flex items-center gap-2 mb-2 text-xs ${
                      message.is_error ? 'text-red-600' : message.is_fallback ? 'text-orange-600' : 'text-gray-600'
                    }`}>
                      <i className={`fas ${message.is_error ? 'fa-exclamation-triangle' : 'fa-robot'}`}></i>
                      <span>
                        {message.is_error ? 'Eroare AI' : 'Asistent AI'}
                        {message.model && !message.is_error && (
                          <span className="ml-1 opacity-75">({message.model})</span>
                        )}
                      </span>
                      {message.is_fallback && (
                        <span className="ml-1 text-xs bg-orange-100 px-1 rounded">fallback</span>
                      )}
                    </div>
                  )}
                  <div className="text-xs whitespace-pre-wrap">
                    {message.content}
                  </div>
                  <div className={`text-xs mt-1 opacity-70 flex items-center gap-2 ${
                    message.type === 'user' 
                      ? 'text-blue-100' 
                      : message.is_error 
                        ? 'text-red-500' 
                        : message.is_fallback 
                          ? 'text-orange-500'
                          : 'text-gray-500'
                  }`}>
                    <span>
                      {new Date(message.timestamp).toLocaleTimeString('ro-RO', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                    {message.tokens_used && (
                      <span className="text-xs opacity-50">
                        {message.tokens_used} tokens
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          
          {/* Loading indicator */}
          {isChatLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg p-3 max-w-[80%]">
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <i className="fas fa-robot"></i>
                  <span>Asistent AI</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                  <span className="text-xs text-gray-500 ml-2">Se gândește...</span>
                </div>
              </div>
            </div>
          )}
        </div>
          {/* Chat Input Area */}
        <div className="border-t border-gray-200 p-2 sm:p-3">
          <div className="flex gap-2">
            <div className="flex-1">
              <textarea
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleChatKeyDown}
                placeholder="Întrebați despre o personalitate din teatru sau film..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs resize-none"
                rows="2"
                disabled={isChatLoading}
              />
            </div>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={handleSendMessage}
                disabled={isChatLoading || !chatInput.trim()}
                className="px-2 sm:px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center gap-1"
              >
                {isChatLoading ? (
                  <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <i className="fas fa-paper-plane"></i>
                )}
                <span className="hidden sm:inline">{isChatLoading ? 'Se trimite...' : 'Trimite'}</span>
              </button>
            </div>
          </div>
          
          {/* Chat Instructions */}
          <div className="mt-2 text-xs text-gray-500 flex items-center gap-1">
            <i className="fas fa-info-circle"></i>
            <span className="hidden sm:inline">Apăsați Enter pentru a trimite, Shift+Enter pentru linie nouă</span>
            <span className="sm:hidden">Enter = trimite</span>
          </div>
        </div>
      </div>
      
      {/* Error display */}
      {errors.chat && (
        <div className="text-red-600 text-xs bg-red-50 p-2 rounded border border-red-200 flex items-center gap-2">
          <i className="fas fa-exclamation-triangle"></i>
          <span>{errors.chat}</span>
        </div>
      )}
    </div>
  );
};

export default AiChatTab;
