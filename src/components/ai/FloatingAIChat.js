import React, { useState, useRef, useEffect } from 'react';
import aiSettingsService from '../../services/aiSettingsService';
import aiService from '../../services/aiService';

/**
 * Floating AI Chat Button with Popup
 * Appears in bottom-right corner on all pages when chat AI is enabled
 */
const FloatingAIChat = () => {  const [chatEnabled, setChatEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Check chat AI availability on component mount and when settings change
  useEffect(() => {
    const checkChatEnabled = async () => {
      try {
        setLoading(true);
        const enabled = await aiSettingsService.isChatEnabled();
        setChatEnabled(enabled);
        console.log('🤖 Chat AI status checked:', enabled);
      } catch (error) {
        console.error('❌ Error checking Chat AI status:', error);
        setChatEnabled(false);
      } finally {
        setLoading(false);
      }
    };

    checkChatEnabled();

    // Listen for AI settings changes
    const handleChatSettingsChange = () => {
      checkChatEnabled();
    };

    aiSettingsService.addListener(handleChatSettingsChange);

    return () => {
      aiSettingsService.removeListener(handleChatSettingsChange);
    };
  }, []);

  // Auto-scroll to bottom when new messages are added
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  }, [isOpen]);

  // Initialize with welcome message when first opened
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: 1,
          type: 'ai',
          content: 'Salut! Sunt asistentul tău AI pentru Repertoriul Digital. Te pot ajuta cu informații despre spectacole, persoane, instituții sau orice întrebări legate de artele spectacolului. Cu ce te pot ajuta?',
          timestamp: new Date()
        }
      ]);
    }
  }, [isOpen, messages.length]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isSending) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');
    setIsSending(true);

    // Add user message
    const newUserMessage = {
      id: Date.now(),
      type: 'user',
      content: userMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newUserMessage]);

    try {
      // Call AI service
      const aiResponse = await aiService.chatWithAI(userMessage);
      
      if (aiResponse.success) {
        // Add AI response
        const aiMessage = {
          id: Date.now() + 1,
          type: 'ai',
          content: aiResponse.response,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        // Add error message
        const errorMessage = {
          id: Date.now() + 1,
          type: 'ai',
          content: 'Ne pare rău, a apărut o eroare la procesarea cererii. Te rog să încerci din nou.',
          timestamp: new Date(),
          isError: true
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Error sending AI message:', error);
      const errorMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: 'Ne pare rău, serviciul AI nu este disponibil momentan. Te rog să încerci mai târziu.',
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setIsOpen(false);
    // Re-add welcome message when reopened
    setTimeout(() => {
      if (isOpen) {
        setMessages([
          {
            id: 1,
            type: 'ai',
            content: 'Salut! Sunt asistentul tău AI pentru Repertoriul Digital. Te pot ajuta cu informații despre spectacole, persoane, instituții sau orice întrebări legate de artele spectacolului. Cu ce te pot ajuta?',
            timestamp: new Date()
          }
        ]);
      }
    }, 100);
  };
  // Don't render if chat AI is disabled or still loading
  if (loading || !chatEnabled) {
    return null;
  }

  return (
    <>      {/* Floating Button */}
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-14 h-14 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center ${
            isOpen 
              ? 'bg-red-500 hover:bg-red-600 text-white' 
              : 'text-white hover:scale-105 shadow-xl'
          }`}
          style={{ 
            background: !isOpen ? 'linear-gradient(135deg, rgb(44, 82, 130) 0%, rgb(34, 62, 100) 100%)' : undefined
          }}
          aria-label={isOpen ? 'Închide chat AI' : 'Deschide chat AI'}
        >
          {isOpen ? (
            <i className="fas fa-times text-xl"></i>
          ) : (
            <i className="fas fa-comments text-xl"></i>
          )}
        </button>
      </div>      {/* Chat Popup */}
      {isOpen && (
        <div className="fixed bottom-48 right-4 z-40">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-96 h-96 flex flex-col">
            {/* Header */}
            <div 
              className="flex items-center justify-between p-4 rounded-t-2xl text-white"
              style={{ background: 'rgb(44, 82, 130)' }}
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                  <i className="fas fa-robot text-sm"></i>
                </div>
                <div>
                  <h3 className="font-semibold text-sm">Asistent AI</h3>
                  <p className="text-xs opacity-75">Repertoriul Digital</p>
                </div>
              </div>
              <button
                onClick={clearChat}
                className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-1 transition-colors"
                title="Șterge conversația"
              >
                <i className="fas fa-trash-alt text-sm"></i>
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-3 py-2 rounded-2xl text-sm ${
                      message.type === 'user'
                        ? 'text-white'
                        : message.isError
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                    style={{
                      background: message.type === 'user' ? 'rgb(44, 82, 130)' : undefined
                    }}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    <p className={`text-xs mt-1 opacity-75 ${
                      message.type === 'user' ? 'text-white' : 'text-gray-500'
                    }`}>
                      {message.timestamp.toLocaleTimeString('ro-RO', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-2xl text-sm">
                    <div className="flex items-center space-x-1">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                      <span className="text-xs text-gray-500 ml-2">Scriu...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Scrie mesajul tău..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  disabled={isSending}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isSending}
                  className="w-10 h-10 rounded-full text-white flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: 'rgb(44, 82, 130)' }}
                >
                  {isSending ? (
                    <i className="fas fa-spinner fa-spin text-sm"></i>
                  ) : (
                    <i className="fas fa-paper-plane text-sm"></i>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingAIChat;
