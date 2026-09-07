import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, RotateCcw, Sparkles, MessageSquare, Maximize2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { token: storeToken } = useAuthStore();
  const token = storeToken || sessionStorage.getItem('authToken') || localStorage.getItem('authToken');
  const navigate = useNavigate();

  const chatbotUrl = import.meta.env.VITE_CHATBOT_URL || `${import.meta.env.VITE_API_BASE_URL || ''}/chatbot` || '/api/v1/chatbot';

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  const sendMessage = async (directText?: string) => {
    const text = (directText || input).trim();
    if (!text || loading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${chatbotUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: text, conversation_id: conversationId })
      });
      const text2 = await res.text();
      if (!text2) throw new Error('Empty response from server. Please try again.');
      const data = JSON.parse(text2);
      if (!res.ok) throw new Error(data.error || data.detail || 'Request failed');
      setConversationId(data.conversation_id);
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: data.reply, timestamp: new Date() }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: `Sorry, something went wrong. ${err.message || ''}`, timestamp: new Date() }]);
    } finally {
      setLoading(false);
    }
  };

  const resetChat = async () => {
    if (conversationId) {
      fetch(`${chatbotUrl}/chat/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ conversation_id: conversationId })
      }).catch(() => {});
    }
    setMessages([]);
    setConversationId(null);
  };

  const openFullPage = () => {
    setOpen(false);
    navigate('/chat');
  };

  const formatContent = (content: string) => {
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n- /g, '\n• ')
      .replace(/\n(\d+)\. /g, '\n$1. ')
      .replace(/\n/g, '<br/>');
  };

  if (!open) {
    return (
      /* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-200 flex items-center justify-center group"
        title="Chat with ProcurAI"
      >
        <MessageSquare className="w-6 h-6 group-hover:scale-110 transition-transform" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white animate-pulse" />
      </button>
      ===== END OLD UI ===== */
      <div className="fixed bottom-6 right-6 z-50">
        {/* Soft blurred gradient halo behind FAB */}
        <div aria-hidden="true" style={{ position: 'absolute', inset: '-12px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(36,193,234,0.22) 0%, rgba(162,125,211,0.18) 50%, transparent 75%)', filter: 'blur(10px)', pointerEvents: 'none' }} />
        <button
          onClick={() => setOpen(true)}
          className="relative w-14 h-14 rounded-full text-white hover:scale-105 transition-all duration-200 flex items-center justify-center group focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', boxShadow: '0 4px 24px -4px rgba(36,193,234,0.45)' }}
          title="Chat with NexBot"
        >
          <MessageSquare className="w-6 h-6 group-hover:scale-110 transition-transform" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white animate-pulse" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[400px] h-[600px] max-h-[80vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-scale-in">
      {/* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-slate-900 via-slate-800 to-purple-900 text-white flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold leading-none">ProcurAI</h3>
            <p className="text-[10px] text-white/60 mt-0.5">Procurement Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={openFullPage} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors" title="Open full page">
            <Maximize2 className="w-4 h-4 text-white/70 hover:text-white" />
          </button>
          <button onClick={resetChat} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors" title="New conversation">
            <RotateCcw className="w-4 h-4 text-white/70 hover:text-white" />
          </button>
          <button onClick={() => setOpen(false)} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors">
            <X className="w-4 h-4 text-white/70 hover:text-white" />
          </button>
        </div>
      </div>
      ===== END OLD UI ===== */}
      {/* Widget Header — Signature Gradient */}
      <div className="relative flex items-center justify-between px-4 py-3 text-white flex-shrink-0 overflow-hidden" style={{ background: 'linear-gradient(135deg,hsl(220,45%,10%) 0%,hsl(230,50%,8%) 60%,hsl(267,55%,16%) 100%)' }}>
        {/* Mesh gradient blobs — decorative only */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div style={{ position: 'absolute', top: '-30px', left: '-20px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(36,193,234,0.16) 0%, transparent 70%)', filter: 'blur(6px)' }} />
          <div style={{ position: 'absolute', top: '-30px', right: '-20px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(162,125,211,0.18) 0%, transparent 70%)', filter: 'blur(6px)' }} />
        </div>
        <div className="relative flex items-center gap-2.5">
          {/* Ringed badge */}
          <div style={{ padding: '2px', borderRadius: '12px', boxShadow: '0 0 0 1.5px rgba(162,125,211,0.35)' }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', boxShadow: '0 4px 24px -4px rgba(36,193,234,0.35)' }}>
              <Sparkles style={{ width: '18px', height: '18px', color: 'white' }} />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold leading-none" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>NexBot</h3>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: 'rgba(5,150,105,0.18)', color: '#34d399' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] inline-block" />
                Online
              </span>
            </div>
            <p className="text-[10px] text-white/60 mt-0.5">Procurement Assistant</p>
          </div>
        </div>
        <div className="relative flex items-center gap-1">
          <button onClick={openFullPage} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-1" title="Open full page">
            <Maximize2 className="w-4 h-4 text-white/70 hover:text-white" />
          </button>
          <button onClick={resetChat} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-1" title="New conversation">
            <RotateCcw className="w-4 h-4 text-white/70 hover:text-white" />
          </button>
          <button onClick={() => setOpen(false)} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-1">
            <X className="w-4 h-4 text-white/70 hover:text-white" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-slate-50">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            {/* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-100 to-purple-100 flex items-center justify-center mb-3">
              <Sparkles className="w-7 h-7 text-purple-500" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800 mb-1">Hi! I'm ProcurAI</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              I can help you search products, place orders, check order status, view invoices, and analyze spending.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 w-full">
              {['Show my recent orders', 'Search products', 'Any pending approvals?', 'Spend analysis'].map(q => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="px-3 py-2 text-[11px] text-slate-600 bg-white border border-slate-200 rounded-lg hover:border-cyan-300 hover:bg-cyan-50 transition-all text-left"
                >
                  {q}
                </button>
              ))}
            </div>
            ===== END OLD UI ===== */}
            {/* Empty state — Signature Gradient */}
            <div style={{ padding: '3px', borderRadius: '18px', boxShadow: '0 0 0 1.5px rgba(162,125,211,0.35), 0 8px 32px -8px rgba(36,193,234,0.35)' }} className="mb-3">
              <div className="w-14 h-14 flex items-center justify-center" style={{ borderRadius: '14px', background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)' }}>
                <Sparkles className="text-white" style={{ width: '28px', height: '28px' }} />
              </div>
            </div>
            <h4 className="text-sm font-bold text-slate-800 mb-1">Hi! I'm NexBot</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              I can help you search products, place orders, check order status, view invoices, and analyze spending.
            </p>
            <div className="mt-4 flex flex-col gap-2 w-full">
              {[
                { q: 'Show my recent orders', icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg> },
                { q: 'Search products', icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg> },
                { q: 'Any pending approvals?', icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> },
                { q: 'Spend analysis', icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
              ].map(({ q, icon }) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="flex items-center gap-2.5 px-3 py-2 bg-white border border-slate-200 rounded-full text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 14px -4px rgba(162,125,211,0.35)'; (e.currentTarget as HTMLElement).style.borderColor = 'transparent'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = ''; (e.currentTarget as HTMLElement).style.borderColor = ''; }}
                >
                  <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', borderRadius: '6px' }}>
                    {icon}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">{q}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
              msg.role === 'user'
                ? 'bg-gradient-to-br from-cyan-500 to-purple-600 text-white rounded-br-md'
                : 'bg-white text-slate-700 border border-slate-200 rounded-bl-md shadow-sm'
            }`}>
              {msg.role === 'assistant' ? (
                <div dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }} />
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            {/* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
            ===== END OLD UI ===== */}
            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#24c1ea', animationDelay: '0ms' }} />
                <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#a27dd3', animationDelay: '150ms' }} />
                <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#24c1ea', animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
      <div className="flex-shrink-0 px-3 py-3 bg-white border-t border-slate-200">
        <form onSubmit={e => { e.preventDefault(); sendMessage(); }} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask ProcurAI anything..."
            className="flex-1 px-4 py-2.5 bg-slate-100 border-none rounded-xl text-[13px] text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:bg-white transition-all"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg hover:scale-105 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
      ===== END OLD UI ===== */}
      {/* Input — Signature Gradient */}
      <div className="flex-shrink-0 px-3 py-3 bg-white border-t border-slate-200">
        <form onSubmit={e => { e.preventDefault(); sendMessage(); }} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask NexBot anything..."
            className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-[13px] text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 focus:border-cyan-400/50 transition-all duration-200"
            style={{ boxShadow: '0 1px 6px -1px rgba(36,193,234,0.08)' }}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-xl text-white disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', boxShadow: '0 4px 24px -4px rgba(36,193,234,0.35)' }}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
