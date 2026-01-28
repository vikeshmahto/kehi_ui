'use client';

import { useState, useEffect } from 'react';
import { Building2, Mail, Phone, MapPin, Clock, Save, Loader2, CheckCircle, Upload, Volume2, Calendar, Plus, Trash2, Edit2, ChevronRight, ChevronLeft, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { businessService, scheduleService, aiConfigService, servicesService, Service as ApiService } from '@/lib/api';

interface Service {
  id: string;
  name: string;
  description: string;
  duration: number;
  active: boolean;
}

export default function BusinessProfilePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);

  // Step 1: Business Details
  const [profile, setProfile] = useState({
    businessName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    timezone: 'America/New_York',
    website: '',
  });

  // Step 2: AI Configuration
  const [aiConfig, setAiConfig] = useState({
    welcomeGreeting: '',
    afterHoursGreeting: '',
    holidayGreeting: '',
    tone: 'professional',
    pacing: 'medium',
    formality: 'balanced',
    businessNamePronunciation: '',
    doctorNamesPronunciation: '',
    customTerms: '',
    departmentGreetings: {
      frontDesk: '',
      billing: '',
      appointments: '',
    },
  });

  // Step 3: Schedule
  const [schedule, setSchedule] = useState({
    monday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    tuesday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    wednesday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    thursday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    friday: { open: '09:00', close: '17:00', closed: false, breaks: [{ start: '12:00', end: '13:00' }] },
    saturday: { open: '10:00', close: '14:00', closed: false, breaks: [] },
    sunday: { open: '00:00', close: '00:00', closed: true, breaks: [] },
  });
  const [holidays, setHolidays] = useState([
    { id: '1', date: '2026-12-25', name: 'Christmas Day' },
    { id: '2', date: '2026-01-01', name: 'New Year\'s Day' },
  ]);
  const [bufferTime, setBufferTime] = useState(15);

  // Step 4: Services
  const [services, setServices] = useState<Service[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', duration: 30 });
  const [saving, setSaving] = useState(false);

  // Step 5: Integrations
  const [integrations, setIntegrations] = useState({
    twilioAccountSid: '',
    twilioAuthToken: '',
    vapiKey: '',
    vapiAssistantId: '',
    smtpHost: '',
    smtpPort: '587',
    smtpUser: '',
    smtpPass: '',
    smtpSecure: true,
  });

  // Password visibility toggles
  const [showPasswords, setShowPasswords] = useState({
    twilioAuthToken: false,
    vapiKey: false,
    smtpPass: false,
  });

  const steps = [
    { number: 1, title: 'Business Details', icon: Building2 },
    { number: 2, title: 'AI Configuration', icon: Volume2 },
    { number: 3, title: 'Schedule', icon: Calendar },
    { number: 4, title: 'Services', icon: Plus },
    { number: 5, title: 'Integrations', icon: CheckCircle },
  ];

  // Load all data on mount
  useEffect(() => {
    const loadAllData = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;
          setBusinessId(bizId);

          if (!bizId) {
            console.error('No business ID found:', business);
            return;
          }

          // Load Business Profile
          const profileResponse = await businessService.getProfile(bizId);
          const profileData = (profileResponse as any)?.data || (profileResponse as any)?.business || profileResponse || {};

          let address = profileData.address_json || profileData.address || {};
          if (typeof address === 'string') {
            try {
              // Try to parse if it's a JSON string
              const parsed = JSON.parse(address);
              address = typeof parsed === 'object' ? parsed : { street: address };
            } catch (e) {
              // If parse fails, assume it's just the street address string
              address = { street: address };
            }
          }

          setProfile({
            businessName: profileData.name || profileData.business_name || '',
            email: profileData.email || '',
            phone: profileData.phone || profileData.phone_number || '',
            address: address.street || address.street_address || '',
            city: address.city || '',
            state: address.state || '',
            zip: address.zip || address.zip_code || '',
            timezone: profileData.timezone || 'America/Los_Angeles',
            website: profileData.website || '',
          });

          // Load AI Configuration
          try {
            const aiResponse = await aiConfigService.get(bizId);
            const aiData = (aiResponse as any)?.data || (aiResponse as any)?.ai_settings || aiResponse || {};
            const greetings = aiData.greetings || {};
            const persona = aiData.persona || {};
            const pronunciation = aiData.pronunciation || {};
            const deptGreetings = aiData.department_greetings || {};

            setAiConfig({
              welcomeGreeting: greetings.welcome || '',
              afterHoursGreeting: greetings.after_hours || '',
              holidayGreeting: greetings.holiday || '',
              tone: persona.tone || 'professional',
              pacing: persona.pacing || 'medium',
              formality: persona.formality || 'balanced',
              businessNamePronunciation: pronunciation.business_name || '',
              doctorNamesPronunciation: pronunciation.doctor_names || '',
              customTerms: pronunciation.custom_terms || '',
              departmentGreetings: {
                frontDesk: deptGreetings.front_desk || '',
                billing: deptGreetings.billing || '',
                appointments: deptGreetings.appointments || '',
              },
            });

            // Load Integrations
            const smtp = profileData.smtp_config || {};
            setIntegrations({
              twilioAccountSid: profileData.twilio_account_sid || '',
              twilioAuthToken: profileData.twilio_auth_token || '', // Will be decrypted by backend
              vapiKey: profileData.vapi_api_key || '',
              vapiAssistantId: profileData.vapi_assistant_id || '',
              smtpHost: smtp.host || '',
              smtpPort: smtp.port || '587',
              smtpUser: smtp.user || '',
              smtpPass: smtp.pass || '',
              smtpSecure: smtp.secure !== false, // Default true
            });
          } catch (err) {
            console.error('Failed to load AI config:', err);
          }

          // Load Schedule
          try {
            const scheduleResponse = await scheduleService.get(bizId);
            const scheduleData = (scheduleResponse as any)?.data || (scheduleResponse as any)?.schedule || scheduleResponse || {};
            const weeklyHours = scheduleData.weekly_hours || {};
            const holidaysList = scheduleData.holidays || [];
            const settings = scheduleData.settings || {};

            if (Object.keys(weeklyHours).length > 0) {
              const normalizedSchedule = { ...weeklyHours };
              Object.keys(normalizedSchedule).forEach(day => {
                if (!normalizedSchedule[day as keyof typeof schedule].breaks) {
                  (normalizedSchedule[day as keyof typeof schedule] as any).breaks = [];
                }
              });
              setSchedule(normalizedSchedule as any);
            }
            if (Array.isArray(holidaysList) && holidaysList.length > 0) {
              setHolidays(holidaysList);
            }
            if (settings.buffer_time_minutes) {
              setBufferTime(settings.buffer_time_minutes);
            }
          } catch (err) {
            console.error('Failed to load schedule:', err);
          }

          // Load Services
          try {
            const servicesResponse = await servicesService.list(bizId);
            const servicesData = Array.isArray(servicesResponse) ? servicesResponse : ((servicesResponse as any)?.data || (servicesResponse as any)?.services || []);
            if (Array.isArray(servicesData)) {
              setServices(servicesData.map((s: any, idx: number) => ({
                id: s.id || s._id || `temp-${idx}`,
                name: s.name || 'Unnamed Service',
                description: s.description || '',
                duration: s.duration_minutes || s.duration || 30,
                active: s.active !== false,
              })));
            }
          } catch (err) {
            console.error('Failed to load services:', err);
          }
        }
      } catch (err) {
        console.error('Failed to load data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadAllData();
  }, []);

  // Save handlers for each step
  const handleSaveBusinessDetails = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.');
      return;
    }

    setLoading(true);
    setSuccess(false);
    setError(null);

    try {
      const addressData = {
        street: profile.address,
        city: profile.city,
        state: profile.state,
        zip: profile.zip,
      };

      await businessService.updateProfile(businessId, {
        name: profile.businessName,
        email: profile.email,
        phone: profile.phone,
        website: profile.website,
        timezone: profile.timezone,
        address: addressData,
        address_json: addressData,
        ...addressData
      } as any);

      const storedInfo = localStorage.getItem('business_info');
      if (storedInfo) {
        const business = JSON.parse(storedInfo);
        business.name = profile.businessName;
        localStorage.setItem('business_info', JSON.stringify(business));
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Save Error:', err);
      setError(err.response?.data?.message || 'Failed to save profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAIConfig = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await aiConfigService.update(businessId, {
        greetings: {
          welcome: aiConfig.welcomeGreeting,
          after_hours: aiConfig.afterHoursGreeting,
          holiday: aiConfig.holidayGreeting,
        },
        persona: {
          tone: aiConfig.tone,
          pacing: aiConfig.pacing,
          formality: aiConfig.formality,
        },
        pronunciation: {
          business_name: aiConfig.businessNamePronunciation,
          doctor_names: aiConfig.doctorNamesPronunciation,
          custom_terms: aiConfig.customTerms,
        },
        department_greetings: {
          front_desk: aiConfig.departmentGreetings.frontDesk,
          billing: aiConfig.departmentGreetings.billing,
          appointments: aiConfig.departmentGreetings.appointments,
        },
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Save Error:', err);
      setError(err.response?.data?.message || 'Failed to save AI configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSchedule = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.');
      return;
    }

    setLoading(true);
    setSuccess(false);
    setError(null);

    try {
      await scheduleService.update(businessId, {
        weekly_hours: schedule,
        holidays: holidays,
        settings: { buffer_time_minutes: bufferTime }
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Save Error:', err);
      setError(err.response?.data?.message || 'Failed to save schedule.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveIntegrations = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.');
      return;
    }

    setLoading(true);
    setSuccess(false);
    setError(null);

    try {
      await businessService.updateProfile(businessId, {
        twilio_account_sid: integrations.twilioAccountSid,
        twilio_auth_token: integrations.twilioAuthToken,
        vapi_api_key: integrations.vapiKey,
        vapi_assistant_id: integrations.vapiAssistantId,
        smtp_config: {
          host: integrations.smtpHost,
          port: integrations.smtpPort,
          user: integrations.smtpUser,
          pass: integrations.smtpPass,
          secure: integrations.smtpSecure
        }
      } as any);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Save Error:', err);
      setError(err.response?.data?.message || 'Failed to save integrations.');
    } finally {
      setLoading(false);
    }
  };

  // Service handlers
  const handleAddService = async () => {
    if (!businessId) return;
    setSaving(true);

    try {
      const created = await servicesService.create(businessId, {
        name: formData.name,
        description: formData.description,
        duration_minutes: formData.duration,
        active: true,
      });

      const newService: Service = {
        id: created.id,
        name: created.name,
        description: created.description || '',
        duration: created.duration_minutes,
        active: created.active,
      };
      setServices([...services, newService]);
    } catch (err) {
      console.error('Failed to add service:', err);
      const newService: Service = {
        id: Date.now().toString(),
        name: formData.name,
        description: formData.description,
        duration: formData.duration,
        active: true,
      };
      setServices([...services, newService]);
    } finally {
      setFormData({ name: '', description: '', duration: 30 });
      setAdding(false);
      setSaving(false);
    }
  };

  const handleEditService = (id: string) => {
    const service = services.find(s => s.id === id);
    if (service) {
      setFormData({ name: service.name, description: service.description, duration: service.duration });
      setEditing(id);
    }
  };

  const handleSaveEditService = async () => {
    if (!editing) return;
    setSaving(true);

    try {
      await servicesService.update(editing, {
        name: formData.name,
        description: formData.description,
        duration_minutes: formData.duration,
      });

      setServices(services.map(s =>
        s.id === editing
          ? { ...s, name: formData.name, description: formData.description, duration: formData.duration }
          : s
      ));
    } catch (err) {
      console.error('Failed to update service:', err);
      setServices(services.map(s =>
        s.id === editing
          ? { ...s, name: formData.name, description: formData.description, duration: formData.duration }
          : s
      ));
    } finally {
      setEditing(null);
      setFormData({ name: '', description: '', duration: 30 });
      setSaving(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    if (!confirm('Are you sure you want to delete this service?')) return;

    try {
      await servicesService.delete(id);
      setServices(services.filter(s => s.id !== id));
    } catch (err) {
      console.error('Failed to delete service:', err);
      setServices(services.filter(s => s.id !== id));
    }
  };

  const handleToggleActiveService = async (id: string) => {
    const service = services.find(s => s.id === id);
    if (!service) return;

    try {
      await servicesService.update(id, { active: !service.active });
      setServices(services.map(s => s.id === id ? { ...s, active: !s.active } : s));
    } catch (err) {
      console.error('Failed to toggle service:', err);
      setServices(services.map(s => s.id === id ? { ...s, active: !s.active } : s));
    }
  };

  // Schedule helpers
  const addBreak = (day: string) => {
    setSchedule({
      ...schedule,
      [day]: {
        ...schedule[day as keyof typeof schedule],
        breaks: [...schedule[day as keyof typeof schedule].breaks, { start: '12:00', end: '13:00' }],
      },
    });
  };

  const removeBreak = (day: string, index: number) => {
    const daySchedule = schedule[day as keyof typeof schedule];
    setSchedule({
      ...schedule,
      [day]: {
        ...daySchedule,
        breaks: daySchedule.breaks.filter((_, i) => i !== index),
      },
    });
  };

  const addHoliday = () => {
    setHolidays([...holidays, { id: Date.now().toString(), date: '', name: '' }]);
  };

  const removeHoliday = (id: string) => {
    setHolidays(holidays.filter(h => h.id !== id));
  };

  const handleAiConfigChange = (field: string, value: string) => {
    setAiConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleDepartmentChange = (dept: string, value: string) => {
    setAiConfig(prev => ({
      ...prev,
      departmentGreetings: {
        ...prev.departmentGreetings,
        [dept]: value,
      },
    }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Business Profile</h1>
        <p className="text-gray-600">Manage your business information and settings</p>
      </div>

      {/* Step Navigation */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.number;
            const isCompleted = currentStep > step.number;

            return (
              <div key={step.number} className="flex items-center flex-1">
                <button
                  onClick={() => setCurrentStep(step.number)}
                  className={`flex items-center gap-3 transition-all ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-400'
                    }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${isActive
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                      : isCompleted
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-400'
                      }`}
                  >
                    {isCompleted ? <CheckCircle className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                  </div>
                  <div className="hidden md:block text-left">
                    <p className={`text-xs font-semibold ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
                      Step {step.number}
                    </p>
                    <p className={`text-sm font-bold ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-400'}`}>
                      {step.title}
                    </p>
                  </div>
                </button>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-1 mx-4 rounded transition-all ${isCompleted ? 'bg-green-600' : 'bg-gray-200'}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-green-800 font-semibold">Saved successfully!</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Step Content */}
      {currentStep === 1 && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Building2 className="w-6 h-6 text-blue-600" />
              Business Details
            </h2>

            <div className="space-y-5">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Business Name</label>
                  <input
                    type="text"
                    value={profile.businessName}
                    onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-base border-2 border-gray-200 rounded-lg md:rounded-xl focus:border-blue-500 focus:ring-2 md:focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-base border-2 border-gray-200 rounded-lg md:rounded-xl focus:border-blue-500 focus:ring-2 md:focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-base border-2 border-gray-200 rounded-lg md:rounded-xl focus:border-blue-500 focus:ring-2 md:focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Website</label>
                  <input
                    type="url"
                    value={profile.website}
                    onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-base border-2 border-gray-200 rounded-lg md:rounded-xl focus:border-blue-500 focus:ring-2 md:focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Street Address</label>
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-base border-2 border-gray-200 rounded-lg md:rounded-xl focus:border-blue-500 focus:ring-2 md:focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">City</label>
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-base border-2 border-gray-200 rounded-lg md:rounded-xl focus:border-blue-500 focus:ring-2 md:focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">State</label>
                  <input
                    type="text"
                    value={profile.state}
                    onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm md:text-base border-2 border-gray-200 rounded-lg md:rounded-xl focus:border-blue-500 focus:ring-2 md:focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">ZIP Code</label>
                  <input
                    type="text"
                    value={profile.zip}
                    onChange={(e) => setProfile({ ...profile, zip: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Timezone</label>
                <select
                  value={profile.timezone}
                  onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                >
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-between">
            <div></div>
            <div className="flex gap-3">
              <button
                onClick={handleSaveBusinessDetails}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Changes
                  </>
                )}
              </button>
              <button
                onClick={() => setCurrentStep(2)}
                className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <div className="space-y-6">
          {/* Greetings Section */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Phone className="w-6 h-6 text-blue-600" />
              Greeting Messages
            </h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Welcome Greeting (Business Hours)
                </label>
                <textarea
                  value={aiConfig.welcomeGreeting}
                  onChange={(e) => handleAiConfigChange('welcomeGreeting', e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                  placeholder="Thank you for calling..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  After-Hours Greeting
                </label>
                <textarea
                  value={aiConfig.afterHoursGreeting}
                  onChange={(e) => handleAiConfigChange('afterHoursGreeting', e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                  placeholder="We are currently closed..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Holiday Greeting
                </label>
                <textarea
                  value={aiConfig.holidayGreeting}
                  onChange={(e) => handleAiConfigChange('holidayGreeting', e.target.value)}
                  rows={2}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                  placeholder="Our office is closed for the holiday..."
                />
              </div>
            </div>
          </div>

          {/* Voice Persona Section */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Volume2 className="w-6 h-6 text-purple-600" />
              Voice Persona
            </h2>

            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Tone</label>
                <select
                  value={aiConfig.tone}
                  onChange={(e) => handleAiConfigChange('tone', e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                >
                  <option value="formal">Formal</option>
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="casual">Casual</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Speaking Pace</label>
                <select
                  value={aiConfig.pacing}
                  onChange={(e) => handleAiConfigChange('pacing', e.target.value)}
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
                  value={aiConfig.formality}
                  onChange={(e) => handleAiConfigChange('formality', e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                >
                  <option value="veryFormal">Very Formal</option>
                  <option value="balanced">Balanced</option>
                  <option value="casual">Casual</option>
                </select>
              </div>
            </div>
          </div>

          {/* Pronunciation Guide */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Pronunciation Guide</h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Business Name Pronunciation</label>
                <input
                  type="text"
                  value={aiConfig.businessNamePronunciation}
                  onChange={(e) => handleAiConfigChange('businessNamePronunciation', e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  placeholder="e.g., A-B-C Dental Clinic"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Doctor/Staff Names Pronunciation</label>
                <textarea
                  value={aiConfig.doctorNamesPronunciation}
                  onChange={(e) => handleAiConfigChange('doctorNamesPronunciation', e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                  placeholder="One per line: Dr. John Doe: Doctor John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Medical/Technical Terms</label>
                <textarea
                  value={aiConfig.customTerms}
                  onChange={(e) => handleAiConfigChange('customTerms', e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                  placeholder="term: pronunciation (one per line)"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setCurrentStep(1)}
              className="flex items-center gap-2 px-8 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>
            <div className="flex gap-3">
              <button
                onClick={handleSaveAIConfig}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Changes
                  </>
                )}
              </button>
              <button
                onClick={() => setCurrentStep(3)}
                className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <div className="space-y-6">
          {/* Weekly Schedule */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-600" />
              Weekly Business Hours
            </h2>

            <div className="space-y-6">
              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => {
                const times = schedule[day as keyof typeof schedule];
                if (!times) return null;

                return (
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
                            onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, open: e.target.value } })}
                            className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
                          />
                          <span className="text-gray-500 hidden sm:inline">to</span>
                          <input
                            type="time"
                            value={times.close}
                            onChange={(e) => setSchedule({ ...schedule, [day]: { ...times, close: e.target.value } })}
                            className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
                          />
                        </div>
                      )}

                      <button
                        onClick={() => setSchedule({ ...schedule, [day]: { ...times, closed: !times.closed } })}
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
                        {times.breaks?.map((brk: any, index: number) => (
                          <div key={index} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                            <input
                              type="time"
                              value={brk.start}
                              onChange={(e) => {
                                const newBreaks = [...times.breaks];
                                newBreaks[index].start = e.target.value;
                                setSchedule({ ...schedule, [day]: { ...times, breaks: newBreaks } });
                              }}
                              className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                            />
                            <span className="text-sm text-gray-500 hidden sm:inline">to</span>
                            <input
                              type="time"
                              value={brk.end}
                              onChange={(e) => {
                                const newBreaks = [...times.breaks];
                                newBreaks[index].end = e.target.value;
                                setSchedule({ ...schedule, [day]: { ...times, breaks: newBreaks } });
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
                );
              })}
            </div>
          </div>

          {/* Holidays */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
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
              {holidays.map((holiday) => (
                <div key={holiday.id} className="flex items-center gap-4">
                  <input
                    type="date"
                    value={holiday.date}
                    onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, date: e.target.value } : h))}
                    className="px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                  <input
                    type="text"
                    value={holiday.name}
                    onChange={(e) => setHolidays(holidays.map(h => h.id === holiday.id ? { ...h, name: e.target.value } : h))}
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
            </div>
          </div>

          {/* Buffer Time */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Buffer Time Between Appointments</h2>
            <p className="text-sm text-gray-600 mb-4">Add buffer time between appointments for preparation and cleanup</p>
            <select
              value={bufferTime}
              onChange={(e) => setBufferTime(parseInt(e.target.value))}
              className="w-full max-w-xs px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            >
              <option value={0}>No buffer</option>
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
            </select>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setCurrentStep(2)}
              className="flex items-center gap-2 px-8 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>
            <div className="flex gap-3">
              <button
                onClick={handleSaveSchedule}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Changes
                  </>
                )}
              </button>
              <button
                onClick={() => setCurrentStep(4)}
                className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 4 && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-lg">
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
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                        placeholder="General Checkup"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Description</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
                        placeholder="Brief description of the service"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Duration (minutes)</label>
                      <select
                        value={formData.duration}
                        onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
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
                  </div>

                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={() => {
                        setAdding(false);
                        setEditing(null);
                        setFormData({ name: '', description: '', duration: 30 });
                      }}
                      className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={adding ? handleAddService : handleSaveEditService}
                      disabled={!formData.name}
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
              {services.map((service, index) => (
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

            {services.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 mb-4">No services yet. Add your first service to get started!</p>
              </div>
            )}
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setCurrentStep(3)}
              className="flex items-center gap-2 px-8 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>
            <button
              onClick={() => setCurrentStep(5)}
              className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
            >
              Next
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {currentStep === 5 && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-blue-600" />
              Integrations (Twilio, VAPI, SMTP)
            </h2>

            {/* Twilio */}
            <div className="mb-8 border-b border-gray-100 pb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Twilio Configuration</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Account SID</label>
                  <input
                    type="text"
                    value={integrations.twilioAccountSid}
                    onChange={(e) => setIntegrations({ ...integrations, twilioAccountSid: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="AC..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Auth Token</label>
                  <div className="relative">
                    <input
                      type={showPasswords.twilioAuthToken ? "text" : "password"}
                      value={integrations.twilioAuthToken}
                      onChange={(e) => setIntegrations({ ...integrations, twilioAuthToken: e.target.value })}
                      className="w-full px-4 py-3 pr-12 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="Twilio Auth Token"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, twilioAuthToken: !showPasswords.twilioAuthToken })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      {showPasswords.twilioAuthToken ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* VAPI */}
            <div className="mb-8 border-b border-gray-100 pb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-4">VAPI Configuration</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Private API Key</label>
                  <div className="relative">
                    <input
                      type={showPasswords.vapiKey ? "text" : "password"}
                      value={integrations.vapiKey}
                      onChange={(e) => setIntegrations({ ...integrations, vapiKey: e.target.value })}
                      className="w-full px-4 py-3 pr-12 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="VAPI Private API Key"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, vapiKey: !showPasswords.vapiKey })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      {showPasswords.vapiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Assistant ID</label>
                  <input
                    type="text"
                    value={integrations.vapiAssistantId}
                    onChange={(e) => setIntegrations({ ...integrations, vapiAssistantId: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="VAPI Assistant ID"
                  />
                </div>
              </div>
            </div>

            {/* SMTP */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">SMTP Configuration</h3>
              <div className="grid md:grid-cols-2 gap-6 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Host</label>
                  <input
                    type="text"
                    value={integrations.smtpHost}
                    onChange={(e) => setIntegrations({ ...integrations, smtpHost: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="smtp.gmail.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Port</label>
                  <input
                    type="text"
                    value={integrations.smtpPort}
                    onChange={(e) => setIntegrations({ ...integrations, smtpPort: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="587"
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-6 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">User</label>
                  <input
                    type="text"
                    value={integrations.smtpUser}
                    onChange={(e) => setIntegrations({ ...integrations, smtpUser: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.smtpPass ? "text" : "password"}
                      value={integrations.smtpPass}
                      onChange={(e) => setIntegrations({ ...integrations, smtpPass: e.target.value })}
                      className="w-full px-4 py-3 pr-12 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      placeholder="App specific password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, smtpPass: !showPasswords.smtpPass })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      {showPasswords.smtpPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={integrations.smtpSecure}
                  onChange={(e) => setIntegrations({ ...integrations, smtpSecure: e.target.checked })}
                  className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500"
                />
                <label className="text-gray-900 font-medium">Use Secure Connection (TLS/SSL)</label>
              </div>
            </div>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setCurrentStep(4)}
              className="flex items-center gap-2 px-8 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>
            <button
              onClick={handleSaveIntegrations}
              disabled={loading}
              className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
