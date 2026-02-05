'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Search,
  Send,
  MoreVertical,
  Phone,
  Video,
  Image as ImageIcon,
  Paperclip,
  ArrowLeft,
  Loader2,
  Check,
  CheckCheck,
  Plus
} from 'lucide-react';
import { smsService, Thread, Message } from '@/lib/smsService';
import { useTheme } from '@/components/ThemeProvider';
import { format } from 'date-fns';

export default function MessagesPage() {
  const { theme } = useTheme();

  // State
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selectedThread, setSelectedThread] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoadingThreads, setIsLoadingThreads] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  // Auto-scroll ref
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load threads on mount
  useEffect(() => {
    const loadThreads = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;
          setBusinessId(bizId);
          if (bizId) {
            const data = await smsService.getThreads(bizId);
            setThreads(data);
          }
        }
      } catch (err: any) {
        console.error('Failed to load threads:', err);
        // Check for session expiry
        if (err?.response?.data?.forceLogout || err?.message?.includes('Session expired')) {
          // Interceptor will handle logout, but ensure we don't block it
          return;
        }
      } finally {
        setIsLoadingThreads(false);
      }
    };
    loadThreads();
  }, []);

  // Poll for new threads/messages every 5 seconds
  useEffect(() => {
    if (!businessId) return;
    const interval = setInterval(async () => {
      // Refresh threads
      const newThreads = await smsService.getThreads(businessId);
      setThreads(newThreads);

      // Refresh messages if thread selected
      if (selectedThread) {
        const newMessages = await smsService.getMessages(businessId, selectedThread.patient_id);
        // Only update if length changed or last message different to avoid jitter (simple check)
        // Ideally checking strict equality or IDs
        if (newMessages.length !== messages.length || (newMessages.length > 0 && messages.length > 0 && newMessages[newMessages.length - 1].id !== messages[messages.length - 1].id)) {
          setMessages(newMessages);
        }
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [businessId, selectedThread, messages]);

  // Load messages when thread selected
  useEffect(() => {
    const loadMessages = async () => {
      if (!selectedThread || !businessId) return;
      setIsLoadingMessages(true);
      try {
        const data = await smsService.getMessages(businessId, selectedThread.patient_id);
        setMessages(data);
        // Mark thread as read locally
        setThreads(prev => prev.map(t =>
          t.patient_id === selectedThread.patient_id ? { ...t, unread_count: 0 } : t
        ));
      } catch (err: any) {
        console.error('Failed to load messages:', err);
        // Check for session expiry
        if (err?.response?.data?.forceLogout || err?.message?.includes('Session expired')) {
          // Interceptor will handle logout, but ensure we don't block it
          return;
        }
      } finally {
        setIsLoadingMessages(false);
      }
    };
    loadMessages();
  }, [selectedThread, businessId]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || !selectedThread || !businessId) return;

    const body = inputText;
    setInputText('');
    setIsSending(true);
    setSendError(null); // Clear previous errors

    // Optimistic update
    const optimisticMsg: Message = {
      id: Date.now(),
      business_id: businessId,
      patient_id: selectedThread.patient_id,
      direction: 'outbound',
      channel: 'sms',
      body: body,
      is_read: true,
      status: 'sent',
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticMsg]);

    try {
      await smsService.sendSms(businessId, selectedThread.patient_id, body);
      // Refresh messages to get real ID and status
      const realMessages = await smsService.getMessages(businessId, selectedThread.patient_id);
      setMessages(realMessages);

      // Update thread last message
      setThreads(prev => prev.map(t =>
        t.patient_id === selectedThread.patient_id
          ? { ...t, last_message: body, last_message_at: new Date().toISOString() }
          : t
      ));

    } catch (err: any) {
      console.error('Failed to send:', err);

      // Check for DNC compliance block - critical!
      if (err?.response?.data?.compliance_block || err?.response?.data?.action === 'manage_dnc') {
        setSendError('⚠️ DNC Compliance: This number is on your Do Not Call list. Remove it from DNC to send messages.');
        // Rollback optimistic update
        setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));
        // Auto-clear after 10 seconds for compliance messages
        setTimeout(() => setSendError(null), 10000);
        return;
      }

      // Check for session expiry - critical!
      if (err?.response?.data?.forceLogout || err?.message?.includes('Session expired')) {
        // Interceptor will handle logout, don't show error message
        return;
      }

      const errorMsg = err?.response?.data?.error || err?.message || 'Failed to send message';
      setSendError(errorMsg);
      // Rollback optimistic update
      setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));

      // Auto-clear error after 5 seconds
      setTimeout(() => setSendError(null), 5000);
    } finally {
      setIsSending(false);
    }
  };

  const filteredThreads = Array.isArray(threads) ? threads.filter(t =>
    t.patient_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.phone_number?.includes(searchQuery)
  ) : [];

  // Format time helper
  const formatMessageTime = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'h:mm a');
    } catch (e) { return ''; }
  };

  const formatThreadTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      if (date.toDateString() === now.toDateString()) {
        return format(date, 'h:mm a');
      }
      return format(date, 'MMM d');
    } catch (e) { return ''; }
  };

  return (
    <div className="flex h-[calc(100vh-theme(spacing.20))] md:h-[calc(100vh-theme(spacing.24))] -mt-4 -mx-4 md:-mt-8 md:-mx-8">
      {/* List Pane */}
      <div className={`w-full md:w-80 lg:w-96 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${selectedThread ? 'hidden md:flex' : 'flex'}`}>
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/50">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Messages</h2>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <span className="text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-400">{threads.length}</span>
              </div>
              <button
                className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20 flex items-center justify-center"
                onClick={() => {
                  /* Logic to start new conversation/show modal would go here */
                  alert("Compose new message feature coming soon!");
                }}
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>


          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs sm:text-sm font-bold border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Threads List */}
        <div className="flex-1 overflow-y-auto">
          {isLoadingThreads ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-bold text-slate-400 dark:text-slate-600">No conversations yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {filteredThreads.map(thread => (
                <button
                  key={thread.patient_id}
                  onClick={() => setSelectedThread(thread)}
                  className={`w-full p-3 sm:p-4 flex gap-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${selectedThread?.patient_id === thread.patient_id ? 'bg-blue-50 dark:bg-blue-900/10' : ''}`}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm">
                      {thread.patient_name.charAt(0)}
                    </div>
                    {thread.unread_count > 0 && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-white dark:border-slate-900">
                        {thread.unread_count}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <h3 className={`text-sm font-bold truncate pr-2 ${thread.unread_count > 0 ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                        {thread.patient_name}
                      </h3>
                      <span className="text-[10px] font-medium text-slate-400 flex-shrink-0">
                        {formatThreadTime(thread.last_message_at)}
                      </span>
                    </div>
                    <p className={`text-xs truncate ${thread.unread_count > 0 ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                      {thread.last_message || 'Start a conversation'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chat Pane */}
      <div className={`flex-1 flex flex-col bg-slate-50/50 dark:bg-black/20 ${!selectedThread ? 'hidden md:flex' : 'flex'}`}>
        {!selectedThread ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-3xl bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center mb-4">
              <Send className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">Select a conversation</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              Choose a thread from the list to start messaging with your patients.
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="h-14 sm:h-16 px-4 sm:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <button
                  onClick={() => setSelectedThread(null)}
                  className="md:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-700 dark:text-slate-300 flex-shrink-0">
                  {selectedThread.patient_name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight truncate">
                    {selectedThread.patient_name}
                  </h3>
                  <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest truncate">
                    {selectedThread.phone_number}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                <button className="p-1.5 sm:p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                  <MoreVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
              {messages.map((msg, idx) => {
                const isOutbound = msg.direction === 'outbound';
                const showAvatar = !isOutbound && (idx === 0 || messages[idx - 1].direction === 'outbound');

                return (
                  <div key={msg.id} className={`flex gap-3 ${isOutbound ? 'justify-end' : 'justify-start'}`}>
                    {!isOutbound && (
                      <div className={`w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex-shrink-0 flex items-center justify-center text-xs font-bold ${showAvatar ? 'opacity-100' : 'opacity-0'}`}>
                        {selectedThread.patient_name.charAt(0)}
                      </div>
                    )}

                    <div className={`flex flex-col max-w-[75%] md:max-w-[60%] ${isOutbound ? 'items-end' : 'items-start'}`}>
                      <div className={`px-5 py-3 rounded-2xl text-sm font-medium relative shadow-sm ${isOutbound
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-bl-none border border-slate-100 dark:border-slate-700'
                        }`}>
                        {msg.body}
                      </div>
                      <div className="flex items-center gap-2 mt-1 px-1">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                          {formatMessageTime(msg.created_at)}
                        </span>
                        {isOutbound && (
                          <>
                            {msg.status === 'delivered' && <CheckCheck className="w-3 h-3 text-green-500" />}
                            {msg.status === 'sent' && <Check className="w-3 h-3 text-blue-400" />}
                            {msg.status === 'failed' && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 bg-red-500/10 text-red-600 dark:text-red-400 rounded">
                                Failed
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>


            {/* Input Area */}
            <div className="p-3 sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
              {/* Error Toast */}
              {sendError && (
                <div className="max-w-4xl mx-auto mb-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-red-800 dark:text-red-200">Failed to send message</p>
                    <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{sendError}</p>
                  </div>
                  <button
                    onClick={() => setSendError(null)}
                    className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2 max-w-4xl mx-auto">
                <button className="p-2 sm:p-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                  <Paperclip className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/10 transition-all">
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Type a message..."
                    className="w-full bg-transparent border-none p-2.5 sm:p-3 max-h-32 min-h-[40px] sm:min-h-[44px] resize-none focus:ring-0 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400"
                    rows={1}
                  />
                </div>
                <button
                  onClick={handleSend}
                  disabled={!inputText.trim() || isSending}
                  className="w-10 h-10 sm:w-11 sm:h-11 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-500/30 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95 flex items-center justify-center"
                >
                  {isSending ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : <Send className="w-4 h-4 sm:w-5 sm:h-5" />}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
