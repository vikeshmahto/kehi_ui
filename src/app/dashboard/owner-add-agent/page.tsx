'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Building2, Bot, Calendar, Briefcase, ArrowRight, ArrowLeft, Check, Loader2, Trash2, Plus, Edit2, Volume2 } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { ownerService, aiConfigService } from '@/lib/api';

interface Break {
  start: string;
  end: string;
}

interface Holiday {
  id: string;
  date: string;
  name: string;
}

interface AgentFormData {
  // Agent Details
  agentName: string;
  agentEmail: string;
  agentPhone: string;

  // Business Details
  businessName: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  businessCity: string;
  businessState: string;
  businessZip: string;
  businessWebsite: string;
  businessTimezone: string;

  // AI Configuration
  aiWelcomeGreeting: string;
  aiAfterHoursMessage: string;
  aiHolidayGreeting: string;
  aiTone: string;
  aiPacing: string;
  aiFormality: string;
  businessNamePronunciation: string;
  doctorNamesPronunciation: string;
  customTerms: string;
  aiVoiceId: string;
  aiVoiceProvider: string;

  // Schedule
  weeklyHours: Record<string, { open: string; close: string; closed: boolean; breaks: Break[] }>;
  holidays: Holiday[];
  bufferTime: number;

  // Services
  services: Array<{ id: string; name: string; description: string; duration: number; price: number; active: boolean }>;

  // Integrations
  twilioPhoneNumber: string;
  twilioAccountSid: string;
  twilioAuthToken: string;
  vapiApiKey: string;
  vapiAssistantId: string;
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  smtpSecure: boolean;
}

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Phoenix',
  'Pacific/Honolulu',
];

const DAYS_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export default function OwnerAddAgentPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [voices, setVoices] = useState<any[]>([]);

  // Service Modal States
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [serviceFormData, setServiceFormData] = useState({ name: '', description: '', duration: 30, price: 0 });

  const [formData, setFormData] = useState<AgentFormData>({
    agentName: '',
    agentEmail: '',
    agentPhone: '',
    businessName: '',
    businessPhone: '',
    businessEmail: '',
    businessAddress: '',
    businessCity: '',
    businessState: '',
    businessZip: '',
    businessWebsite: '',
    businessTimezone: 'America/New_York',
    aiWelcomeGreeting: '',
    aiAfterHoursMessage: '',
    aiHolidayGreeting: '',
    aiTone: 'professional',
    aiPacing: 'medium',
    aiFormality: 'balanced',
    businessNamePronunciation: '',
    doctorNamesPronunciation: '',
    customTerms: '',
    aiVoiceId: '',
    aiVoiceProvider: '',
    weeklyHours: {
      monday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      tuesday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      wednesday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      thursday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      friday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      saturday: { open: '', close: '', closed: true, breaks: [] },
      sunday: { open: '', close: '', closed: true, breaks: [] },
    },
    holidays: [],
    bufferTime: 15,
    services: [{ id: '1', name: 'General Consultation', description: 'Standard consultation', duration: 30, price: 100, active: true }],

    // Integrations Defaults (Simplified - Platform Managed)
    twilioPhoneNumber: '', // only this is needed
    // Detailed keys hidden/defaulted
    twilioAccountSid: '',
    twilioAuthToken: '',
    vapiApiKey: '',
    vapiAssistantId: '',
    smtpHost: '',
    smtpPort: '587',
    smtpUser: '',
    smtpPass: '',
    smtpSecure: true,
  });

  // Fetch voices on mount
  useEffect(() => {
    const fetchVoices = async () => {
      try {
        const voiceList = await aiConfigService.getVoices();
        setVoices(voiceList);
        // Set default voice if available
        if (voiceList.length > 0 && !formData.aiVoiceId) {
          // Prefer a Vapi voice if possible
          const defaultVoice = voiceList.find((v: any) => v.provider === 'vapi') || voiceList[0];
          setFormData(prev => ({
            ...prev,
            aiVoiceId: defaultVoice.id,
            aiVoiceProvider: defaultVoice.provider
          }));
        }
      } catch (err) {
        console.error('Failed to load voices', err);
        showToast('Failed to load available voices', 'error');
      }
    };
    fetchVoices();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleInputChange = (field: keyof AgentFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleVoiceChange = (voiceId: string) => {
    const selectedVoice = voices.find(v => v.id === voiceId);
    if (selectedVoice) {
      setFormData(prev => ({
        ...prev,
        aiVoiceId: selectedVoice.id,
        aiVoiceProvider: selectedVoice.provider
      }));
    }
  };

  // Service Handlers
  const handleAddService = () => {
    const newService = {
      id: Date.now().toString(),
      name: serviceFormData.name,
      description: serviceFormData.description,
      duration: serviceFormData.duration,
      price: serviceFormData.price,
      active: true
    };
    setFormData(prev => ({ ...prev, services: [...prev.services, newService] }));
    setAdding(false);
    setServiceFormData({ name: '', description: '', duration: 30, price: 0 });
  };

  const handleEditService = (id: string) => {
    const service = formData.services.find(s => s.id === id);
    if (service) {
      setServiceFormData({
        name: service.name,
        description: service.description,
        duration: service.duration,
        price: service.price
      });
      setEditing(id);
    }
  };

  const handleSaveEditService = () => {
    if (!editing) return;
    setFormData(prev => ({
      ...prev,
      services: prev.services.map(s =>
        s.id === editing
          ? { ...s, ...serviceFormData }
          : s
      )
    }));
    setEditing(null);
    setServiceFormData({ name: '', description: '', duration: 30, price: 0 });
  };

  const handleDeleteService = (id: string) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.filter(s => s.id !== id)
    }));
  };

  const handleToggleActiveService = (id: string) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.map(s =>
        s.id === id ? { ...s, active: !s.active } : s
      )
    }));
  };

  // Schedule helpers
  const addBreak = (day: string) => {
    setFormData(prev => ({
      ...prev,
      weeklyHours: {
        ...prev.weeklyHours,
        [day]: {
          ...prev.weeklyHours[day],
          breaks: [...(prev.weeklyHours[day].breaks || []), { start: '12:00', end: '13:00' }],
        },
      },
    }));
  };

  const removeBreak = (day: string, index: number) => {
    setFormData(prev => ({
      ...prev,
      weeklyHours: {
        ...prev.weeklyHours,
        [day]: {
          ...prev.weeklyHours[day],
          breaks: prev.weeklyHours[day].breaks.filter((_, i) => i !== index),
        },
      },
    }));
  };

  const addHoliday = () => {
    setFormData(prev => ({
      ...prev,
      holidays: [...prev.holidays, { id: Date.now().toString(), date: '', name: '' }]
    }));
  };

  const removeHoliday = (id: string) => {
    setFormData(prev => ({
      ...prev,
      holidays: prev.holidays.filter(h => h.id !== id)
    }));
  };

  const validateStep = (step: number) => {
    switch (step) {
      case 1: // Agent Details
        return !!(formData.agentName && formData.agentEmail);
      case 2: // Business Details
        return !!(formData.businessName && formData.businessPhone && formData.businessTimezone);
      case 3: // AI Configuration
        return !!(formData.aiWelcomeGreeting && formData.aiAfterHoursMessage && formData.aiTone && formData.aiVoiceId);
      case 4: // Schedule
        return true;
      case 5: // Services
        return formData.services.length > 0 && formData.services.every(s => s.name.trim() !== '');
      case 6: // Integrations
        // Only require Twilio Number now
        return !!formData.twilioPhoneNumber;
      default:
        return false;
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await ownerService.addAgent(formData);
      showToast('Agent and business created successfully!', 'success');
      router.push('/dashboard/owner-businesses');
    } catch (error: any) {
      showToast(error.message || 'Failed to create agent', 'error');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { number: 1, title: 'Agent Details', icon: UserPlus },
    { number: 2, title: 'Business Details', icon: Building2 },
    { number: 3, title: 'AI Configuration', icon: Bot },
    { number: 4, title: 'Business Schedule', icon: Calendar },
    { number: 5, title: 'Services', icon: Briefcase },
    { number: 6, title: 'Integrations', icon: Check },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-3 sm:p-6 transition-colors font-sans">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-2">Add New Agent & Business</h1>
          <p className="text-sm md:text-base text-slate-600 dark:text-slate-400">Create a new agent account with their business configuration</p>
        </div>

        {/* Step Indicator */}
        <div className="mb-8 overflow-x-auto pb-2">
          <div className="flex items-center justify-between min-w-[600px] md:min-w-0">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.number;
              const isCompleted = currentStep > step.number;

              return (
                <div key={step.number} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center border-2 transition-all ${isCompleted ? 'bg-green-500 border-green-500 text-white' :
                      isActive ? 'bg-blue-600 border-blue-600 text-white' :
                        'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500'
                      }`}>
                      {isCompleted ? <Check className="w-5 h-5 md:w-6 md:h-6" /> : <Icon className="w-5 h-5 md:w-6 md:h-6" />}
                    </div>
                    <p className={`mt-2 text-[10px] md:text-xs font-medium text-center whitespace-nowrap ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}>
                      {step.title}
                    </p>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-1 mx-1 md:mx-2 rounded ${isCompleted ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-800 p-4 sm:p-6 md:p-8">
                  {/* Close (Cross) Button */}
                  <button
                    onClick={() => router.push('/dashboard')}
                    aria-label="Close"
                    className="absolute right-4 top-4 z-10 p-2 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-slate-700 dark:text-slate-300">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
          {/* Step 1: Agent Details */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Agent Personal Details</h2>

              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Full Name *</label>
                <input
                  type="text"
                  value={formData.agentName}
                  onChange={(e) => handleInputChange('agentName', e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                  placeholder="Dr. John Smith"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Email *</label>
                  <input
                    type="email"
                    value={formData.agentEmail}
                    onChange={(e) => handleInputChange('agentEmail', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Phone</label>
                  <input
                    type="tel"
                    value={formData.agentPhone}
                    onChange={(e) => handleInputChange('agentPhone', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                    placeholder="+1 234 567 8900"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Business Details */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                Business Information
              </h2>

              <div className="space-y-5">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Business Name *</label>
                    <input
                      type="text"
                      value={formData.businessName}
                      onChange={(e) => handleInputChange('businessName', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                      placeholder="Smith Medical Clinic"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Business Email</label>
                    <input
                      type="email"
                      value={formData.businessEmail}
                      onChange={(e) => handleInputChange('businessEmail', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                      placeholder="contact@clinic.com"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Business Phone *</label>
                    <input
                      type="tel"
                      value={formData.businessPhone}
                      onChange={(e) => handleInputChange('businessPhone', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                      placeholder="+1 234 567 8900"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Website</label>
                    <input
                      type="url"
                      value={formData.businessWebsite}
                      onChange={(e) => handleInputChange('businessWebsite', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                      placeholder="https://example.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Street Address</label>
                  <input
                    type="text"
                    value={formData.businessAddress}
                    onChange={(e) => handleInputChange('businessAddress', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                    placeholder="123 Main St"
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">City</label>
                    <input
                      type="text"
                      value={formData.businessCity}
                      onChange={(e) => handleInputChange('businessCity', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">State</label>
                    <input
                      type="text"
                      value={formData.businessState}
                      onChange={(e) => handleInputChange('businessState', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">ZIP Code</label>
                    <input
                      type="text"
                      value={formData.businessZip}
                      onChange={(e) => handleInputChange('businessZip', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Timezone *</label>
                  <select
                    value={formData.businessTimezone}
                    onChange={(e) => handleInputChange('businessTimezone', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                  >
                    {TIMEZONES.map(tz => (
                      <option key={tz} value={tz} className="bg-white dark:bg-slate-800">{tz}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: AI Configuration */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                <Bot className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                AI Assistant Configuration
              </h2>

              {/* Warnings / Basic Info */}
              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Greeting Messages</h3>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Welcome Greeting *</label>
                    <textarea
                      value={formData.aiWelcomeGreeting}
                      onChange={(e) => handleInputChange('aiWelcomeGreeting', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none placeholder:text-slate-400"
                      rows={3}
                      placeholder="Thank you for calling..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">After-Hours Greeting *</label>
                    <textarea
                      value={formData.aiAfterHoursMessage}
                      onChange={(e) => handleInputChange('aiAfterHoursMessage', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none placeholder:text-slate-400"
                      rows={3}
                      placeholder="We are currently closed..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Holiday Greeting</label>
                    <textarea
                      value={formData.aiHolidayGreeting}
                      onChange={(e) => handleInputChange('aiHolidayGreeting', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none placeholder:text-slate-400"
                      rows={2}
                      placeholder="Our office is closed for the holiday..."
                    />
                  </div>
                </div>
              </div>

              {/* Voice Persona */}
              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Volume2 className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  Voice Persona
                </h3>

                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Voice *</label>
                      <select
                        value={formData.aiVoiceId}
                        onChange={(e) => handleVoiceChange(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                      >
                        <option value="" disabled className="bg-white dark:bg-slate-800">Select a voice...</option>
                        {voices.map(voice => (
                          <option key={voice.id} value={voice.id} className="bg-white dark:bg-slate-800">
                            {voice.name} ({voice.gender} · {voice.provider})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Tone</label>
                      <select
                        value={formData.aiTone}
                        onChange={(e) => handleInputChange('aiTone', e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                      >
                        <option value="formal" className="bg-white dark:bg-slate-800">Formal</option>
                        <option value="professional" className="bg-white dark:bg-slate-800">Professional</option>
                        <option value="friendly" className="bg-white dark:bg-slate-800">Friendly</option>
                        <option value="casual" className="bg-white dark:bg-slate-800">Casual</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Speaking Pace</label>
                      <select
                        value={formData.aiPacing}
                        onChange={(e) => handleInputChange('aiPacing', e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                      >
                        <option value="slow" className="bg-white dark:bg-slate-800">Slow</option>
                        <option value="medium" className="bg-white dark:bg-slate-800">Medium</option>
                        <option value="fast" className="bg-white dark:bg-slate-800">Fast</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Formality Level</label>
                      <select
                        value={formData.aiFormality}
                        onChange={(e) => handleInputChange('aiFormality', e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                      >
                        <option value="veryFormal" className="bg-white dark:bg-slate-800">Very Formal</option>
                        <option value="balanced" className="bg-white dark:bg-slate-800">Balanced</option>
                        <option value="casual" className="bg-white dark:bg-slate-800">Casual</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pronunciation */}
              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Pronunciation Guide</h3>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Business Name Pronunciation</label>
                    <input
                      type="text"
                      value={formData.businessNamePronunciation}
                      onChange={(e) => handleInputChange('businessNamePronunciation', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                      placeholder="e.g., A-B-C Dental Clinic"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Doctor/Staff Names Pronunciation</label>
                    <textarea
                      value={formData.doctorNamesPronunciation}
                      onChange={(e) => handleInputChange('doctorNamesPronunciation', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none placeholder:text-slate-400"
                      placeholder="One per line: Dr. John Doe: Doctor John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Custom Terms</label>
                    <textarea
                      value={formData.customTerms}
                      onChange={(e) => handleInputChange('customTerms', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none placeholder:text-slate-400"
                      placeholder="term: pronunciation"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Business Schedule */}
          {currentStep === 4 && (
            <div className="space-y-6">
              {/* Weekly Schedule */}
              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  Weekly Business Hours
                </h2>

                <div className="space-y-6">
                  {Object.entries(formData.weeklyHours).map(([day, times]) => (
                    <div key={day} className="border-b border-slate-200 dark:border-slate-800 pb-6 last:border-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-3">
                        <div className="min-w-[100px]">
                          <p className="font-bold text-slate-900 dark:text-white capitalize">{day}</p>
                        </div>

                        {times.closed ? (
                          <div className="flex-1">
                            <span className="text-slate-500 dark:text-slate-400">Closed</span>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                            <input
                              type="time"
                              value={times.open}
                              onChange={(e) => {
                                const newHours = { ...formData.weeklyHours };
                                newHours[day] = { ...times, open: e.target.value };
                                handleInputChange('weeklyHours', newHours);
                              }}
                              className="w-full sm:w-auto px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm"
                            />
                            <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">to</span>
                            <input
                              type="time"
                              value={times.close}
                              onChange={(e) => {
                                const newHours = { ...formData.weeklyHours };
                                newHours[day] = { ...times, close: e.target.value };
                                handleInputChange('weeklyHours', newHours);
                              }}
                              className="w-full sm:w-auto px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm"
                            />
                          </div>
                        )}

                        <button
                          onClick={() => {
                            const newHours = { ...formData.weeklyHours };
                            newHours[day] = { ...times, closed: !times.closed };
                            handleInputChange('weeklyHours', newHours);
                          }}
                          className={`w-full sm:w-auto px-4 py-2 rounded-xl font-semibold transition-all text-sm ${times.closed
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'
                            }`}
                        >
                          {times.closed ? 'Open' : 'Close'}
                        </button>
                      </div>

                      {!times.closed && (
                        <div className="ml-0 sm:ml-[116px] space-y-2 mt-4">
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Break Times</p>
                          {times.breaks?.map((brk: Break, index: number) => (
                            <div key={index} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                              <input
                                type="time"
                                value={brk.start}
                                onChange={(e) => {
                                  const newHours = { ...formData.weeklyHours };
                                  const newBreaks = [...times.breaks];
                                  newBreaks[index].start = e.target.value;
                                  newHours[day] = { ...times, breaks: newBreaks };
                                  handleInputChange('weeklyHours', newHours);
                                }}
                                className="w-full sm:w-auto px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none"
                              />
                              <span className="text-sm text-slate-500 dark:text-slate-400 hidden sm:inline">to</span>
                              <input
                                type="time"
                                value={brk.end}
                                onChange={(e) => {
                                  const newHours = { ...formData.weeklyHours };
                                  const newBreaks = [...times.breaks];
                                  newBreaks[index].end = e.target.value;
                                  newHours[day] = { ...times, breaks: newBreaks };
                                  handleInputChange('weeklyHours', newHours);
                                }}
                                className="w-full sm:w-auto px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none"
                              />
                              <button
                                onClick={() => removeBreak(day, index)}
                                className="w-full sm:w-auto px-3 py-2 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 transition-all"
                              >
                                <Trash2 className="w-4 h-4 mx-auto sm:mx-0" />
                              </button>
                            </div>
                          ))}
                          <button
                            onClick={() => addBreak(day)}
                            className="flex items-center justify-center gap-2 w-full sm:w-auto px-3 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg text-sm font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all"
                          >
                            <Plus className="w-4 h-4" />
                            Add Break
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Holidays */}
              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Holidays</h2>
                  <button
                    onClick={addHoliday}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-xl font-semibold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-all"
                  >
                    <Plus className="w-5 h-5" />
                    Add Holiday
                  </button>
                </div>

                <div className="space-y-3">
                  {formData.holidays.map((holiday) => (
                    <div key={holiday.id} className="flex items-center gap-4">
                      <input
                        type="date"
                        value={holiday.date}
                        onChange={(e) => {
                          const newHolidays = formData.holidays.map(h => h.id === holiday.id ? { ...h, date: e.target.value } : h);
                          handleInputChange('holidays', newHolidays);
                        }}
                        className="px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                      />
                      <input
                        type="text"
                        value={holiday.name}
                        onChange={(e) => {
                          const newHolidays = formData.holidays.map(h => h.id === holiday.id ? { ...h, name: e.target.value } : h);
                          handleInputChange('holidays', newHolidays);
                        }}
                        placeholder="Holiday name"
                        className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                      />
                      <button
                        onClick={() => removeHoliday(holiday.id)}
                        className="px-4 py-2 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/50 transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                  {formData.holidays.length === 0 && (
                    <p className="text-slate-500 dark:text-slate-400 text-center py-4">No holidays added.</p>
                  )}
                </div>
              </div>

              {/* Buffer Time */}
              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Buffer Time Between Appointments</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">Add buffer time between appointments for preparation and cleanup</p>
                <select
                  value={formData.bufferTime}
                  onChange={(e) => handleInputChange('bufferTime', parseInt(e.target.value))}
                  className="w-full max-w-xs px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                >
                  <option value={0} className="bg-white dark:bg-slate-800">No buffer</option>
                  <option value={5} className="bg-white dark:bg-slate-800">5 minutes</option>
                  <option value={10} className="bg-white dark:bg-slate-800">10 minutes</option>
                  <option value={15} className="bg-white dark:bg-slate-800">15 minutes</option>
                  <option value={30} className="bg-white dark:bg-slate-800">30 minutes</option>
                </select>
              </div>
            </div>
          )}

          {/* Step 5: Services */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Services Management</h2>
                    <p className="text-slate-600 dark:text-slate-400 text-sm">Manage the services your AI secretary can book</p>
                  </div>
                  <button
                    onClick={() => setAdding(true)}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 whitespace-nowrap"
                  >
                    <Plus className="w-5 h-5" />
                    Add Service
                  </button>
                </div>

                {/* Add/Edit Form Modal */}
                {(adding || editing) && (
                  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700">
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                        {adding ? 'Add New Service' : 'Edit Service'}
                      </h3>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Service Name</label>
                          <input
                            type="text"
                            value={serviceFormData.name}
                            onChange={(e) => setServiceFormData({ ...serviceFormData, name: e.target.value })}
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                            placeholder="General Checkup"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Description</label>
                          <textarea
                            value={serviceFormData.description}
                            onChange={(e) => setServiceFormData({ ...serviceFormData, description: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none placeholder:text-slate-400"
                            placeholder="Brief description of the service"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Duration (min)</label>
                            <select
                              value={serviceFormData.duration}
                              onChange={(e) => setServiceFormData({ ...serviceFormData, duration: parseInt(e.target.value) })}
                              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                            >
                              <option value={15} className="bg-white dark:bg-slate-800">15 minutes</option>
                              <option value={30} className="bg-white dark:bg-slate-800">30 minutes</option>
                              <option value={45} className="bg-white dark:bg-slate-800">45 minutes</option>
                              <option value={60} className="bg-white dark:bg-slate-800">1 hour</option>
                              <option value={90} className="bg-white dark:bg-slate-800">1.5 hours</option>
                              <option value={120} className="bg-white dark:bg-slate-800">2 hours</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Price ($)</label>
                            <input
                              type="number"
                              value={serviceFormData.price}
                              onChange={(e) => setServiceFormData({ ...serviceFormData, price: parseFloat(e.target.value) })}
                              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-3 mt-6">
                        <button
                          onClick={() => {
                            setAdding(false);
                            setEditing(null);
                            setServiceFormData({ name: '', description: '', duration: 30, price: 0 });
                          }}
                          className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-transparent dark:border-slate-700"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={adding ? handleAddService : handleSaveEditService}
                          disabled={!serviceFormData.name}
                          className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                        >
                          {adding ? 'Add' : 'Save'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Services Grid */}
                <div className="grid md:grid-cols-2 gap-6">
                  {formData.services.map((service, index) => (
                    <div
                      key={service.id || `service-${index}`}
                      className={`bg-white dark:bg-slate-800/50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all border-2 ${!service.active ? 'opacity-60 border-slate-200 dark:border-slate-700' : 'border-blue-100 dark:border-blue-900/30'
                        }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{service.name}</h3>
                          <p className="text-sm text-slate-600 dark:text-slate-400">{service.description}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${service.active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400'
                          }`}>
                          {service.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mb-4">
                        <div className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg text-sm font-semibold">
                          {service.duration} min
                        </div>
                        <div className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg text-sm font-semibold">
                          ${service.price}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditService(service.id)}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-xl font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleActiveService(service.id)}
                          className={`flex-1 px-4 py-2 rounded-xl font-semibold transition-all ${service.active
                            ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-100 dark:hover:bg-yellow-900/40'
                            : 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40'
                            }`}
                        >
                          {service.active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDeleteService(service.id)}
                          className="px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-xl font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {formData.services.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">No services yet. Add your first service to get started!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 6: Integrations (Simplified) */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                <Check className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                Phone Configuration
              </h2>

              <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800 space-y-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-4 flex gap-3">
                  <div className="flex-shrink-0">
                    <Check className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300">Platform Managed Integrations</h4>
                    <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
                      Twilio, Vapi, and Email services are managed globally by the platform.
                      You only need to assign a dedicated Twilio number for this business.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Assigned Twilio Phone Number *</label>
                  <input
                    type="tel"
                    value={formData.twilioPhoneNumber}
                    onChange={(e) => handleInputChange('twilioPhoneNumber', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                    placeholder="+1 234 567 8900"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Enter the number purchased in your Master Twilio Account for this agent.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 gap-4 sm:gap-0">
            <button
              onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
              className="flex items-center gap-2 px-6 py-3  text-slate-700 dark:text-slate-300 rounded-xl border-2 border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              <ArrowLeft className="w-5 h-5 text-slate-500 dark:text-slate-400" />
              Previous
            </button>

            {currentStep < 6 ? (
              <button
                onClick={() => setCurrentStep(prev => prev + 1)}
                className="flex items-center gap-2 px-6 py-3 text-slate-900 dark:text-white rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:shadow-lg transition-all"
              >
                Next
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold hover:shadow-lg transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    Create Agent
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
