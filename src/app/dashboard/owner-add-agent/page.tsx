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

    // Integrations Defaults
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
        // Optional? Or required? Let's check user request. "needed to add field...". Assuming optional but fields exist.
        return true;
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
    <div className="min-h-screen bg-gray-50 p-3 sm:p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Add New Agent & Business</h1>
          <p className="text-sm md:text-base text-gray-600">Create a new agent account with their business configuration</p>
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
                        'bg-white border-gray-300 text-gray-400'
                      }`}>
                      {isCompleted ? <Check className="w-5 h-5 md:w-6 md:h-6" /> : <Icon className="w-5 h-5 md:w-6 md:h-6" />}
                    </div>
                    <p className={`mt-2 text-[10px] md:text-xs font-medium text-center whitespace-nowrap ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
                      {step.title}
                    </p>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-1 mx-1 md:mx-2 rounded ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8">
          {/* Step 1: Agent Details */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">Agent Personal Details</h2>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Full Name *</label>
                <input
                  type="text"
                  value={formData.agentName}
                  onChange={(e) => handleInputChange('agentName', e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  placeholder="Dr. John Smith"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Email *</label>
                  <input
                    type="email"
                    value={formData.agentEmail}
                    onChange={(e) => handleInputChange('agentEmail', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={formData.agentPhone}
                    onChange={(e) => handleInputChange('agentPhone', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="+1 234 567 8900"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Business Details */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Building2 className="w-6 h-6 text-blue-600" />
                Business Information
              </h2>

              <div className="space-y-5">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Business Name *</label>
                    <input
                      type="text"
                      value={formData.businessName}
                      onChange={(e) => handleInputChange('businessName', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="Smith Medical Clinic"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Business Email</label>
                    <input
                      type="email"
                      value={formData.businessEmail}
                      onChange={(e) => handleInputChange('businessEmail', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="contact@clinic.com"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Business Phone *</label>
                    <input
                      type="tel"
                      value={formData.businessPhone}
                      onChange={(e) => handleInputChange('businessPhone', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="+1 234 567 8900"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Website</label>
                    <input
                      type="url"
                      value={formData.businessWebsite}
                      onChange={(e) => handleInputChange('businessWebsite', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="https://example.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Street Address</label>
                  <input
                    type="text"
                    value={formData.businessAddress}
                    onChange={(e) => handleInputChange('businessAddress', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="123 Main St"
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">City</label>
                    <input
                      type="text"
                      value={formData.businessCity}
                      onChange={(e) => handleInputChange('businessCity', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">State</label>
                    <input
                      type="text"
                      value={formData.businessState}
                      onChange={(e) => handleInputChange('businessState', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">ZIP Code</label>
                    <input
                      type="text"
                      value={formData.businessZip}
                      onChange={(e) => handleInputChange('businessZip', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Timezone *</label>
                  <select
                    value={formData.businessTimezone}
                    onChange={(e) => handleInputChange('businessTimezone', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  >
                    {TIMEZONES.map(tz => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: AI Configuration */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Bot className="w-6 h-6 text-blue-600" />
                AI Assistant Configuration
              </h2>

              {/* Warnings / Basic Info */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <h3 className="text-xl font-bold text-gray-900 mb-6">Greeting Messages</h3>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Welcome Greeting *</label>
                    <textarea
                      value={formData.aiWelcomeGreeting}
                      onChange={(e) => handleInputChange('aiWelcomeGreeting', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                      rows={3}
                      placeholder="Thank you for calling..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">After-Hours Greeting *</label>
                    <textarea
                      value={formData.aiAfterHoursMessage}
                      onChange={(e) => handleInputChange('aiAfterHoursMessage', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                      rows={3}
                      placeholder="We are currently closed..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Holiday Greeting</label>
                    <textarea
                      value={formData.aiHolidayGreeting}
                      onChange={(e) => handleInputChange('aiHolidayGreeting', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                      rows={2}
                      placeholder="Our office is closed for the holiday..."
                    />
                  </div>
                </div>
              </div>

              {/* Voice Persona */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <Volume2 className="w-6 h-6 text-purple-600" />
                  Voice Persona
                </h3>

                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Voice *</label>
                      <select
                        value={formData.aiVoiceId}
                        onChange={(e) => handleVoiceChange(e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      >
                        <option value="" disabled>Select a voice...</option>
                        {voices.map(voice => (
                          <option key={voice.id} value={voice.id}>
                            {voice.name} ({voice.gender} · {voice.provider})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Tone</label>
                      <select
                        value={formData.aiTone}
                        onChange={(e) => handleInputChange('aiTone', e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      >
                        <option value="formal">Formal</option>
                        <option value="professional">Professional</option>
                        <option value="friendly">Friendly</option>
                        <option value="casual">Casual</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Speaking Pace</label>
                      <select
                        value={formData.aiPacing}
                        onChange={(e) => handleInputChange('aiPacing', e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      >
                        <option value="slow">Slow</option>
                        <option value="medium">Medium</option>
                        <option value="fast">Fast</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Formality Level</label>
                      <select
                        value={formData.aiFormality}
                        onChange={(e) => handleInputChange('aiFormality', e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      >
                        <option value="veryFormal">Very Formal</option>
                        <option value="balanced">Balanced</option>
                        <option value="casual">Casual</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pronunciation */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <h3 className="text-xl font-bold text-gray-900 mb-6">Pronunciation Guide</h3>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Business Name Pronunciation</label>
                    <input
                      type="text"
                      value={formData.businessNamePronunciation}
                      onChange={(e) => handleInputChange('businessNamePronunciation', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="e.g., A-B-C Dental Clinic"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Doctor/Staff Names Pronunciation</label>
                    <textarea
                      value={formData.doctorNamesPronunciation}
                      onChange={(e) => handleInputChange('doctorNamesPronunciation', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                      placeholder="One per line: Dr. John Doe: Doctor John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Custom Terms</label>
                    <textarea
                      value={formData.customTerms}
                      onChange={(e) => handleInputChange('customTerms', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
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
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-blue-600" />
                  Weekly Business Hours
                </h2>

                <div className="space-y-6">
                  {Object.entries(formData.weeklyHours).map(([day, times]) => (
                    <div key={day} className="border-b border-gray-100 pb-6 last:border-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-3">
                        <div className="min-w-[100px]">
                          <p className="font-bold text-gray-900 capitalize">{day}</p>
                        </div>

                        {times.closed ? (
                          <div className="flex-1">
                            <span className="text-gray-500">Closed</span>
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
                              className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
                            />
                            <span className="text-gray-500 hidden sm:inline">to</span>
                            <input
                              type="time"
                              value={times.close}
                              onChange={(e) => {
                                const newHours = { ...formData.weeklyHours };
                                newHours[day] = { ...times, close: e.target.value };
                                handleInputChange('weeklyHours', newHours);
                              }}
                              className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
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
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                            }`}
                        >
                          {times.closed ? 'Open' : 'Close'}
                        </button>
                      </div>

                      {!times.closed && (
                        <div className="ml-0 sm:ml-[116px] space-y-2 mt-4">
                          <p className="text-sm font-semibold text-gray-700 mb-2">Break Times</p>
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
                                className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                              />
                              <span className="text-sm text-gray-500 hidden sm:inline">to</span>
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
                                className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                              />
                              <button
                                onClick={() => removeBreak(day, index)}
                                className="w-full sm:w-auto px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all"
                              >
                                <Trash2 className="w-4 h-4 mx-auto sm:mx-0" />
                              </button>
                            </div>
                          ))}
                          <button
                            onClick={() => addBreak(day)}
                            className="flex items-center justify-center gap-2 w-full sm:w-auto px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-semibold hover:bg-blue-100 transition-all"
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
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-900">Holidays</h2>
                  <button
                    onClick={addHoliday}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl font-semibold hover:bg-blue-200 transition-all"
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
                        className="px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      />
                      <input
                        type="text"
                        value={holiday.name}
                        onChange={(e) => {
                          const newHolidays = formData.holidays.map(h => h.id === holiday.id ? { ...h, name: e.target.value } : h);
                          handleInputChange('holidays', newHolidays);
                        }}
                        placeholder="Holiday name"
                        className="flex-1 px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      />
                      <button
                        onClick={() => removeHoliday(holiday.id)}
                        className="px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                  {formData.holidays.length === 0 && (
                    <p className="text-gray-500 text-center py-4">No holidays added.</p>
                  )}
                </div>
              </div>

              {/* Buffer Time */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Buffer Time Between Appointments</h2>
                <p className="text-sm text-gray-600 mb-4">Add buffer time between appointments for preparation and cleanup</p>
                <select
                  value={formData.bufferTime}
                  onChange={(e) => handleInputChange('bufferTime', parseInt(e.target.value))}
                  className="w-full max-w-xs px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                >
                  <option value={0}>No buffer</option>
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                </select>
              </div>
            </div>
          )}

          {/* Step 5: Services */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Services Management</h2>
                    <p className="text-gray-600 text-sm">Manage the services your AI secretary can book</p>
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
                  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">
                        {adding ? 'Add New Service' : 'Edit Service'}
                      </h3>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 mb-2">Service Name</label>
                          <input
                            type="text"
                            value={serviceFormData.name}
                            onChange={(e) => setServiceFormData({ ...serviceFormData, name: e.target.value })}
                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                            placeholder="General Checkup"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-900 mb-2">Description</label>
                          <textarea
                            value={serviceFormData.description}
                            onChange={(e) => setServiceFormData({ ...serviceFormData, description: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                            placeholder="Brief description of the service"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-gray-900 mb-2">Duration (min)</label>
                            <select
                              value={serviceFormData.duration}
                              onChange={(e) => setServiceFormData({ ...serviceFormData, duration: parseInt(e.target.value) })}
                              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                            >
                              <option value={15}>15 minutes</option>
                              <option value={30}>30 minutes</option>
                              <option value={45}>45 minutes</option>
                              <option value={60}>1 hour</option>
                              <option value={90}>1.5 hours</option>
                              <option value={120}>2 hours</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-gray-900 mb-2">Price ($)</label>
                            <input
                              type="number"
                              value={serviceFormData.price}
                              onChange={(e) => setServiceFormData({ ...serviceFormData, price: parseFloat(e.target.value) })}
                              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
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
                          className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all"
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
                      className={`bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all border-2 ${!service.active ? 'opacity-60 border-gray-200' : 'border-blue-100'
                        }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-gray-900 mb-1">{service.name}</h3>
                          <p className="text-sm text-gray-600">{service.description}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${service.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                          }`}>
                          {service.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mb-4">
                        <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-semibold">
                          {service.duration} min
                        </div>
                        <div className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-semibold">
                          ${service.price}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditService(service.id)}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl font-semibold hover:bg-blue-100 transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleActiveService(service.id)}
                          className={`flex-1 px-4 py-2 rounded-xl font-semibold transition-all ${service.active
                            ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                            : 'bg-green-50 text-green-700 hover:bg-green-100'
                            }`}
                        >
                          {service.active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDeleteService(service.id)}
                          className="px-4 py-2 bg-red-50 text-red-700 rounded-xl font-semibold hover:bg-red-100 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {formData.services.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-gray-500 mb-4">No services yet. Add your first service to get started!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 6: Integrations */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Check className="w-6 h-6 text-blue-600" />
                Integrations (Twilio, VAPI, SMTP)
              </h2>

              {/* Twilio */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 space-y-6">
                <h3 className="text-xl font-bold text-gray-900">Twilio Configuration</h3>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Account SID</label>
                  <input
                    type="text"
                    value={formData.twilioAccountSid}
                    onChange={(e) => handleInputChange('twilioAccountSid', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="AC..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Auth Token</label>
                  <input
                    type="password"
                    value={formData.twilioAuthToken}
                    onChange={(e) => handleInputChange('twilioAuthToken', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="Twilio Auth Token"
                  />
                </div>
              </div>

              {/* VAPI */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 space-y-6">
                <h3 className="text-xl font-bold text-gray-900">VAPI Configuration</h3>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Private API Key</label>
                  <input
                    type="password"
                    value={formData.vapiApiKey}
                    onChange={(e) => handleInputChange('vapiApiKey', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="VAPI Private API Key"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Assistant ID</label>
                  <input
                    type="text"
                    value={formData.vapiAssistantId}
                    onChange={(e) => handleInputChange('vapiAssistantId', e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="VAPI Assistant ID"
                  />
                </div>
              </div>

              {/* SMTP */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 space-y-6">
                <h3 className="text-xl font-bold text-gray-900">SMTP Configuration</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Host</label>
                    <input
                      type="text"
                      value={formData.smtpHost}
                      onChange={(e) => handleInputChange('smtpHost', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="smtp.gmail.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Port</label>
                    <input
                      type="text"
                      value={formData.smtpPort}
                      onChange={(e) => handleInputChange('smtpPort', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="587"
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">User</label>
                    <input
                      type="text"
                      value={formData.smtpUser}
                      onChange={(e) => handleInputChange('smtpUser', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="email@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Password</label>
                    <input
                      type="password"
                      value={formData.smtpPass}
                      onChange={(e) => handleInputChange('smtpPass', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="App specific password"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.smtpSecure}
                    onChange={(e) => handleInputChange('smtpSecure', e.target.checked)}
                    className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label className="text-gray-900 font-medium">Use Secure Connection (TLS/SSL)</label>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
              disabled={currentStep === 1}
              className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
              Previous
            </button>

            {currentStep < 6 ? (
              <button
                onClick={() => setCurrentStep(prev => prev + 1)}
                disabled={!validateStep(currentStep)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading || !validateStep(currentStep)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold hover:shadow-lg disabled:opacity-50 transition-all disabled:cursor-not-allowed"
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
