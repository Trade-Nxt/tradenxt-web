import { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, Send, Trash2, MessageSquare, Sparkles, PanelLeftClose, PanelLeft, Pencil, Check, X, Copy, RefreshCw, Download } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [slowResponse, setSlowResponse] = useState(false);
  const [convSearch, setConvSearch] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { token: storeToken, user } = useAuthStore();
  const token = storeToken || sessionStorage.getItem('authToken') || localStorage.getItem('authToken');

  const chatbotUrl = import.meta.env.VITE_CHATBOT_URL || `${import.meta.env.VITE_API_BASE_URL || ''}/chatbot` || '/api/v1/chatbot';

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch(`${chatbotUrl}/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch { /* silent */ }
  }, [chatbotUrl, token]);

  useEffect(() => { if (token) fetchConversations(); }, [token, fetchConversations]);

  const loadConversation = async (id: string) => {
    setActiveConvId(id);
    try {
      const res = await fetch(`${chatbotUrl}/conversations/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch { /* silent */ }
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    inputRef.current?.focus();
  };

  const deleteConv = async (id: string) => {
    try {
      await fetch(`${chatbotUrl}/conversations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      setConversations(prev => prev.filter(c => c.id !== id));
      if (activeConvId === id) startNewChat();
    } catch { /* silent */ }
  };

  const renameConv = async (id: string) => {
    if (!editTitle.trim()) { setEditingId(null); return; }
    try {
      await fetch(`${chatbotUrl}/conversations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: editTitle })
      });
      setConversations(prev => prev.map(c => c.id === id ? { ...c, title: editTitle } : c));
    } catch { /* silent */ }
    setEditingId(null);
  };

  const sendMessage = async (directText?: string) => {
    const text = (directText || input).trim();
    if (!text || loading) return;

    const userMsg: Message = { role: 'user', content: text, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setSlowResponse(false);

    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = 'auto';

    // Show a nudge if Bedrock takes more than 12 seconds
    const slowTimer = setTimeout(() => setSlowResponse(true), 12000);

    try {
      const res = await fetch(`${chatbotUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: text, conversation_id: activeConvId })
      });
      const rawText = await res.text();
      if (!rawText) throw new Error('Empty response from server. Please try again.');
      const data = JSON.parse(rawText);
      if (!res.ok) throw new Error(data.error || data.detail || 'Request failed');

      if (!activeConvId) {
        setActiveConvId(data.conversation_id);
        fetchConversations();
      }

      setMessages(prev => [...prev, { role: 'assistant', content: data.reply, timestamp: new Date().toISOString() }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: `__ERROR__${err.message || 'Something went wrong. Please try again.'}`, timestamp: new Date().toISOString() }]);
    } finally {
      clearTimeout(slowTimer);
      setSlowResponse(false);
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Auto-resize
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px';
  };

  const copyToClipboard = (content: string, idx: number) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 2000);
    }).catch(() => {});
  };

  /* COMMENTED OUT — edit message functionality disabled for now
  const editMessage = (idx: number, content: string) => {
    // Slice off the user message at idx and everything after it (including the assistant reply)
    setMessages(prev => prev.slice(0, idx));
    setInput(content);
    setEditingMsgIdx(null);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.style.height = 'auto';
        inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 150) + 'px';
      }
    }, 0);
  };
  */

  /* COMMENTED OUT — regenerate message functionality disabled for now
  const regenerateMessage = (assistantIdx: number) => {
    // Find the user message immediately before this assistant message
    const userMsg = messages.slice(0, assistantIdx).reverse().find(m => m.role === 'user');
    if (!userMsg) return;
    // Remove the assistant message (and any trailing messages) then resend
    setMessages(prev => prev.slice(0, assistantIdx));
    sendMessage(userMsg.content);
  };
  */

  const retryMessage = (idx: number) => {
    // Find the user message before this error response and resend it
    const userMsg = messages.slice(0, idx).reverse().find(m => m.role === 'user');
    if (!userMsg) return;
    setMessages(prev => prev.slice(0, idx));
    sendMessage(userMsg.content);
  };

  const FOLLOW_UPS: Record<string, string[]> = {
    order:    ['Track a shipment', 'View my invoices', 'Reorder my last order'],
    catalog:  ['Add an item to cart', 'View my cart', 'Place an order'],
    approval: ['Show my recent orders', 'Give me a spend analysis'],
    spend:    ['Show my recent orders', 'Search products in catalog'],
    invoice:  ['Show my recent orders', 'Track a shipment'],
    cart:     ['Checkout', 'View my cart', 'Clear my cart'],
    default:  ['Show my recent orders', 'Search products in catalog', 'Any pending approvals?'],
  };

  const getFollowUps = (content: string): string[] => {
    const c = content.toLowerCase();
    if (c.includes('order')) return FOLLOW_UPS.order;
    if (c.includes('catalog') || c.includes('product')) return FOLLOW_UPS.catalog;
    if (c.includes('approval') || c.includes('pending')) return FOLLOW_UPS.approval;
    if (c.includes('spend') || c.includes('invoice')) return FOLLOW_UPS.invoice;
    if (c.includes('cart')) return FOLLOW_UPS.cart;
    return FOLLOW_UPS.default;
  };

  const exportMessage = (content: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexbot-response.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const groupConversationsByDate = (convs: Conversation[]) => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    const groups: { label: string; items: Conversation[] }[] = [];
    const todayItems: Conversation[] = [];
    const yesterdayItems: Conversation[] = [];
    const olderItems: Conversation[] = [];

    convs.forEach(c => {
      const d = new Date(c.updatedAt).toDateString();
      if (d === today) todayItems.push(c);
      else if (d === yesterday) yesterdayItems.push(c);
      else olderItems.push(c);
    });

    if (todayItems.length) groups.push({ label: 'Today', items: todayItems });
    if (yesterdayItems.length) groups.push({ label: 'Yesterday', items: yesterdayItems });
    if (olderItems.length) groups.push({ label: 'Previous', items: olderItems });
    return groups;
  };

  return (
    <div className="flex h-[calc(100vh-130px)] -m-4 lg:-m-6 rounded-xl overflow-hidden border border-slate-200 bg-white">
      {/* Sidebar */}
      {sidebarOpen && (
        <div className="w-[210px] flex-shrink-0 bg-slate-900 flex flex-col border-r border-slate-800">
          {/* Sidebar Header */}
          {/* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
          <div className="p-3 flex items-center gap-2">
            <button
              onClick={startNewChat}
              className="flex-1 flex items-center gap-2 px-3 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white text-sm font-medium transition-all"
            >
              <Plus className="w-4 h-4" />
              New chat
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <PanelLeftClose className="w-4 h-4 text-white/60" />
            </button>
          </div>
          ===== END OLD UI ===== */}
          <div className="p-3 flex items-center gap-2">
            <button
              onClick={startNewChat}
              className="flex-1 flex items-center gap-2 px-3 py-2.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-dashed border-cyan-400/50 hover:border-cyan-400 rounded-xl text-cyan-300 hover:text-cyan-200 text-base font-medium transition-all duration-200"
            >
              <Plus className="w-4 h-4" />
              New chat
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <PanelLeftClose className="w-4 h-4 text-white/60" />
            </button>
          </div>

          {/* Conversation search */}
          <div className="px-2 pb-2">
            <input
              value={convSearch}
              onChange={e => setConvSearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/30 outline-none focus:border-white/20"
            />
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-4 scrollbar-hide">
            {groupConversationsByDate(
              convSearch.trim()
                ? conversations.filter(c => c.title.toLowerCase().includes(convSearch.toLowerCase()))
                : conversations
            ).map(group => (
              <div key={group.label}>
                <p className="px-3 py-1.5 text-[10px] font-semibold text-white/40 uppercase tracking-wider">{group.label}</p>
                <div className="space-y-0.5">
                  {group.items.map(conv => (
                    <div
                      key={conv.id}
                      className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all ${
                        activeConvId === conv.id ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                      }`}
                      onClick={() => loadConversation(conv.id)}
                    >
                      <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 opacity-50" />
                      {editingId === conv.id ? (
                        <div className="flex-1 flex items-center gap-1">
                          <input
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') renameConv(conv.id); if (e.key === 'Escape') setEditingId(null); }}
                            className="flex-1 bg-white/10 border-none rounded px-1.5 py-0.5 text-xs text-white outline-none"
                            autoFocus
                            onClick={e => e.stopPropagation()}
                          />
                          <button onClick={e => { e.stopPropagation(); renameConv(conv.id); }} className="p-0.5"><Check className="w-3 h-3 text-green-400" /></button>
                          <button onClick={e => { e.stopPropagation(); setEditingId(null); }} className="p-0.5"><X className="w-3 h-3 text-white/50" /></button>
                        </div>
                      ) : (
                        <>
                          <span className="flex-1 text-sm truncate">{conv.title || 'New conversation'}</span>
                          <div className="hidden group-hover:flex items-center gap-0.5">
                            <button
                              onClick={e => { e.stopPropagation(); setEditingId(conv.id); setEditTitle(conv.title); }}
                              className="p-1 hover:bg-white/10 rounded"
                            >
                              <Pencil className="w-3 h-3 text-white/50" />
                            </button>
                            <button
                              onClick={e => { e.stopPropagation(); deleteConv(conv.id); }}
                              className="p-1 hover:bg-red-500/20 rounded"
                            >
                              <Trash2 className="w-3 h-3 text-red-400/70" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {conversations.length === 0 && (
              <div className="px-3 py-8 text-center">
                <MessageSquare className="w-8 h-8 text-white/20 mx-auto mb-2" />
                <p className="text-sm text-white/40">No conversations yet</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 bg-white">
          {!sidebarOpen && (
            <button onClick={() => setSidebarOpen(true)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
              <PanelLeft className="w-4 h-4 text-slate-500" />
            </button>
          )}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">ProcurAI</h2>
              <p className="text-[10px] text-slate-400">Powered by AWS Bedrock</p>
            </div>
          </div>
        </div>
        ===== END OLD UI ===== */}
        {/* Chat Header — Signature Gradient */}
        <div className="relative flex items-center gap-3 px-4 py-1.5 border-b border-slate-200 bg-white overflow-hidden">
          {/* Mesh gradient blobs — decorative only */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div style={{ position: 'absolute', top: '-40px', left: '-30px', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(36,193,234,0.16) 0%, transparent 70%)', filter: 'blur(8px)' }} />
            <div style={{ position: 'absolute', top: '-40px', right: '-30px', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(162,125,211,0.18) 0%, transparent 70%)', filter: 'blur(8px)' }} />
          </div>
          {!sidebarOpen && (
            <button onClick={() => setSidebarOpen(true)} className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors">
              <PanelLeft className="w-4 h-4 text-slate-500" />
            </button>
          )}
          <div className="relative flex items-center gap-3">
            {/* Ringed badge */}
            <div style={{ padding: '3px', borderRadius: '14px', background: 'transparent', boxShadow: '0 0 0 1.5px rgba(162,125,211,0.35)' }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', boxShadow: '0 4px 24px -4px rgba(36,193,234,0.35)' }}>
                <Sparkles className="w-4.5 h-4.5 text-white" style={{ width: '18px', height: '18px' }} />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>NexBot</h2>
                {/* Online pill */}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: 'rgba(5,150,105,0.1)', color: '#059669' }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669] inline-block" />
                  Online
                </span>
              </div>
              <p className="text-xs text-slate-400">Powered by AWS Bedrock</p>
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6">
              {/* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-100 to-purple-100 flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-purple-500" />
              </div>
              <h3 className="text-lg font-semibold text-slate-800 mb-1">How can I help you today?</h3>
              <p className="text-sm text-slate-500 text-center max-w-md mb-6">
                I can search products, manage orders, track shipments, analyze spending, and more.
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-lg w-full">
                {[
                  { text: 'Show my recent orders', desc: 'View order history' },
                  { text: 'Search products in catalog', desc: 'Browse available items' },
                  { text: 'Any pending approvals?', desc: 'Check action items' },
                  { text: 'Give me a spend analysis', desc: 'Procurement insights' },
                ].map(q => (
                  <button
                    key={q.text}
                    onClick={() => sendMessage(q.text)}
                    className="text-left px-4 py-3 border border-slate-200 rounded-xl hover:border-cyan-300 hover:bg-cyan-50/50 transition-all group"
                  >
                    <p className="text-xs font-medium text-slate-700 group-hover:text-cyan-700">{q.text}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{q.desc}</p>
                  </button>
                ))}
              </div>
              ===== END OLD UI ===== */}
              {/* Empty state — Signature Gradient */}
              <div style={{ padding: '4px', borderRadius: '20px', boxShadow: '0 0 0 1.5px rgba(162,125,211,0.35), 0 8px 32px -8px rgba(36,193,234,0.35)' }} className="mb-5">
                <div className="w-16 h-16 flex items-center justify-center" style={{ borderRadius: '16px', background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)' }}>
                  <Sparkles className="text-white" style={{ width: '32px', height: '32px' }} />
                </div>
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-1">How can I help you today?</h3>
              <p className="text-base text-slate-500 text-center max-w-md mb-6">
                I can search products, manage orders, track shipments, analyze spending, and more.
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-lg w-full">
                {[
                  { text: 'Show my recent orders', desc: 'View order history', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg> },
                  { text: 'Search products in catalog', desc: 'Browse available items', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg> },
                  { text: 'Any pending approvals?', desc: 'Check action items', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> },
                  { text: 'Give me a spend analysis', desc: 'Procurement insights', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
                ].map(q => (
                  <button
                    key={q.text}
                    onClick={() => sendMessage(q.text)}
                    className="flex items-center gap-3 px-4 py-3 bg-white border border-slate-200 rounded-full text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ ['--tw-shadow' as any]: 'none' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px -4px rgba(162,125,211,0.35)'; (e.currentTarget as HTMLElement).style.borderColor = 'transparent'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = ''; (e.currentTarget as HTMLElement).style.borderColor = ''; }}
                  >
                    <span className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-lg" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)', borderRadius: '8px' }}>
                      {q.icon}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">{q.text}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{q.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'items-start'}`}>
                  {msg.role === 'assistant' && (
                    /* ===== OLD UI — DO NOT DELETE — kept for rollback (pre Signature-Gradient) =====
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5 text-white" />
                    </div>
                    ===== END OLD UI ===== */
                    <div style={{ padding: '2px', borderRadius: '10px', boxShadow: '0 0 0 1.5px rgba(162,125,211,0.35)', flexShrink: 0, marginTop: '2px' }}>
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)' }}>
                        <Sparkles className="w-3.5 h-3.5 text-white" />
                      </div>
                    </div>
                  )}
                  <div className={`${msg.role === 'user' ? 'max-w-[72%]' : 'flex-1 min-w-0'} ${msg.role === 'user' ? 'order-first' : ''}`}>
                  {msg.role === 'user' ? (
                      /* User bubble */
                      <div className="group/user flex flex-col items-end gap-1">
                        <div
                          className="inline-block px-5 py-3 rounded-2xl rounded-tr-sm text-[13.5px] leading-relaxed text-white font-normal"
                          style={{ background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', boxShadow: '0 1px 4px rgba(0,0,0,0.15)' }}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-slate-400 opacity-0 group-hover/user:opacity-100 transition-opacity duration-200 pr-1">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {/* COMMENTED OUT — edit button disabled for now
                        <div className="flex items-center gap-0.5 opacity-0 group-hover/user:opacity-100 transition-opacity duration-200">
                          <button
                            onClick={() => editMessage(i, msg.content)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all duration-150"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        */}
                      </div>
                    ) : (() => {
                      const isError = msg.content.startsWith('__ERROR__');
                      const displayContent = isError ? msg.content.replace('__ERROR__', '') : msg.content;
                      const isLast = i === messages.length - 1;
                      return (
                      /* AI response */
                      <div className="group relative">
                        <div
                          className="text-[13.5px] leading-[1.75] py-3 px-4 rounded-2xl rounded-tl-sm"
                          style={isError
                            ? { background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b' }
                            : { background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', border: '1px solid rgba(226,232,240,0.8)', color: '#334155' }}
                        >
                          {isError ? (
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-[13px]">{displayContent}</span>
                              <button
                                onClick={() => retryMessage(i)}
                                className="flex-shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-red-700 bg-red-100 hover:bg-red-200 transition-colors"
                              >
                                <RefreshCw className="w-3 h-3" /> Retry
                              </button>
                            </div>
                          ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              table: ({ children }) => (
                                <div style={{ overflowX: 'auto', marginTop: '8px', marginBottom: '8px' }}>
                                  <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '13px' }}>{children}</table>
                                </div>
                              ),
                              thead: ({ children }) => (
                                <thead style={{ background: 'linear-gradient(135deg,#f1f5f9 0%,#e9edf5 100%)' }}>{children}</thead>
                              ),
                              th: ({ children }) => (
                                <th style={{ padding: '8px 12px', borderBottom: '2px solid #cbd5e1', borderRight: '1px solid #e2e8f0', fontWeight: 600, textAlign: 'left', color: '#334155', whiteSpace: 'nowrap' }}>{children}</th>
                              ),
                              tr: ({ children, ...props }) => {
                                const isEven = (props as any)['data-row-index'] % 2 === 0;
                                return <tr style={{ background: isEven ? '#ffffff' : '#f8fafc' }}>{children}</tr>;
                              },
                              td: ({ children }) => (
                                <td style={{ padding: '8px 12px', border: '1px solid #e2e8f0', color: '#475569', verticalAlign: 'top' }}>{children}</td>
                              ),
                              tbody: ({ children }) => {
                                const rows = Array.isArray(children) ? children : [children];
                                return (
                                  <tbody>
                                    {rows.map((row, idx) =>
                                      row && typeof row === 'object'
                                        ? { ...row, props: { ...(row as any).props, 'data-row-index': idx } }
                                        : row
                                    )}
                                  </tbody>
                                );
                              },
                              ul: ({ children }) => <ul style={{ paddingLeft: '1.25rem', marginTop: '4px', marginBottom: '4px', listStyleType: 'disc' }}>{children}</ul>,
                              ol: ({ children }) => <ol style={{ paddingLeft: '1.25rem', marginTop: '4px', marginBottom: '4px', listStyleType: 'decimal' }}>{children}</ol>,
                              li: ({ children }) => <li style={{ marginBottom: '2px' }}>{children}</li>,
                              strong: ({ children }) => <strong style={{ fontWeight: 600, color: '#1e293b' }}>{children}</strong>,
                              code: ({ children, className }) => {
                                const isBlock = className?.includes('language-');
                                return isBlock
                                  ? <pre style={{ background: '#1e293b', color: '#e2e8f0', padding: '12px 16px', borderRadius: '8px', overflowX: 'auto', fontSize: '12px', margin: '8px 0' }}><code>{children}</code></pre>
                                  : <code style={{ background: '#f1f5f9', color: '#334155', padding: '1px 6px', borderRadius: '4px', fontSize: '12px', fontFamily: 'monospace' }}>{children}</code>;
                              },
                              p: ({ children }) => <p style={{ marginBottom: '6px' }}>{children}</p>,
                            }}
                          >
                            {displayContent}
                          </ReactMarkdown>
                          )}
                        </div>
                        {/* Timestamp + action toolbar */}
                        {!isError && (
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-[10px] text-slate-400 pl-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                              <button
                                onClick={() => copyToClipboard(msg.content, i)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all duration-150"
                                title="Copy"
                              >
                                {copiedIdx === i ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                              {/* COMMENTED OUT — regenerate button disabled for now
                              <button
                                onClick={() => regenerateMessage(i)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all duration-150"
                                title="Regenerate"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              */}
                              <button
                                onClick={() => exportMessage(msg.content)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all duration-150"
                                title="Export"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                        {/* Follow-up suggestions — only on the last assistant message */}
                        {!isError && isLast && !loading && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {getFollowUps(displayContent).map(suggestion => (
                              <button
                                key={suggestion}
                                onClick={() => sendMessage(suggestion)}
                                className="px-3 py-1.5 rounded-full text-xs font-medium border border-slate-200 text-slate-600 hover:border-cyan-300 hover:text-cyan-700 hover:bg-cyan-50 transition-all duration-150"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      );
                    })()}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-[10px] font-bold text-white">{user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}</span>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex gap-3 items-center">
                  <div style={{ padding: '2px', borderRadius: '10px', boxShadow: '0 0 0 1.5px rgba(162,125,211,0.35)' }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)' }}>
                      <Sparkles className="w-3.5 h-3.5 text-white" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 py-1">
                      <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#24c1ea', animationDelay: '0ms' }} />
                      <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#a27dd3', animationDelay: '150ms' }} />
                      <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: '#24c1ea', animationDelay: '300ms' }} />
                    </div>
                    {slowResponse && (
                      <p className="text-[11px] text-slate-400">This is taking a bit longer than usual…</p>
                    )}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="bg-white px-6 py-4">
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-end gap-3 bg-white rounded-2xl border border-slate-300 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200 transition-all duration-200 px-4 py-3" style={{ boxShadow: '0 4px 24px -4px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)' }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Message NexBot..."
                rows={1}
                className="flex-1 bg-transparent border-none resize-none text-base text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-0 max-h-[150px] py-1.5"
                disabled={loading}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="flex-shrink-0 p-2.5 rounded-xl text-white transition-all duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  background: input.trim() && !loading
                    ? 'linear-gradient(135deg,#24c1ea 0%,#a27dd3 100%)'
                    : 'rgba(148,163,184,0.35)',
                  boxShadow: input.trim() && !loading ? '0 4px 24px -4px rgba(36,193,234,0.45)' : 'none',
                  cursor: !input.trim() || loading ? 'not-allowed' : 'pointer',
                }}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 text-center mt-2">NexBot can make mistakes. Verify important information.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
