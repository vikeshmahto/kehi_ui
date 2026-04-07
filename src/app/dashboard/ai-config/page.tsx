'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Phone,
  Save,
  Volume2,
  Play,
  Square,
  Loader2,
  CheckCircle,
  ArrowLeft,
  Mic2,
  Sparkles,
  MessageSquare,
  Megaphone,
} from 'lucide-react'
import { aiConfigService } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'

// Available Voices with Preview Audio for Mobile/Web Compatibility
const AVAILABLE_VOICES = [
  {
    id: 'jennifer',
    name: 'Jennifer',
    provider: 'playht',
    gender: 'female',
    description: 'Professional, Warm',
    previewUrl: '/audio/voice-jennifer.mp3',
  },
  {
    id: 'michael',
    name: 'Michael',
    provider: 'playht',
    gender: 'male',
    description: 'Trustworthy, Clear',
    previewUrl: '/audio/voice-michael.mp3',
  },
  {
    id: 'sarah',
    name: 'Sarah',
    provider: 'playht',
    gender: 'female',
    description: 'Friendly, Energetic',
    previewUrl: '/audio/voice-sarah.mp3',
  },
  {
    id: 'david',
    name: 'David',
    provider: 'playht',
    gender: 'male',
    description: 'Calm, Authoritative',
    previewUrl: '/audio/voice-david.mp3',
  },
]

export default function AIConfigPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [businessId, setBusinessId] = useState<string | null>(null)
  const [isPlayingVoice, setIsPlayingVoice] = useState<string | null>(null)
  const [audioPlayer, setAudioPlayer] = useState<HTMLAudioElement | null>(null)

  const [config, setConfig] = useState({
    welcomeGreeting: '',
    afterHoursGreeting: '',
    holidayGreeting: '',
    tone: 'professional',
    pacing: 'medium',
    formality: 'balanced',
    voiceId: 'jennifer',
    voiceProvider: 'playht',
    businessNamePronunciation: '',
    doctorNamesPronunciation: '',
    customTerms: '',
    departmentGreetings: {
      frontDesk: '',
      billing: '',
      appointments: '',
    },
  })

  // Fetch AI settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info')
        if (storedInfo) {
          const business = JSON.parse(storedInfo)
          const bizId = business.id || business._id || business.business_id
          setBusinessId(bizId)

          if (!bizId) return

          const response = await aiConfigService.get(bizId)
          const data =
            (response as any)?.data ||
            (response as any)?.ai_settings ||
            response ||
            {}

          const greetings = data.greetings || data.greeting_messages || {}
          const persona = data.persona || data.voice_settings || {}
          const voice = data.voice || {}
          const pronunciation = data.pronunciation || data.pronunciations || {}
          const deptGreetings =
            data.department_greetings || data.departmentGreetings || {}

          let loadedVoiceId = voice.voice_id || data.voice_id || 'jennifer'
          // Convert 11labs IDs to simple IDs if needed
          if (loadedVoiceId === 'EXAVITQu4vr4xnSDxMaL')
            loadedVoiceId = 'jennifer'
          if (loadedVoiceId === '21m00Tcm4TlvDq8ikWAM')
            loadedVoiceId = 'michael'
          if (loadedVoiceId === 'AZnzlk1XhxP2963n7uYS') loadedVoiceId = 'sarah'
          if (loadedVoiceId === 't0jbNlBVZ17f02VDIeMI') loadedVoiceId = 'david'

          setConfig({
            welcomeGreeting:
              greetings.welcome ||
              greetings.welcome_greeting ||
              data.welcome_greeting ||
              '',
            afterHoursGreeting:
              greetings.after_hours || data.after_hours_greeting || '',
            holidayGreeting: greetings.holiday || data.holiday_greeting || '',
            tone: persona.tone || data.tone || 'professional',
            pacing: persona.pacing || data.pacing || 'medium',
            formality: persona.formality || data.formality || 'balanced',
            voiceId: loadedVoiceId,
            voiceProvider: '11labs',
            businessNamePronunciation:
              pronunciation.business_name ||
              data.business_name_pronunciation ||
              '',
            doctorNamesPronunciation:
              pronunciation.doctor_names ||
              data.doctor_names_pronunciation ||
              '',
            customTerms:
              pronunciation.custom_terms ||
              pronunciation.customTerms ||
              data.custom_terms ||
              '',
            departmentGreetings: {
              frontDesk:
                deptGreetings.front_desk || deptGreetings.frontDesk || '',
              billing: deptGreetings.billing || '',
              appointments: deptGreetings.appointments || '',
            },
          })
        }
      } catch (err) {
        console.error('Failed to load AI settings:', err)
      } finally {
        setIsLoading(false)
      }
    }
    loadSettings()
  }, [])

  const handleChange = (field: string, value: string) => {
    setConfig((prev) => ({ ...prev, [field]: value }))
  }

  const handleDepartmentChange = (dept: string, value: string) => {
    setConfig((prev) => ({
      ...prev,
      departmentGreetings: {
        ...prev.departmentGreetings,
        [dept]: value,
      },
    }))
  }

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioPlayer) {
        audioPlayer.pause()
        audioPlayer.currentTime = 0
      }
    }
  }, [audioPlayer])

  const handlePlayVoice = (voiceId: string) => {
    // Stop any currently playing audio
    if (audioPlayer) {
      audioPlayer.pause()
      audioPlayer.currentTime = 0
      setAudioPlayer(null)
    }

    // If clicking the same voice, just stop
    if (isPlayingVoice === voiceId) {
      setIsPlayingVoice(null)
      return
    }

    // Find voice data
    const voiceData = AVAILABLE_VOICES.find((v) => v.id === voiceId)
    if (!voiceData) {
      console.error('Voice not found:', voiceId)
      return
    }

    if (!voiceData.previewUrl) {
      console.error('No preview URL for voice:', voiceId)
      showToast('Voice preview not available', 'error')
      return
    }

    setIsPlayingVoice(voiceId)

    // Use HTML5 Audio for both web and mobile (more reliable)
    const audio = new Audio(voiceData.previewUrl)

    audio.onended = () => {
      setIsPlayingVoice(null)
      setAudioPlayer(null)
    }

    audio.onerror = (e) => {
      console.error('Audio playback error:', e)
      showToast('Failed to play voice preview', 'error')
      setIsPlayingVoice(null)
      setAudioPlayer(null)
    }

    audio.play().catch((err) => {
      console.error('Failed to play audio:', err)
      showToast('Failed to play voice preview', 'error')
      setIsPlayingVoice(null)
      setAudioPlayer(null)
    })

    setAudioPlayer(audio)
  }

  const handleSave = async () => {
    if (!businessId) {
      setError('Business ID not found')
      return
    }

    setLoading(true)
    setError(null)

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
        voice: {
          voice_id: config.voiceId,
          provider: config.voiceProvider,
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
      } as any)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError('Failed to save configuration')
    } finally {
      setLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 font-black uppercase text-[10px] tracking-widest">
          Tuning AI Persona...
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 lg:space-y-10 relative px-4 sm:px-6 overflow-x-hidden pb-8">
      {/* Decorative Background Glows */}
      <div className="absolute top-0 right-0 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-blue-600/5 blur-[80px] sm:blur-[120px] rounded-full -z-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[250px] sm:w-[400px] h-[250px] sm:h-[400px] bg-purple-600/5 blur-[60px] sm:blur-[100px] rounded-full -z-10 pointer-events-none" />

      {/* Navigation Header */}
      <div className="flex flex-col space-y-4 sm:space-y-6">
        <button
          onClick={() => router.push('/dashboard')}
          className="w-fit flex items-center gap-2 px-4 py-2.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-500/30 transition-all duration-300 shadow-sm hover:shadow-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-xs sm:text-[10px] font-black uppercase tracking-widest">
            Back to Dashboard
          </span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-[1.25rem] bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Mic2 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                AI Persona
              </h1>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium ml-0 sm:ml-1">
              Configure your assistant's identity, voice, and speaking style.
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-3">
            {success && (
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl animate-in fade-in slide-in-from-right-4">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                  Changes Saved
                </span>
              </div>
            )}
            <button
              onClick={handleSave}
              disabled={loading}
              className="flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl sm:rounded-2xl font-black uppercase text-xs sm:text-sm tracking-widest shadow-xl hover:opacity-90 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
              ) : (
                <Save className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
              Save Config
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:items-start">
        {/* Left Column: Greeting & Voice */}
        <div className="lg:col-span-8 space-y-6 sm:space-y-8">
          {/* Section 1: Voice Persona */}
          <div className="bg-white dark:bg-slate-900/50 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] p-6 sm:p-8 lg:p-10 border border-slate-200 dark:border-slate-800 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/5 blur-3xl -z-10 group-hover:bg-purple-600/10 transition-colors" />

            <div className="flex items-center gap-2.5 sm:gap-3 mb-6 sm:mb-8 lg:mb-10">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-purple-500/10 flex items-center justify-center">
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                Assistant Identity
              </h2>
            </div>

            {/* <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-12">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Tone & Manner</label>
                <select
                  value={config.tone}
                  onChange={(e) => handleChange('tone', e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold uppercase text-xs tracking-widest cursor-pointer"
                >
                  <option value="formal">👔 Formal</option>
                  <option value="professional">💼 Professional</option>
                  <option value="friendly">👋 Friendly</option>
                  <option value="casual">☕ Casual</option>
                  <option value="empathetic">❤️ Empathetic</option>
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Speaking Pacing</label>
                <select
                  value={config.pacing}
                  onChange={(e) => handleChange('pacing', e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold uppercase text-xs tracking-widest cursor-pointer"
                >
                  <option value="slow">🐢 Slow & Careful</option>
                  <option value="medium">⚖️ Balanced</option>
                  <option value="fast">⚡ Fast & Energetic</option>
                </select>
              </div>
            </div> */}

            <div className="space-y-6">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">
                Voice Selection
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {AVAILABLE_VOICES.map((voice) => (
                  <div
                    key={voice.id}
                    onClick={() => handleChange('voiceId', voice.id)}
                    className={`group relative p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl border-2 transition-all duration-300 cursor-pointer overflow-hidden ${
                      config.voiceId === voice.id
                        ? 'border-blue-500 bg-blue-500/5 dark:bg-blue-500/10 ring-4 ring-blue-500/5 shadow-lg'
                        : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {config.voiceId === voice.id && (
                      <div className="absolute top-0 right-0 p-3">
                        <CheckCircle className="w-4 h-4 text-blue-500" />
                      </div>
                    )}

                    <div className="flex items-center justify-between mb-4">
                      <div className="space-y-1">
                        <span
                          className={`font-black uppercase tracking-tight text-sm ${
                            config.voiceId === voice.id
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {voice.name}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                              voice.gender === 'female'
                                ? 'bg-pink-100 dark:bg-pink-900/20 text-pink-600'
                                : 'bg-blue-100 dark:bg-blue-900/20 text-blue-600'
                            }`}
                          >
                            {voice.gender}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handlePlayVoice(voice.id)
                        }}
                        className={`p-2.5 rounded-xl transition-all ${
                          isPlayingVoice === voice.id
                            ? 'bg-blue-600 text-white animate-pulse'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-blue-600 hover:text-white'
                        }`}
                      >
                        {isPlayingVoice === voice.id ? (
                          <Square className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed italic line-clamp-1">
                      {voice.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Greetings */}
          <div className="bg-white dark:bg-slate-900/50 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] p-6 sm:p-8 lg:p-10 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 sm:space-y-8 lg:space-y-10 group">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                Greeting Messages
              </h2>
            </div>

            <div className="space-y-8">
              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                    Business Hours Welcome
                  </label>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    {config.welcomeGreeting.length} / 500
                  </span>
                </div>
                <div className="relative group/field">
                  <textarea
                    value={config.welcomeGreeting}
                    onChange={(e) =>
                      handleChange('welcomeGreeting', e.target.value)
                    }
                    rows={4}
                    className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700/50 rounded-3xl focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all dark:text-white text-sm font-medium leading-relaxed placeholder:italic shadow-inner"
                    placeholder="E.g. Hi there! Thanks for calling [Business Name], how can I help you today?"
                  />
                  <div className="absolute right-4 bottom-4 opacity-0 group-hover/field:opacity-100 transition-opacity">
                    <Sparkles className="w-4 h-4 text-blue-500/40" />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                    After Hours Message
                  </label>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    {config.afterHoursGreeting.length} / 300
                  </span>
                </div>
                <textarea
                  value={config.afterHoursGreeting}
                  onChange={(e) =>
                    handleChange('afterHoursGreeting', e.target.value)
                  }
                  rows={3}
                  className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700/50 rounded-3xl focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all dark:text-white text-sm font-medium leading-relaxed placeholder:italic shadow-inner"
                  placeholder="E.g. We're currently closed, but please leave a message..."
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                    Holiday Greeting
                  </label>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    {config.holidayGreeting.length} / 300
                  </span>
                </div>
                <textarea
                  value={config.holidayGreeting}
                  onChange={(e) =>
                    handleChange('holidayGreeting', e.target.value)
                  }
                  rows={2}
                  className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700/50 rounded-3xl focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all dark:text-white text-sm font-medium leading-relaxed placeholder:italic shadow-inner"
                  placeholder="E.g. Our office is closed for the holiday..."
                />
              </div>

              {/* Department-Specific Greetings */}
              {/* <div className="pt-6 border-t border-slate-200 dark:border-slate-800/50">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Department-Specific
                </h3>
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Front Desk</label>
                    <textarea
                      value={config.departmentGreetings.frontDesk}
                      onChange={(e) => handleDepartmentChange('frontDesk', e.target.value)}
                      rows={2}
                      className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700/50 rounded-2xl focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all dark:text-white text-sm font-medium resize-none shadow-inner"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Billing</label>
                    <textarea
                      value={config.departmentGreetings.billing}
                      onChange={(e) => handleDepartmentChange('billing', e.target.value)}
                      rows={2}
                      className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700/50 rounded-2xl focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all dark:text-white text-sm font-medium resize-none shadow-inner"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Appointments</label>
                    <textarea
                      value={config.departmentGreetings.appointments}
                      onChange={(e) => handleDepartmentChange('appointments', e.target.value)}
                      rows={2}
                      className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700/50 rounded-2xl focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-all dark:text-white text-sm font-medium resize-none shadow-inner"
                    />
                  </div>
                </div>
              </div> */}
            </div>
          </div>
        </div>

        {/* Right Column: Pronunciations & Tips */}
        <div className="lg:col-span-4 space-y-6 sm:space-y-8 lg:sticky lg:top-8">
          {/* Pronunciation Guide */}
          <div className="bg-white dark:bg-slate-900/50 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6 sm:space-y-8">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-orange-500/10 flex items-center justify-center">
                <Megaphone className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                Acoustics
              </h2>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">
                  Business Name Phonic
                </label>
                <input
                  type="text"
                  value={config.businessNamePronunciation}
                  onChange={(e) =>
                    handleChange('businessNamePronunciation', e.target.value)
                  }
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none transition-all dark:text-white font-bold placeholder:font-medium text-sm placeholder:italic"
                  placeholder="E.g., A-B-C Dental"
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">
                  Staff Phonics
                </label>
                <textarea
                  value={config.doctorNamesPronunciation}
                  onChange={(e) =>
                    handleChange('doctorNamesPronunciation', e.target.value)
                  }
                  rows={3}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none transition-all dark:text-white font-medium text-sm resize-none"
                  placeholder="Dr. John: Doctor John&#10;Dr. Sarah: Doctor Sarah"
                />
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest pl-1 leading-relaxed italic">
                  Help the AI pronounce difficult names by spelling them
                  phonetically.
                </p>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">
                  Medical/Technical Terms
                </label>
                <textarea
                  value={config.customTerms}
                  onChange={(e) => handleChange('customTerms', e.target.value)}
                  rows={3}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none transition-all dark:text-white font-medium text-sm resize-none"
                  placeholder="hypertension: high-per-TEN-shun&#10;orthodontics: or-tho-DON-ticks"
                />
              </div>
            </div>
          </div>

          {/* Pro Tips / Stats */}
          {/* <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2.5rem] p-8 text-white shadow-xl shadow-blue-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Sparkles className="w-24 h-24" />
            </div>
            <h3 className="text-lg font-black uppercase tracking-tight mb-4 leading-tight">
              Pro Config Tip
            </h3>
            <p className="text-xs font-medium text-blue-50/80 leading-relaxed mb-6 italic">
              "Friendly" tone works best for clinics, while "Professional" is
              ideal for law firms. Test your greetings often to ensure the
              perfect patient experience!
            </p>
            <div className="pt-6 border-t border-white/10 flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-60">
                  Status
                </p>
                <p className="text-sm font-black uppercase">Optimized ✅</p>
              </div>
              <button className="text-[10px] font-black uppercase tracking-[0.2em] bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl transition-all">
                Preview Voice
              </button>
            </div>
          </div> */}
        </div>
      </div>

      {/* Mobile Save Button - Integrated in UI */}
      <div className="lg:hidden mt-8">
        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full group flex items-center justify-center gap-3 px-6 py-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 dark:from-white dark:to-slate-50 text-white dark:text-slate-900 shadow-xl hover:shadow-2xl active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed border-2 border-slate-700 dark:border-slate-200"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="font-black uppercase text-sm tracking-widest">
                Saving...
              </span>
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              <span className="font-black uppercase text-sm tracking-widest">
                Save Config
              </span>
            </>
          )}
        </button>
      </div>

      {/* Global Toast for Success */}
      {success && (
        <div className="fixed z-[100] sm:hidden animate-in fade-in slide-in-from-top-4" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 1.5rem)', right: 'calc(env(safe-area-inset-right, 0px) + 1.5rem)' }}>
          <div className="flex items-center gap-2 px-6 py-4 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-2xl">
            <CheckCircle className="w-5 h-5" />
            Saved!
          </div>
        </div>
      )}
    </div>
  )
}
