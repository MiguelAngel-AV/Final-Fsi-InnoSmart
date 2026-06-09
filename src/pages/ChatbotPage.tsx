import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../hooks/useStore';
import { simulateChatbotMessage } from '../services/aiService';
import { 
  Send, Sparkles, User, MapPin, 
  RefreshCw, HelpCircle
} from 'lucide-react';
import type { Property } from '../types';

interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  recommendedProperties?: Property[];
}

const PRESETS = [
  "Quiero comprar una casa",
  "Alquileres disponibles",
  "Propiedades en Bogotá",
  "Buscar casas en Medellín"
];

export const ChatbotPage: React.FC = () => {
  const { properties, users } = useStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Mensaje de bienvenida inicial
  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        sender: 'bot',
        text: "¡Hola! Soy InmoBot, tu asistente inmobiliario de InmoSmart CRM. ¿En qué puedo ayudarte hoy? Puedes preguntarme por apartamentos, casas, locales comerciales u oficinas, ya sea en venta o alquiler en ciudades como Bogotá, Medellín o Cali.",
        timestamp: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, []);

  // Auto Scroll al final
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // --- MANEJADORES ---
  const handleSendMessage = (textToSend: string) => {
    if (!textToSend.trim()) return;

    const timestamp = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    
    // 1. Añadir mensaje de usuario
    const userMsg: Message = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    // 2. Simular respuesta del bot con delay
    setTimeout(() => {
      const response = simulateChatbotMessage(textToSend, properties);
      
      const botMsg: Message = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: response.text,
        timestamp: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        recommendedProperties: response.recommendedProperties
      };

      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false);
    }, 800);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendMessage(inputValue);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'bot',
        text: "Chat reiniciado. ¿Qué tipo de propiedad en venta o arriendo estás buscando ahora?",
        timestamp: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // Lookup Asesor
  const getAdvisorName = (id: string) => {
    const adv = users.find(u => u.id === id);
    return adv ? adv.nombre : 'Asesor Comercial';
  };

  return (
    <div className="max-w-4xl mx-auto h-[80vh] flex flex-col justify-between border border-brand-border bg-white rounded-3xl shadow-sm overflow-hidden text-xs">
      
      {/* Cabecera del Chat */}
      <div className="px-6 py-4 border-b border-brand-border flex items-center justify-between bg-slate-50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 bg-brand-coral text-white rounded-2xl flex items-center justify-center font-black shadow-sm shadow-brand-coral/20">
            🤖
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-brand-success border-2 border-white"></span>
          </div>
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm">InmoBot Copilot</h3>
            <span className="text-[10px] text-brand-muted font-medium flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-brand-coral" />
              <span>NLP Assistente Activo</span>
            </span>
          </div>
        </div>
        
        <button
          onClick={handleResetChat}
          title="Reiniciar Conversación"
          className="flex items-center gap-1.5 px-3 py-1.5 border border-brand-border hover:bg-slate-100 rounded-xl font-bold text-slate-500 transition-smooth"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Reiniciar</span>
        </button>
      </div>

      {/* Contenedor de burbujas */}
      <div className="flex-1 overflow-y-auto p-6 bg-brand-light space-y-4 custom-scrollbar">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 max-w-[85%] ${
              msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
            }`}
          >
            {/* Avatar */}
            <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 shadow-xs text-xs font-bold ${
              msg.sender === 'user' ? 'bg-slate-800 text-white' : 'bg-brand-coral text-white'
            }`}>
              {msg.sender === 'user' ? <User className="h-4 w-4" /> : '🤖'}
            </div>

            {/* Burbuja */}
            <div className="space-y-3">
              <div className={`p-4 rounded-2xl border leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-slate-800 text-white border-slate-700 rounded-tr-none'
                  : 'bg-white text-slate-700 border-brand-border rounded-tl-none'
              }`}>
                <p className="font-medium">{msg.text}</p>
                <span className={`block text-[9px] mt-1.5 text-right ${
                  msg.sender === 'user' ? 'text-slate-400' : 'text-slate-400'
                }`}>
                  {msg.timestamp}
                </span>
              </div>

              {/* Renderizar tarjetas de propiedades recomendadas si aplica */}
              {msg.sender === 'bot' && msg.recommendedProperties && msg.recommendedProperties.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                  {msg.recommendedProperties.map((prop) => (
                    <div 
                      key={prop.id}
                      className="bg-white border border-brand-border p-3.5 rounded-2xl shadow-xs space-y-2 flex flex-col justify-between hover:border-slate-300 transition-smooth"
                    >
                      <div className="relative h-28 rounded-xl overflow-hidden bg-slate-50">
                        <img 
                          src={prop.imagenUrl} 
                          alt={prop.titulo}
                          className="h-full w-full object-cover"
                        />
                        <span className={`absolute bottom-2 left-2 px-2 py-0.5 rounded text-[8px] font-black uppercase text-white ${
                          prop.operacion === 'Venta' ? 'bg-orange-500' : 'bg-emerald-600'
                        }`}>
                          {prop.operacion}
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <h4 className="font-extrabold text-slate-800 text-[11px] truncate leading-tight">
                          {prop.titulo}
                        </h4>
                        <div className="flex items-center gap-0.5 text-[9px] text-brand-muted">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate">{prop.direccion}, {prop.ciudad}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-50 pt-2 text-[10px]">
                        <span className="font-black text-slate-850">
                          ${prop.precio.toLocaleString()}
                        </span>
                        <span className="text-[8px] bg-slate-50 px-2 py-0.5 border border-slate-100 rounded text-slate-450 truncate max-w-[100px]">
                          {getAdvisorName(prop.asesorResponsableId).split(' ')[0]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        ))}

        {isTyping && (
          <div className="flex gap-3 max-w-[85%] mr-auto">
            <div className="h-8 w-8 rounded-full bg-brand-coral text-white flex items-center justify-center shrink-0">
              🤖
            </div>
            <div className="bg-white p-4 rounded-2xl border border-brand-border rounded-tl-none flex items-center gap-1.5 py-3.5">
              <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Sugerencias Rápidas */}
      <div className="px-6 py-2.5 border-t border-slate-50 flex flex-wrap gap-2 bg-slate-50/50 shrink-0 select-none">
        <span className="text-[10px] text-slate-400 font-bold uppercase py-1.5 mr-1 flex items-center gap-0.5">
          <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
          Sugerencias:
        </span>
        {PRESETS.map((p, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(p)}
            className="px-3 py-1.5 bg-white border border-brand-border hover:border-slate-300 rounded-full text-[10.5px] font-semibold text-slate-600 transition-smooth"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Zona de Input */}
      <div className="p-4 border-t border-brand-border bg-white flex gap-3 items-center shrink-0">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Escribe tu consulta a InmoBot... (ej. apartamentos en alquiler en Bogotá)"
          className="flex-1 px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral transition-smooth text-slate-700 font-medium"
        />
        <button
          onClick={() => handleSendMessage(inputValue)}
          className="h-10 w-10 bg-brand-coral hover:bg-brand-coralDark text-white rounded-2xl flex items-center justify-center shadow-md shadow-brand-coral/15 hover:shadow-brand-coral/25 hover:scale-105 active:scale-95 transition-smooth shrink-0"
        >
          <Send className="h-4.5 w-4.5" />
        </button>
      </div>

    </div>
  );
};
