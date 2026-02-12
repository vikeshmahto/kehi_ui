'use client';

import { useState, useEffect } from 'react';
import {
  Mic, User, Brain, Volume2, Save, Loader2,
  MessageCircle, Sparkles, Sliders, CheckCircle2
} from 'lucide-react';
import { apiClient } from '@/lib/api';

interface AISettings {
  persona: {
    name: string;
    role: string;
    traits: string[];
    speaking_style: string;
    background?: string;
  };
  voice: {
    provider: string;
    voice_id: string;
    stability: number;
    similarity_boost: number;
  };
  model: string;
}

interface Voice {
  id: string;
  name: string;
  provider: string;
  gender?: string;
}

export default function VoicePersonaPage() {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<AISettings | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'persona' | 'voice'>('persona');
  const [availableVoices, setAvailableVoices] = useState<Voice[]>([]);
  const [fetchingVoices, setFetchingVoices] = useState(false);

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadSettings(bizId);
          fetchVoices();
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
  }, []);

  const fetchVoices = async () => {
    try {
      setFetchingVoices(true);
      const res = await apiClient.get('/ai/voices');
      const voices = Array.isArray(res.data) ? res.data.map((v: any) => ({
        id: v.id || v.voiceId || v.voice_id,
        name: v.name,
        provider: v.provider,
        gender: v.gender
      })) : [];
      setAvailableVoices(voices);
    } catch (err) {
      console.error('Fetch voices error:', err);
    } finally {
      setFetchingVoices(false);
    }
  };

  const loadSettings = async (bizId: string) => {
    try {
      const res = await apiClient.get(`/businesses/${bizId}/voice-settings`);
      if (res.data.success) {
        const data = res.data.data || {};

        // Ensure all nested objects exist with defaults
        const safeSettings: AISettings = {
          persona: {
            name: data.persona?.name || '',
            role: data.persona?.role || '',
            traits: Array.isArray(data.persona?.traits) ? data.persona.traits : [],
            speaking_style: data.persona?.speaking_style || '',
            background: data.persona?.background || ''
          },
          voice: {
            provider: data.voice?.provider || '11labs',
            voice_id: data.voice?.voice_id || '',
            stability: data.voice?.stability ?? 0.5,
            similarity_boost: data.voice?.similarity_boost ?? 0.75
          },
          model: data.model || 'gpt-3.5-turbo'
        };

        setSettings(safeSettings);
      }
    } catch (err) {
      console.error('Load settings error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!settings || !businessId) return;
    try {
      setSaving(true);
      await apiClient.patch(`/businesses/${businessId}/voice-settings`, settings);
    } catch (err) {
      console.error('Update error:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
            <Mic className="w-8 h-8 text-indigo-600" />
            Voice & Persona
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg">Define how your AI assistant sounds and interacts with customers</p>
        </div>
        <button
          onClick={handleUpdate}
          disabled={saving}
          className="flex items-center justify-center w-full sm:w-auto gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 dark:shadow-none transition-all disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Save Configuration
        </button>
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('persona')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${activeTab === 'persona' ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
        >
          <User className="w-5 h-5" />
          Assistant Persona
        </button>
        <button
          onClick={() => setActiveTab('voice')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${activeTab === 'voice' ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
        >
          <Volume2 className="w-5 h-5" />
          Voice & Model
        </button>
      </div>

      {settings && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {activeTab === 'persona' ? (
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Brain className="w-6 h-6 text-indigo-500" />
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white">Identity & Background</h2>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Assistant Name</label>
                    <input
                      type="text"
                      value={settings.persona.name}
                      onChange={(e) => setSettings({ ...settings, persona: { ...settings.persona, name: e.target.value } })}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Role/Title</label>
                    <input
                      type="text"
                      value={settings.persona.role}
                      onChange={(e) => setSettings({ ...settings, persona: { ...settings.persona, role: e.target.value } })}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Background Story / Context</label>
                  <textarea
                    value={settings.persona.background}
                    onChange={(e) => setSettings({ ...settings, persona: { ...settings.persona, background: e.target.value } })}
                    rows={4}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                    placeholder="Provide a back story to help the AI understand its identity..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">Personality Traits</label>
                  <div className="flex flex-wrap gap-2">
                    {['professional', 'empathetic', 'cheerful', 'concise', 'persuasive', 'technical', 'friendly'].map(trait => (
                      <button
                        key={trait}
                        onClick={() => {
                          const traits = settings.persona.traits.includes(trait)
                            ? settings.persona.traits.filter(t => t !== trait)
                            : [...settings.persona.traits, trait];
                          setSettings({ ...settings, persona: { ...settings.persona, traits } });
                        }}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${settings.persona.traits.includes(trait)
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                          }`}
                      >
                        {trait.charAt(0).toUpperCase() + trait.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-8">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-6 h-6 text-indigo-500" />
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white">Voice Engineering</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Voice Provider</label>
                      <select
                        value={settings.voice.provider}
                        onChange={(e) => setSettings({ ...settings, voice: { ...settings.voice, provider: e.target.value } })}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                      >
                        <option value="11labs">ElevenLabs (High Quality)</option>
                        <option value="playht">Play.ht</option>
                        <option value="openai">OpenAI (Fast)</option>
                        <option value="deepgram">Deepgram (Ultra Low Latency)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Select Voice</label>
                      <div className="relative">
                        <select
                          value={settings.voice.voice_id}
                          onChange={(e) => {
                            const vId = e.target.value;
                            const voice = availableVoices.find(v => v.id === vId);
                            setSettings({
                              ...settings,
                              voice: {
                                ...settings.voice,
                                voice_id: vId,
                                provider: voice?.provider || settings.voice.provider
                              }
                            });
                          }}
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer"
                        >
                          <option value="">Select a voice...</option>
                          {fetchingVoices ? (
                            <option disabled>Loading voices...</option>
                          ) : (
                            availableVoices.map(voice => (
                              <option key={voice.id} value={voice.id}>
                                {voice.name} ({voice.provider})
                              </option>
                            ))
                          )}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                          <Sliders className="w-4 h-4" />
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {settings.voice.voice_id ? `Selected ID: ${settings.voice.voice_id}` : 'Choose from available voices'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Stability</label>
                        <span className="text-xs font-bold text-indigo-600">{Math.round(settings.voice.stability * 100)}%</span>
                      </div>
                      <div className="bg-white px-3 py-1 rounded-xl border border-slate-200 shadow-sm flex items-center">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={settings.voice.stability * 100}
                          onChange={(e) => setSettings({ ...settings, voice: { ...settings.voice, stability: parseInt(e.target.value) / 100 } })}
                          style={{
                            backgroundImage: `linear-gradient(to right, #4f46e5 ${settings.voice.stability * 100}%, #e2e8f0 ${settings.voice.stability * 100}%)`,
                            backgroundSize: '100% 2px',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat'
                          }}
                          className="w-full h-2 appearance-none bg-transparent cursor-pointer rounded-lg [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-600 hover:[&::-webkit-slider-thumb]:bg-indigo-700 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-indigo-600 [&::-moz-range-thumb]:border-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Similarity Boost</label>
                        <span className="text-xs font-bold text-indigo-600">{Math.round(settings.voice.similarity_boost * 100)}%</span>
                      </div>
                      <div className="bg-white px-3 py-1 rounded-xl border border-slate-200 shadow-sm flex items-center">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={settings.voice.similarity_boost * 100}
                          onChange={(e) => setSettings({ ...settings, voice: { ...settings.voice, similarity_boost: parseInt(e.target.value) / 100 } })}
                          style={{
                            backgroundImage: `linear-gradient(to right, #4f46e5 ${settings.voice.similarity_boost * 100}%, #e2e8f0 ${settings.voice.similarity_boost * 100}%)`,
                            backgroundSize: '100% 2px',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat'
                          }}
                          className="w-full h-2 appearance-none bg-transparent cursor-pointer rounded-lg [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-600 hover:[&::-webkit-slider-thumb]:bg-indigo-700 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-indigo-600 [&::-moz-range-thumb]:border-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-700">
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                    <Sliders className="w-4 h-4" />
                    LLM Model Intelligence
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['gpt-3.5-turbo', 'gpt-4', 'gpt-4o'].map(m => (
                      <button
                        key={m}
                        onClick={() => setSettings({ ...settings, model: m })}
                        className={`p-4 rounded-2xl text-sm font-bold border-2 transition-all ${settings.model === m
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-white'
                          : 'border-slate-100 dark:border-slate-700 text-slate-400 hover:border-slate-200'
                          }`}
                      >
                        {m.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100 dark:shadow-none relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <MessageCircle className="w-6 h-6" />
                  Preview
                </h3>
                <div className="bg-indigo-500/30 rounded-2xl p-6 mb-6">
                  <p className="text-sm italic text-indigo-100 leading-relaxed">
                    "Hi there! This is {settings.persona.name || 'Assistant'}, I'm Calling from {localStorage.getItem('business_name') || 'the office'}. How can I help you today?"
                  </p>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Tone', value: settings.persona.traits.join(', ') || 'Professional' },
                    { label: 'Voice', value: settings.voice.provider === '11labs' ? 'ElevenLabs' : settings.voice.provider },
                    { label: 'IQ', value: settings.model.includes('gpt-4') ? 'High' : 'Standard' }
                  ].map(item => (
                    <div key={item.label} className="flex justify-between items-center text-xs">
                      <span className="text-indigo-200">{item.label}</span>
                      <span className="font-bold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/20 rounded-full -mr-16 -mt-16 blur-3xl" />
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
              <h4 className="font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                Compliance Status
              </h4>
              <ul className="space-y-3">
                {[
                  'TCPA Compliant Scripting',
                  'DNC List Integration Active',
                  'Opt-out Handling Enabled'
                ].map(line => (
                  <li key={line} className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-slate-300" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
