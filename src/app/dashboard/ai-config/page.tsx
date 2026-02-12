'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Phone, Save, Volume2, Play, Loader2, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react';
import { aiConfigService } from '@/lib/api';

export default function AIConfigPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);

  const [config, setConfig] = useState({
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

  // Fetch AI settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          // Handle different possible field names for ID
          const bizId = business.id || business._id || business.business_id;
          setBusinessId(bizId);

          if (!bizId) {
            console.error('No business ID found in stored info:', business);
            return;
          }

          const response = await aiConfigService.get(bizId);

          // Handle different API response formats
          const data = (response as any)?.data || (response as any)?.ai_settings || response || {};
          console.log('AI Config loaded:', data);

          // Try to extract greetings from different possible structures
          const greetings = data.greetings || data.greeting_messages || {};
          const persona = data.persona || data.voice_settings || {};
          const pronunciation = data.pronunciation || data.pronunciations || {};
          const deptGreetings = data.department_greetings || data.departmentGreetings || {};

          setConfig({
            welcomeGreeting: greetings.welcome || greetings.welcome_greeting || greetings.welcomeGreeting || data.welcome_greeting || '',
            afterHoursGreeting: greetings.after_hours || greetings.afterHours || greetings.after_hours_greeting || data.after_hours_greeting || '',
            holidayGreeting: greetings.holiday || greetings.holiday_greeting || greetings.holidayGreeting || data.holiday_greeting || '',
            tone: persona.tone || data.tone || 'professional',
            pacing: persona.pacing || data.pacing || 'medium',
            formality: persona.formality || data.formality || 'balanced',
            businessNamePronunciation: pronunciation.business_name || pronunciation.businessName || data.business_name_pronunciation || '',
            doctorNamesPronunciation: pronunciation.doctor_names || pronunciation.doctorNames || data.doctor_names_pronunciation || '',
            customTerms: pronunciation.custom_terms || pronunciation.customTerms || data.custom_terms || '',
            departmentGreetings: {
              frontDesk: deptGreetings.front_desk || deptGreetings.frontDesk || '',
              billing: deptGreetings.billing || '',
              appointments: deptGreetings.appointments || '',
            },
          });
        }
      } catch (err) {
        console.error('Failed to load AI settings:', err);
        // Use default values
        setConfig({
          welcomeGreeting: 'Thank you for calling. How may I assist you today?',
          afterHoursGreeting: 'We are currently closed.',
          holidayGreeting: 'Our office is closed for the holiday.',
          tone: 'professional',
          pacing: 'medium',
          formality: 'balanced',
          businessNamePronunciation: '',
          doctorNamesPronunciation: '',
          customTerms: '',
          departmentGreetings: {
            frontDesk: 'Front desk speaking.',
            billing: 'Billing department.',
            appointments: 'Appointment scheduling.',
          },
        });
      } finally {
        setIsLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleChange = (field: string, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleDepartmentChange = (dept: string, value: string) => {
    setConfig(prev => ({
      ...prev,
      departmentGreetings: {
        ...prev.departmentGreetings,
        [dept]: value,
      },
    }));
  };

  const handleSave = async () => {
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
          welcome: config.welcomeGreeting,
          after_hours: config.afterHoursGreeting,
          holiday: config.holidayGreeting,
        },
        persona: {
          tone: config.tone,
          pacing: config.pacing,
          formality: config.formality,
        },
        pronunciation: {
          business_name: config.businessNamePronunciation,
          doctor_names: config.doctorNamesPronunciation,
          custom_terms: config.customTerms,
        },
        department_greetings: {
          front_desk: config.departmentGreetings.frontDesk,
          billing: config.departmentGreetings.billing,
          appointments: config.departmentGreetings.appointments,
        },
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Save Error:', err);
      setError(err.response?.data?.message || 'Failed to save configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleTestGreeting = () => {
    // TODO: Trigger test call with Vapi
    alert('Test greeting functionality coming soon!');
  };

  return (
    <div className="max-w-5xl space-y-6 relative">
      {/* Back Button - Top Left Corner */}
      <button
        onClick={() => router.push('/dashboard')}
        className="absolute -top-12 -left-2 group flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 hover:from-indigo-50 hover:to-blue-50 dark:hover:from-indigo-900/30 dark:hover:to-blue-900/30 border border-slate-200 dark:border-slate-600 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105 z-10"
        title="Back to Dashboard"
      >
        <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">Back</span>
      </button>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-tight">AI Voice Configuration</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base font-medium">Customize your AI secretary's voice, tone, and greetings</p>
        </div>
        {/* <button
          onClick={handleTestGreeting}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-100 text-blue-700 rounded-xl font-semibold hover:bg-blue-200 transition-all whitespace-nowrap"
        >
          <Play className="w-5 h-5" />
          Test Greeting
        </button> */}
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-green-800 font-semibold">Configuration saved successfully!</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Greetings Section */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm">
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-3 uppercase tracking-wider">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
            <Phone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          Greeting Messages
        </h2>

        <div className="space-y-6">
          {/* Welcome Greeting */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Welcome Greeting (Business Hours)
            </label>
            <textarea
              value={config.welcomeGreeting}
              onChange={(e) => handleChange('welcomeGreeting', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
              placeholder="Thank you for calling..."
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">This message plays when patients call during business hours</p>
          </div>

          {/* After Hours Greeting */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              After-Hours Greeting
            </label>
            <textarea
              value={config.afterHoursGreeting}
              onChange={(e) => handleChange('afterHoursGreeting', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
              placeholder="We are currently closed..."
            />
          </div>

          {/* Holiday Greeting */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Holiday Greeting
            </label>
            <textarea
              value={config.holidayGreeting}
              onChange={(e) => handleChange('holidayGreeting', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
              placeholder="Our office is closed for the holiday..."
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">Use [DATE] placeholder for dynamic date insertion</p>
          </div>
        </div>
      </div>

      {/* Voice Persona Section */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm">
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-3 uppercase tracking-wider">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
            <Volume2 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          Voice Persona
        </h2>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Tone */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Tone
            </label>
            <select
              value={config.tone}
              onChange={(e) => handleChange('tone', e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
            >
              <option value="formal">Formal</option>
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="casual">Casual</option>
            </select>
          </div>

          {/* Pacing */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Speaking Pace
            </label>
            <select
              value={config.pacing}
              onChange={(e) => handleChange('pacing', e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
            >
              <option value="slow">Slow</option>
              <option value="medium">Medium</option>
              <option value="fast">Fast</option>
            </select>
          </div>

          {/* Formality */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Formality Level
            </label>
            <select
              value={config.formality}
              onChange={(e) => handleChange('formality', e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
            >
              <option value="veryFormal">Very Formal</option>
              <option value="balanced">Balanced</option>
              <option value="casual">Casual</option>
            </select>
          </div>
        </div>
      </div>

      {/* Pronunciation Guide Section */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm">
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 uppercase tracking-wider">Pronunciation Guide</h2>

        <div className="space-y-6">
          {/* Business Name */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Business Name Pronunciation
            </label>
            <input
              type="text"
              value={config.businessNamePronunciation}
              onChange={(e) => handleChange('businessNamePronunciation', e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
              placeholder="e.g., A-B-C Dental Clinic"
            />
          </div>

          {/* Doctor Names */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Doctor/Staff Names Pronunciation
            </label>
            <textarea
              value={config.doctorNamesPronunciation}
              onChange={(e) => handleChange('doctorNamesPronunciation', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
              placeholder="One per line: Dr. John Doe: Doctor John Doe"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">Format: Name: Pronunciation (one per line)</p>
          </div>

          {/* Custom Terms */}
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Medical/Technical Terms
            </label>
            <textarea
              value={config.customTerms}
              onChange={(e) => handleChange('customTerms', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
              placeholder="term: pronunciation (one per line)"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">Format: term: pronunciation (one per line)</p>
          </div>
        </div>
      </div>

      {/* Department-Specific Greetings */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm">
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 uppercase tracking-wider">Department-Specific Greetings</h2>

        <div className="space-y-6">
          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Front Desk
            </label>
            <textarea
              value={config.departmentGreetings.frontDesk}
              onChange={(e) => handleDepartmentChange('frontDesk', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Billing
            </label>
            <textarea
              value={config.departmentGreetings.billing}
              onChange={(e) => handleDepartmentChange('billing', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
              Appointments
            </label>
            <textarea
              value={config.departmentGreetings.appointments}
              onChange={(e) => handleDepartmentChange('appointments', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end gap-4">
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Configuration
            </>
          )}
        </button>
      </div>
    </div>
  );
}
