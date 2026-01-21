'use client';

import { useState, useEffect } from 'react';
import { Phone, Save, Volume2, Play, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { aiConfigService } from '@/lib/api';

export default function AIConfigPage() {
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
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">AI Voice Configuration</h1>
          <p className="text-gray-600 text-sm md:text-base">Customize your AI secretary's voice, tone, and greetings</p>
        </div>
        <button
          onClick={handleTestGreeting}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-100 text-blue-700 rounded-xl font-semibold hover:bg-blue-200 transition-all whitespace-nowrap"
        >
          <Play className="w-5 h-5" />
          Test Greeting
        </button>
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
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Phone className="w-6 h-6 text-blue-600" />
          Greeting Messages
        </h2>

        <div className="space-y-6">
          {/* Welcome Greeting */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Welcome Greeting (Business Hours)
            </label>
            <textarea
              value={config.welcomeGreeting}
              onChange={(e) => handleChange('welcomeGreeting', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
              placeholder="Thank you for calling..."
            />
            <p className="text-xs text-gray-500 mt-1">This message plays when patients call during business hours</p>
          </div>

          {/* After Hours Greeting */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              After-Hours Greeting
            </label>
            <textarea
              value={config.afterHoursGreeting}
              onChange={(e) => handleChange('afterHoursGreeting', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
              placeholder="We are currently closed..."
            />
          </div>

          {/* Holiday Greeting */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Holiday Greeting
            </label>
            <textarea
              value={config.holidayGreeting}
              onChange={(e) => handleChange('holidayGreeting', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
              placeholder="Our office is closed for the holiday..."
            />
            <p className="text-xs text-gray-500 mt-1">Use [DATE] placeholder for dynamic date insertion</p>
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
          {/* Tone */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Tone
            </label>
            <select
              value={config.tone}
              onChange={(e) => handleChange('tone', e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            >
              <option value="formal">Formal</option>
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="casual">Casual</option>
            </select>
          </div>

          {/* Pacing */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Speaking Pace
            </label>
            <select
              value={config.pacing}
              onChange={(e) => handleChange('pacing', e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            >
              <option value="slow">Slow</option>
              <option value="medium">Medium</option>
              <option value="fast">Fast</option>
            </select>
          </div>

          {/* Formality */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Formality Level
            </label>
            <select
              value={config.formality}
              onChange={(e) => handleChange('formality', e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            >
              <option value="veryFormal">Very Formal</option>
              <option value="balanced">Balanced</option>
              <option value="casual">Casual</option>
            </select>
          </div>
        </div>
      </div>

      {/* Pronunciation Guide Section */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Pronunciation Guide</h2>

        <div className="space-y-6">
          {/* Business Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Business Name Pronunciation
            </label>
            <input
              type="text"
              value={config.businessNamePronunciation}
              onChange={(e) => handleChange('businessNamePronunciation', e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              placeholder="e.g., A-B-C Dental Clinic"
            />
          </div>

          {/* Doctor Names */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Doctor/Staff Names Pronunciation
            </label>
            <textarea
              value={config.doctorNamesPronunciation}
              onChange={(e) => handleChange('doctorNamesPronunciation', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
              placeholder="One per line: Dr. John Doe: Doctor John Doe"
            />
            <p className="text-xs text-gray-500 mt-1">Format: Name: Pronunciation (one per line)</p>
          </div>

          {/* Custom Terms */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Medical/Technical Terms
            </label>
            <textarea
              value={config.customTerms}
              onChange={(e) => handleChange('customTerms', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
              placeholder="term: pronunciation (one per line)"
            />
            <p className="text-xs text-gray-500 mt-1">Format: term: pronunciation (one per line)</p>
          </div>
        </div>
      </div>

      {/* Department-Specific Greetings */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Department-Specific Greetings</h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Front Desk
            </label>
            <textarea
              value={config.departmentGreetings.frontDesk}
              onChange={(e) => handleDepartmentChange('frontDesk', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Billing
            </label>
            <textarea
              value={config.departmentGreetings.billing}
              onChange={(e) => handleDepartmentChange('billing', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Appointments
            </label>
            <textarea
              value={config.departmentGreetings.appointments}
              onChange={(e) => handleDepartmentChange('appointments', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none"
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
