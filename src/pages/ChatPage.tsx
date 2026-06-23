import { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, Send, Trash2, MessageSquare, Sparkles, PanelLeftClose, PanelLeft, Pencil, Check, X } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { token, user } = useAuthStore();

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

    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = 'auto';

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
      setMessages(prev => [...prev, { role: 'assistant', content: `Sorry, something went wrong. ${err.message || ''}`, timestamp: new Date().toISOString() }]);
    } finally {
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

  const formatContent = (content: string) => {
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded text-xs font-mono">$1</code>')
      .replace(/\n- /g, '\n• ')
      .replace(/\n/g, '<br/>');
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
        <div className="w-[280px] flex-shrink-0 bg-slate-900 flex flex-col border-r border-slate-800">
          {/* Sidebar Header */}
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

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-4 scrollbar-hide">
            {groupConversationsByDate(conversations).map(group => (
              <div key={group.label}>
                <p className="px-3 py-1.5 text-[10px] font-semibold text-white/40 uppercase tracking-wider">{group.label}</p>
                <div className="space-y-0.5">
                  {group.items.map(conv => (
                    <div
                      key={conv.id}
                      className={`group flex items-center gap-1 px-3 py-2 rounded-lg cursor-pointer transition-all ${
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
                          <span className="flex-1 text-xs truncate">{conv.title || 'New conversation'}</span>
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
                <p className="text-xs text-white/40">No conversations yet</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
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

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6">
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
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                  <div className={`max-w-[80%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                    {msg.role === 'user' ? (
                      <div className="bg-slate-100 rounded-2xl rounded-tr-md px-4 py-3 text-sm text-slate-800">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="text-sm text-slate-700 leading-relaxed prose-sm" dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }} />
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-[10px] font-bold text-white">{user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}</span>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex gap-3">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="flex items-center gap-1.5 py-2">
                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-slate-200 bg-white px-4 py-3">
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-end gap-2 bg-slate-100 rounded-2xl border border-slate-200 focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all px-4 py-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Message ProcurAI..."
                rows={1}
                className="flex-1 bg-transparent border-none resize-none text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-0 max-h-[150px] py-1.5"
                disabled={loading}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="p-2 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:shadow-lg transition-all flex-shrink-0 mb-0.5"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-slate-400 text-center mt-2">ProcurAI can make mistakes. Verify important information.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
