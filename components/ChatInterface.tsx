import React, { useState, useRef, useEffect } from 'react';
import { Message, Sender } from '../types';
import { chatWithConsultant } from '../services/geminiService';

interface ChatInterfaceProps {
  onRefineDesign: (prompt: string) => void;
  hasImage: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ onRefineDesign, hasImage }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hi! I'm your interior design consultant. Upload a photo to get started, or ask me about design trends!",
      sender: Sender.Bot,
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: input,
      sender: Sender.User,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // Check if this is a "makeover" request or a "chat" request
    // Simple heuristic: if it starts with "Make", "Change", "Add", "Remove" and we have an image
    const visualKeywords = /^(make|change|add|remove|replace|turn|switch)/i;
    const isVisualRequest = visualKeywords.test(userMsg.text) && hasImage;

    if (isVisualRequest) {
       // Handle as a visual refinement
       setMessages(prev => [...prev, {
         id: (Date.now() + 1).toString(),
         text: "Got it! Generating a new design based on your request...",
         sender: Sender.Bot,
         timestamp: new Date()
       }]);
       await onRefineDesign(userMsg.text);
       setIsLoading(false);
    } else {
      // Handle as a text chat with grounding
      try {
        // Construct history for API
        const history = messages.map(m => ({
          role: m.sender === Sender.User ? 'user' : 'model',
          parts: [{ text: m.text }]
        }));

        const response = await chatWithConsultant(history, userMsg.text);
        
        const botMsg: Message = {
          id: (Date.now() + 1).toString(),
          text: response.text,
          sender: Sender.Bot,
          timestamp: new Date(),
          groundingSources: response.sources
        };

        setMessages(prev => [...prev, botMsg]);
      } catch (error) {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          text: "Sorry, I'm having trouble connecting right now.",
          sender: Sender.Bot,
          timestamp: new Date()
        }]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 bg-white">
        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-accent">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.159 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
          </svg>
          Design Consultant
        </h3>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === Sender.User ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed ${
                msg.sender === Sender.User
                  ? 'bg-accent text-white rounded-br-none'
                  : 'bg-white border border-slate-200 text-slate-700 rounded-bl-none shadow-sm'
              }`}
            >
              {msg.text}
            </div>
            {/* Grounding Sources */}
            {msg.groundingSources && msg.groundingSources.length > 0 && (
               <div className="mt-2 flex flex-wrap gap-2 max-w-[85%]">
                  {msg.groundingSources.map((source, idx) => (
                    <a 
                      key={idx} 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-md border border-slate-200 flex items-center gap-1 transition-colors"
                    >
                      <span className="truncate max-w-[100px]">{source.title}</span>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                        <path fillRule="evenodd" d="M4.25 5.5a.75.75 0 00-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 00.75-.75v-4a.75.75 0 011.5 0v4A2.25 2.25 0 0112.75 17h-8.5A2.25 2.25 0 012 14.75v-8.5A2.25 2.25 0 014.25 4h5a.75.75 0 010 1.5h-5z" clipRule="evenodd" />
                        <path fillRule="evenodd" d="M6.194 12.753a.75.75 0 001.06.053L16.5 4.44v2.81a.75.75 0 001.5 0v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 000 1.5h2.553l-9.056 8.194a.75.75 0 00-.053 1.06z" clipRule="evenodd" />
                      </svg>
                    </a>
                  ))}
               </div>
            )}
          </div>
        ))}
        {isLoading && (
           <div className="flex items-start">
             <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-bl-none shadow-sm flex gap-1">
               <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
               <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></div>
               <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></div>
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={hasImage ? "Example: 'Make the rug blue' or 'Where to buy this chair?'" : "Ask me about interior design..."}
            className="flex-1 px-4 py-2 bg-slate-50 border border-slate-300 rounded-full focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent text-sm"
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="p-2 bg-accent text-white rounded-full hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
            </svg>
          </button>
        </div>
        {hasImage && (
           <div className="text-xs text-slate-400 mt-2 text-center">
             Try asking to change colors, materials, or specific furniture.
           </div>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;
