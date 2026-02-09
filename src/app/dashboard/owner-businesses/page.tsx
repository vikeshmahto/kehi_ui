
'use client';

import { useState, useEffect } from 'react';
import { Building2, Search, Edit2, Check, X, Calendar, Phone, Volume2, User, Play, Square, Plus, Trash2, Clock, Globe } from 'lucide-react';
import { ownerService } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';

// --- Constants (Replicated from Signup) ---
const AVAILABLE_VOICES = [
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Rachel', provider: '11labs', gender: 'female', description: 'Professional, Calm' },
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (V2)', provider: '11labs', gender: 'female', description: 'Expressive, Warm' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi', provider: '11labs', gender: 'female', description: 'Strong, Clear' },
  { id: 'MF3mGyEYCl7XYWbV9V6O', name: 'Elli', provider: '11labs', gender: 'female', description: 'Young, Energetic' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', provider: '11labs', gender: 'male', description: 'Deep, Trustworthy' },
  { id: 'VR6AewLTigWg4xSOukaG', name: 'Arnold', provider: '11labs', gender: 'male', description: 'Authoritative, Direct' },
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const DEFAULT_HOURS = DAYS.reduce((acc, day) => ({
  ...acc,
  [day]: { open: '09:00', close: '17:00', closed: ['Saturday', 'Sunday'].includes(day), breaks: [] }
}), {});

interface Business {
  business_id: string;
  name: string;
  email: string;
  phone: string;
  twilio_number?: string;
  address?: string; // stored as string or JSON in backend, simple string in list view
  website?: string;
  created_at: string;
  timezone: string;
  status: string;
  agent_name: string;
  agent_email: string;
  appointment_count: number;
  call_count: number;
}

export default function OwnerBusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const { showToast } = useToast();

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [editingBusinessId, setEditingBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'ai' | 'schedule' | 'services'>('overview');
  const [isPlayingVoice, setIsPlayingVoice] = useState<string | null>(null);

  // Form Data State
  const [formData, setFormData] = useState({
    // Overview
    businessName: '',
    email: '',
    phone: '',
    twilioNumber: '', // New field
    website: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    timezone: '',
    status: 'active',

    // AI Config
    aiWelcomeGreeting: '',
    aiAfterHoursMessage: '',
    aiTone: 'professional',
    aiVoiceId: 'EXAVITQu4vr4xnSDxMaL',
    aiPacing: 'medium',

    // Schedule
    weeklyHours: DEFAULT_HOURS as any,
    holidays: [] as any[],
    bufferTime: 0,

    // Services
    services: [] as any[]
  });

  const pageSize = 20;

  useEffect(() => {
    fetchBusinesses();
  }, [currentPage, searchQuery]);

  const fetchBusinesses = async () => {
    setIsLoading(true);
    try {
      const data = await ownerService.listBusinesses({
        page: currentPage,
        pageSize,
        search: searchQuery,
      });
      setBusinesses(data.businesses);
      setTotalPages(Math.ceil(data.total / pageSize));
    } catch (err: any) {
      console.error('Failed to load businesses:', err);
      showToast(err.response?.data?.error || 'Failed to load businesses', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchBusinesses();
  };

  const openEditModal = async (business: Business) => {
    setEditingBusinessId(business.business_id);
    setIsEditModalOpen(true);
    setIsFetchingDetails(true);
    setActiveTab('overview');

    try {
      // Fetch full details
      const details = await ownerService.getBusiness(business.business_id);

      // Parse Helper
      const parseJSON = (data: any, fallback: any) => {
        if (!data) return fallback;
        if (typeof data === 'string') {
          try { return JSON.parse(data); } catch { return fallback; }
        }
        return data;
      };

      const b = details.business; // Raw business row
      const ai = details.aiSettings || {}; // AI Settings row
      const sched = details.schedule || {}; // Schedule row
      const svcs = details.services || []; // Services rows

      // Parse AI JSONs
      const aiGreeting = parseJSON(ai.greetings, {});
      const aiPersona = parseJSON(ai.persona, {});
      const aiVoice = parseJSON(ai.voice, {});

      // Parse Schedule JSONs
      const weeklyHours = parseJSON(sched.weekly_hours, DEFAULT_HOURS);
      const holidays = parseJSON(sched.holidays, []);
      const schedSettings = parseJSON(sched.settings, {});

      // Address might be JSON or string
      const addressJson = parseJSON(b.address_json, {});

      setFormData({
        businessName: b.name || '',
        email: b.email || '',
        phone: b.phone || '',
        twilioNumber: b.twilio_number || '', // Populate
        website: b.website || '',
        address: addressJson.street || b.address || '', // Fallback to string col
        city: addressJson.city || '',
        state: addressJson.state || '',
        zip: addressJson.zip || '',
        timezone: b.timezone || 'America/New_York',
        status: b.status || 'active',

        aiWelcomeGreeting: aiGreeting.welcome || '',
        aiAfterHoursMessage: aiGreeting.after_hours || '',
        aiTone: (aiPersona.traits && aiPersona.traits[0]) || 'professional',
        aiVoiceId: aiVoice.voice_id || 'EXAVITQu4vr4xnSDxMaL',
        aiPacing: 'medium', // Not strictly stored in generic schema usually, defaulting

        weeklyHours,
        holidays,
        bufferTime: schedSettings.buffer_time_minutes || 0,

        services: svcs.map((s: any) => ({
          ...s,
          price: parseFloat(s.price || 0)
        }))
      });

    } catch (err: any) {
      showToast('Failed to load business details', 'error');
      setIsEditModalOpen(false);
    } finally {
      setIsFetchingDetails(false);
    }
  };

  const handlePlayVoice = (voiceId: string) => {
    if (isPlayingVoice === voiceId) {
      setIsPlayingVoice(null);
    } else {
      setIsPlayingVoice(voiceId);
      setTimeout(() => setIsPlayingVoice(null), 3000);
    }
  };

  // --- Form Handlers ---

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Schedule Helpers
  const updateDayHours = (day: string, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      weeklyHours: {
        ...prev.weeklyHours,
        [day]: { ...prev.weeklyHours[day], [field]: value }
      }
    }));
  };

  const addBreak = (day: string) => {
    setFormData(prev => {
      const hours = { ...prev.weeklyHours };
      if (hours[day]) {
        hours[day] = {
          ...hours[day],
          breaks: [...(hours[day].breaks || []), { start: '12:00', end: '13:00' }]
        };
      }
      return { ...prev, weeklyHours: hours };
    });
  };

  const removeBreak = (day: string, index: number) => {
    setFormData(prev => {
      const hours = { ...prev.weeklyHours };
      if (hours[day]?.breaks) {
        hours[day].breaks = hours[day].breaks.filter((_: any, i: number) => i !== index);
      }
      return { ...prev, weeklyHours: hours };
    });
  };

  // Service Helpers
  const addService = () => {
    setFormData(prev => ({
      ...prev,
      services: [...prev.services, { name: '', description: '', duration_minutes: 30, price: 0, active: true }]
    }));
  };

  const removeService = (index: number) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== index)
    }));
  };

  const updateService = (index: number, field: string, value: any) => {
    setFormData(prev => {
      const updated = [...prev.services];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, services: updated };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBusinessId) return;

    try {
      // Construct payload matching ownerController structure
      const payload = {
        name: formData.businessName,
        email: formData.email,
        phone: formData.phone,
        website: formData.website,
        status: formData.status,
        timezone: formData.timezone,
        address: formData.address, // simple string override?

        // AI Settings
        ai_settings: {
          greetings: {
            welcome: formData.aiWelcomeGreeting,
            after_hours: formData.aiAfterHoursMessage
          },
          persona: {
            traits: [formData.aiTone]
          },
          voice: {
            voice_id: formData.aiVoiceId,
            provider: '11labs'
          }
        },

        // Schedule
        schedule_settings: {
          weekly_hours: formData.weeklyHours,
          holidays: formData.holidays,
          settings: { buffer_time_minutes: formData.bufferTime }
        },

        // Services
        services: formData.services.map(s => ({
          name: s.name,
          description: s.description,
          duration_minutes: parseInt(s.duration_minutes || s.duration),
          price: parseFloat(s.price),
          active: s.active
        }))
      };

      await ownerService.updateBusiness(editingBusinessId, payload);
      showToast('Business updated successfully', 'success');
      setIsEditModalOpen(false);
      fetchBusinesses(); // Refresh list
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to update business', 'error');
    }
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">All Businesses</h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">Manage all businesses on the platform</p>
        </div>
      </div>

      {/* Legacy Search UI ... */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-4 sm:p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by business name or email..."
              className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3 text-sm sm:text-base bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400"
            />
          </div>
          <button type="submit" className="px-6 py-2.5 sm:py-3 text-sm sm:text-base bg-blue-600 dark:bg-blue-500 text-white rounded-xl hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium">Search</button>
        </form>
      </div>

      {/* Businesses Table */}
      {isLoading ? (
        <LoadingSpinner size="lg" text="Loading businesses..." />
      ) : businesses.length === 0 ? (
        <EmptyState icon={<Building2 className="w-12 h-12" />} title="No businesses found" description="Try adjusting your search query" />
      ) : (
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Business</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">Agent</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider hidden lg:table-cell">Stats</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {businesses.map((business) => (
                  <tr key={business.business_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-3 sm:px-6 py-3 sm:py-4">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs sm:text-base text-slate-900 dark:text-white truncate">{business.name}</p>
                          <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 truncate">{business.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 hidden md:table-cell">
                      <p className="font-medium text-sm text-slate-900 dark:text-white truncate">{business.agent_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{business.agent_email}</p>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 hidden lg:table-cell">
                      <div className="flex flex-col gap-1 text-xs text-slate-600 dark:text-slate-400">
                        <span>{business.appointment_count} appts</span>
                        <span>{business.call_count} calls</span>
                      </div>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4">
                      <span className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-semibold whitespace-nowrap ${business.status === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400'}`}>{business.status}</span>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4">
                      <button onClick={() => openEditModal(business)} className="p-1.5 sm:p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 active:bg-blue-200 flex items-center justify-center">
                        <Edit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination (Simplified for brevity) */}
          <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row gap-2 sm:gap-0 justify-between items-center">
            <button disabled={currentPage === 1} onClick={() => setCurrentPage(c => c - 1)} className="w-full sm:w-auto px-3 py-1.5 sm:py-1 text-sm bg-slate-500 text-white rounded disabled:opacity-50">Previous</button>
            <span className="text-sm text-slate-500">Page {currentPage} of {totalPages}</span>
            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(c => c + 1)} className="w-full sm:w-auto px-3 py-1.5 sm:py-1 text-sm bg-slate-500 text-white rounded disabled:opacity-50">Next</button>
          </div>
        </div>
      )}

      {/* ROBUST EDIT MODAL */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Business Details"
        size="2xl"
      >
        {isFetchingDetails ? (
          <div className="p-12 text-center"><LoadingSpinner /></div>
        ) : (
          <div className="flex flex-col h-screen sm:h-[80vh] md:h-[70vh]">
            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 px-1 sm:px-6 overflow-x-auto scrollbar-hide -mx-1 sm:mx-0">
              {[
                { id: 'overview', label: 'Overview', icon: Building2 },
                { id: 'ai', label: 'AI Configuration', icon: Volume2 },
                { id: 'schedule', label: 'Schedule', icon: Calendar },
                { id: 'services', label: 'Services', icon: Check },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap min-w-[70px] sm:min-w-0 ${activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/10'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                >
                  <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden xs:inline sm:inline">{tab.id === 'overview' ? 'Info' : tab.id === 'ai' ? 'AI' : tab.id === 'schedule' ? 'Hours' : 'Services'}</span>
                </button>
              ))}
            </div>

            {/* Content Scroller */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 bg-slate-50/50 dark:bg-slate-900/50">
              <form id="edit-form" onSubmit={handleSave} className="space-y-4 sm:space-y-6 md:space-y-8 max-w-4xl mx-auto">

                {/* 1. OVERVIEW TAB */}
                {activeTab === 'overview' && (
                  <div className="space-y-4 sm:space-y-6 animate-fadeIn">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Business Name</label>
                        <input required type="text" value={formData.businessName} onChange={e => updateField('businessName', e.target.value)} className="w-full p-2.5 sm:p-3.5 text-sm sm:text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Status</label>
                        <select value={formData.status} onChange={e => updateField('status', e.target.value)} className="w-full p-2.5 sm:p-3.5 text-sm sm:text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none">
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Email</label>
                        <input required type="email" value={formData.email} onChange={e => updateField('email', e.target.value)} className="w-full p-2.5 sm:p-3 text-sm sm:text-base rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Phone</label>
                        <input required type="tel" value={formData.phone} onChange={e => updateField('phone', e.target.value)} className="w-full p-2.5 sm:p-3.5 text-sm sm:text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none" />
                      </div>

                      {/* New Twilio Number Field */}
                      <div className="space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1 flex items-center gap-1 sm:gap-2">
                          Twilio Number <span className="text-[9px] sm:text-[10px] bg-blue-100 text-blue-700 px-1.5 sm:px-2 py-0.5 rounded-full dark:bg-blue-900/30 dark:text-blue-400">Auto-assigned</span>
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
                          <input
                            readOnly
                            type="tel"
                            value={formData.twilioNumber}
                            className="w-full pl-8 sm:pl-10 pr-2.5 sm:pr-3.5 py-2.5 sm:py-3.5 text-sm sm:text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 cursor-not-allowed shadow-inner"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Website</label>
                        <input type="url" value={formData.website} onChange={e => updateField('website', e.target.value)} className="w-full p-2.5 sm:p-3.5 text-sm sm:text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Timezone</label>
                        <input type="text" value={formData.timezone} onChange={e => updateField('timezone', e.target.value)} className="w-full p-2.5 sm:p-3.5 text-sm sm:text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none" />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Address</label>
                        <input type="text" value={formData.address} onChange={e => updateField('address', e.target.value)} className="w-full p-2.5 sm:p-3.5 text-sm sm:text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none" />
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. AI CONFIG TAB */}
                {activeTab === 'ai' && (
                  <div className="space-y-4 sm:space-y-6 animate-fadeIn">
                    <div className="space-y-4">
                      <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Welcome Greeting</label>
                      <textarea rows={3} value={formData.aiWelcomeGreeting} onChange={e => updateField('aiWelcomeGreeting', e.target.value)} className="w-full p-2.5 sm:p-3 text-sm sm:text-base rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">After Hours Message</label>
                      <textarea rows={2} value={formData.aiAfterHoursMessage} onChange={e => updateField('aiAfterHoursMessage', e.target.value)} className="w-full p-2.5 sm:p-3 text-sm sm:text-base rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">AI Voice</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 md:gap-4">
                        {AVAILABLE_VOICES.map(voice => (
                          <div key={voice.id} onClick={() => updateField('aiVoiceId', voice.id)} className={`p-3 sm:p-4 rounded-xl border cursor-pointer transition-all active:scale-95 ${formData.aiVoiceId === voice.id ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-200 dark:border-slate-700'}`}>
                            <div className="flex justify-between items-center mb-1.5 sm:mb-2">
                              <span className="font-bold text-sm sm:text-base">{voice.name}</span>
                              <button type="button" onClick={(e) => { e.stopPropagation(); handlePlayVoice(voice.id); }} className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 active:bg-blue-200 flex items-center justify-center">
                                {isPlayingVoice === voice.id ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                              </button>
                            </div>
                            <p className="text-[10px] sm:text-xs text-slate-500">{voice.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Tone</label>
                      <select value={formData.aiTone} onChange={e => updateField('aiTone', e.target.value)} className="w-full p-2.5 sm:p-3 text-sm sm:text-base rounded-lg border dark:bg-slate-800 dark:border-slate-700">
                        <option value="professional">Professional</option>
                        <option value="friendly">Friendly</option>
                        <option value="empathetic">Empathetic</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* 3. SCHEDULE TAB */}
                {activeTab === 'schedule' && (
                  <div className="space-y-4 sm:space-y-6 animate-fadeIn">
                    {DAYS.map(day => {
                      const times = formData.weeklyHours[day] || { open: '09:00', close: '17:00', closed: true };
                      return (
                        <div key={day} className="flex flex-col border-b py-3 sm:py-4 last:border-0 dark:border-slate-800">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0 mb-3 sm:mb-4">
                            <div className="w-full sm:w-32 font-medium text-sm sm:text-base">{day}</div>
                            <div className="flex items-center gap-4">
                              <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input type="checkbox" checked={times.closed} onChange={e => updateDayHours(day, 'closed', e.target.checked)} className="scale-50 rounded border-gray-300" />
                                <span className="text-slate-500">Closed</span>
                              </label>
                            </div>
                          </div>
                          {!times.closed && (
                            <div className="pl-0 sm:pl-32 space-y-3">
                              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                                <input type="time" value={times.open} onChange={e => updateDayHours(day, 'open', e.target.value)} className="p-1.5 sm:p-2 text-xs sm:text-sm border rounded dark:bg-slate-800 dark:border-slate-700" />
                                <span className="text-xs sm:text-sm">to</span>
                                <input type="time" value={times.close} onChange={e => updateDayHours(day, 'close', e.target.value)} className="p-1.5 sm:p-2 text-xs sm:text-sm border rounded dark:bg-slate-800 dark:border-slate-700" />
                                <button type="button" onClick={() => addBreak(day)} className="text-[10px] sm:text-xs text-blue-600 hover:underline active:text-blue-700">+ Break</button>
                              </div>
                              {times.breaks?.map((brk: any, i: number) => (
                                <div key={i} className="flex items-center gap-2 ml-4">
                                  <span className="text-xs text-slate-500">Break:</span>
                                  <input type="time" value={brk.start} onChange={e => {
                                    const newBreaks = [...times.breaks]; newBreaks[i].start = e.target.value; updateDayHours(day, 'breaks', newBreaks);
                                  }} className="p-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-700" />
                                  <span>-</span>
                                  <input type="time" value={brk.end} onChange={e => {
                                    const newBreaks = [...times.breaks]; newBreaks[i].end = e.target.value; updateDayHours(day, 'breaks', newBreaks);
                                  }} className="p-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-700" />
                                  <button type="button" onClick={() => removeBreak(day, i)} className="text-red-500 hover:text-red-600"><Trash2 className="w-3 h-3" /></button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 4. SERVICES TAB */}
                {activeTab === 'services' && (
                  <div className="space-y-4 sm:space-y-6 animate-fadeIn">
                    <button type="button" onClick={addService} className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm hover:bg-blue-200 mb-4">
                      <Plus className="w-4 h-4" /> Add Service
                    </button>
                    <div className="space-y-4">
                      {formData.services.map((service, index) => (
                        <div key={index} className="p-4 border rounded-xl bg-white dark:bg-slate-800/50 dark:border-slate-700">
                          <div className="flex justify-between items-start mb-4">
                            <h4 className="font-bold flex-1">Service #{index + 1}</h4>
                            <button type="button" onClick={() => removeService(index)} className="text-red-500 hover:text-red-600 p-1"><Trash2 className="w-4 h-4" /></button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                            <div>
                              <label className="text-xs uppercase text-slate-500">Name</label>
                              <input type="text" value={service.name} onChange={e => updateService(index, 'name', e.target.value)} className="w-full p-2 border rounded dark:bg-slate-800 dark:border-slate-700" placeholder="e.g. Consultation" />
                            </div>
                            <div>
                              <label className="text-xs uppercase text-slate-500">Price ($)</label>
                              <input type="number" value={service.price} onChange={e => updateService(index, 'price', e.target.value)} className="w-full p-2 border rounded dark:bg-slate-800 dark:border-slate-700" />
                            </div>
                            <div className="md:col-span-2">
                              <label className="text-xs uppercase text-slate-500">Description</label>
                              <input type="text" value={service.description} onChange={e => updateService(index, 'description', e.target.value)} className="w-full p-2 border rounded dark:bg-slate-800 dark:border-slate-700" />
                            </div>
                            <div>
                              <label className="text-xs uppercase text-slate-500">Duration (min)</label>
                              <input type="number" value={service.duration_minutes || service.duration} onChange={e => updateService(index, 'duration_minutes', e.target.value)} className="w-full p-2 border rounded dark:bg-slate-800 dark:border-slate-700" />
                            </div>
                          </div>
                        </div>
                      ))}
                      {formData.services.length === 0 && <p className="text-center text-slate-500 italic">No services added yet.</p>}
                    </div>
                  </div>
                )}

              </form>
            </div>

            {/* Sticky Footer */}
            <div className="border-t border-slate-200 dark:border-slate-800 p-3 sm:p-6 bg-white dark:bg-slate-900 rounded-b-xl flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
              <button onClick={() => setIsEditModalOpen(false)} className="w-full sm:w-auto px-5 py-2.5 text-sm sm:text-base rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50">Cancel</button>
              <button onClick={handleSave} className="w-full sm:w-auto px-5 py-2.5 text-sm sm:text-base rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 shadow-lg shadow-blue-500/20">Save Changes</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
