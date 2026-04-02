'use client'

import { useState, useEffect } from 'react'
import {
  Mic,
  Sparkles,
  Clock,
  CalendarCheck,
  MessageSquare,
  Settings,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
  UserCheck,
  UserMinus,
  RotateCcw,
  MousePointer2,
  HelpCircle,
  ChevronRight,
  Zap,
  Mail,
  Phone,
  FileText,
} from 'lucide-react'
import { apiClient } from '@/lib/api'
import { cn } from '@/lib/utils'
import { getTemplates, Template } from '@/lib/templateService'

interface AutomationRule {
  rule_id?: string
  trigger_type: string
  channel: 'sms' | 'email' | 'call'
  template_id: string | null
  form_id: string | null
  delay_minutes: number
  is_relative_to_appointment: boolean
  is_active: boolean
  template_name?: string
  form_name?: string
}

interface IntakeForm {
  form_id: string
  name: string
  form_type: string
  is_active: boolean
}

const CHANNELS = [
  { id: 'sms', name: 'SMS', icon: MessageSquare, description: 'Text Messages' },
  { id: 'email', name: 'Email', icon: Mail, description: 'Email Outreach' },
  {
    id: 'call',
    name: 'Voice Call',
    icon: Phone,
    description: 'AI Agent Calls',
  },
]

const TRIGGER_PRESETS = [
  {
    type: 'appointment_booked',
    title: 'New Booking Confirmation',
    description: 'Instant message when a patient schedules an appointment.',
    icon: CalendarCheck,
    color: 'blue',
    defaultDelay: 0,
    isRelative: false,
    allowedFormTypes: ['consent'], // Consent form on booking
  },
  {
    type: 'appointment_reminder',
    title: '24-Hour Reminder',
    description: 'Sent exactly 24 hours before the appointment time.',
    icon: Clock,
    color: 'indigo',
    defaultDelay: 1440,
    isRelative: true,
    allowedFormTypes: ['intake'], // Intake form before visit
  },
  {
    type: 'appointment_reminder',
    title: '15-Minute Alert',
    description: 'A quick nudge right before they need to walk in.',
    icon: Zap,
    color: 'amber',
    defaultDelay: 15,
    isRelative: true,
    allowedFormTypes: [], // No form needed
  },
  {
    type: 'appointment_completed',
    title: 'Post-Visit Thank You',
    description: 'Sent 2 hours after a successful visit.',
    icon: UserCheck,
    color: 'emerald',
    defaultDelay: 120,
    isRelative: false,
    allowedFormTypes: ['feedback', 'survey'], // Feedback after visit
  },
  {
    type: 'appointment_no_show',
    title: 'No-Show Recovery',
    description: 'Helpful message if they missed their slot (30m after start).',
    icon: UserMinus,
    color: 'rose',
    defaultDelay: 0,
    isRelative: false,
    allowedFormTypes: [], // No form needed
  },
  {
    type: 'followup_2day',
    title: '2-Day Health Check',
    description: 'A thoughtful follow-up 48 hours after their visit.',
    icon: RotateCcw,
    color: 'purple',
    defaultDelay: 2880,
    isRelative: false,
    allowedFormTypes: ['feedback', 'survey'], // Survey after 2 days
  },
]

export default function ReceptionistPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [activeChannel, setActiveChannel] = useState<'sms' | 'email' | 'call'>(
    'sms'
  )
  const [rules, setRules] = useState<AutomationRule[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [forms, setForms] = useState<IntakeForm[]>([])
  const [businessId, setBusinessId] = useState<string | null>(null)

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info')
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo)
        const bizId = business.id || business.business_id
        if (bizId) {
          setBusinessId(bizId)
          loadData(bizId, true) // Initial load with spinner
        }
      } catch (e) {
        console.error('Failed to parse business info')
      }
    }
  }, [])

  const loadData = async (bizId: string, showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true)
      const [rulesRes, templatesRes, formsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/automation-rules`),
        getTemplates({ limit: 100 }),
        apiClient.get(`/businesses/${bizId}/forms`),
      ])

      if (rulesRes.data.success) {
        setRules(rulesRes.data.rules)
      }

      const tData =
        templatesRes?.data || templatesRes?.templates || templatesRes || []
      setTemplates(Array.isArray(tData) ? tData : [])

      if (formsRes.data.success) {
        setForms(formsRes.data.data || [])
      }
    } catch (err) {
      console.error('Failed to load receptionist data:', err)
    } finally {
      if (showSpinner) setLoading(false)
    }
  }

  const handleToggleRule = async (
    preset: (typeof TRIGGER_PRESETS)[0],
    existingRule?: AutomationRule
  ) => {
    if (!businessId) return

    const rule_id = existingRule?.rule_id
    const is_active = existingRule ? !existingRule.is_active : true

    // Find a valid template for this specific channel if they don't have one selected yet
    const validTemplatesForChannel = templates.filter(
      (t) => t.channel === activeChannel
    )
    const template_id =
      existingRule?.template_id ||
      (validTemplatesForChannel.length > 0
        ? validTemplatesForChannel[0].id
        : null)

    setSaving(preset.type + preset.defaultDelay)
    try {
      const res = await apiClient.post(
        `/businesses/${businessId}/automation-rules`,
        {
          trigger_type: preset.type,
          channel: activeChannel, // Dynamically use the active tab's channel!
          template_id: template_id,
          delay_minutes: preset.defaultDelay,
          is_relative_to_appointment: preset.isRelative,
          is_active: is_active,
        }
      )

      if (res.data.success) {
        await loadData(businessId, false) // Silent update
      }
    } catch (err) {
      console.error('Save rule error:', err)
    } finally {
      setSaving(null)
    }
  }

  const handleTemplateChange = async (
    preset: (typeof TRIGGER_PRESETS)[0],
    templateId: number | string
  ) => {
    if (!businessId) return

    // Ensure we handle invalid/empty template IDs gracefully
    const finalTemplateId =
      templateId && !isNaN(Number(templateId)) ? Number(templateId) : null

    setSaving(preset.type + preset.defaultDelay)
    try {
      const res = await apiClient.post(
        `/businesses/${businessId}/automation-rules`,
        {
          trigger_type: preset.type,
          channel: activeChannel, // Dynamically use the active tab's channel!
          template_id: finalTemplateId,
          delay_minutes: preset.defaultDelay,
          is_relative_to_appointment: preset.isRelative,
          is_active: true,
        }
      )

      if (res.data.success) {
        await loadData(businessId, false) // Silent update
      }
    } catch (err) {
      console.error('Update template error:', err)
    } finally {
      setSaving(null)
    }
  }

  const handleFormChange = async (
    preset: (typeof TRIGGER_PRESETS)[0],
    formId: string
  ) => {
    if (!businessId) return
    const existingRule = findRule(preset.type, preset.defaultDelay)
    setSaving(preset.type + preset.defaultDelay)
    try {
      await apiClient.post(`/businesses/${businessId}/automation-rules`, {
        trigger_type: preset.type,
        channel: activeChannel,
        template_id: existingRule?.template_id || null,
        form_id: formId === 'none' ? null : formId,
        delay_minutes: preset.defaultDelay,
        is_relative_to_appointment: preset.isRelative,
        is_active: existingRule?.is_active ?? true,
      })
      await loadData(businessId, false)
    } catch (err) {
      console.error('Update form error:', err)
    } finally {
      setSaving(null)
    }
  }

  const findRule = (type: string, delay: number) => {
    return rules.find(
      (r) =>
        r.trigger_type === type &&
        r.delay_minutes === delay &&
        r.channel === activeChannel
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
        <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">
          Awakening Receptionist...
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 md:space-y-12 pb-20 px-4 md:px-0">
      {/* Premium Header Section */}
      <div className="relative overflow-hidden rounded-[2rem] md:rounded-[3rem] bg-slate-950 p-6 md:p-12 text-white shadow-2xl border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row gap-6 md:gap-10 items-center">
          <div className="w-20 h-20 md:w-32 md:h-32 rounded-2xl md:rounded-[2.5rem] bg-gradient-to-br from-blue-600 via-blue-400 to-indigo-600 flex items-center justify-center shadow-lg ring-4 md:ring-8 ring-white/5">
            <Mic className="w-10 h-10 md:w-16 md:h-16 text-white" />
          </div>
          <div className="flex-1 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-3 md:mb-4">
              <Sparkles className="w-2.5 h-2.5" />
              Automation Interface
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-2 md:mb-4 uppercase">
              AI Receptionist
            </h1>
            <p className="text-slate-400 text-sm md:text-lg max-w-2xl font-medium leading-relaxed italic">
              "Train her once, handle everything after." The AI acts
              automatically on every event.
            </p>
          </div>
          <div className="hidden lg:block">
            <div className="flex items-center gap-4 bg-white/5 backdrop-blur-xl p-6 rounded-[2rem] border border-white/10">
              <div className="text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
                  Status
                </p>
                <p className="text-emerald-400 font-bold uppercase">Ready</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
            </div>
          </div>
        </div>

        {/* Abstract Background Elements */}
        <div className="absolute top-[-20%] right-[-10%] w-[300px] md:w-[600px] h-[300px] md:h-[600px] bg-blue-600/10 blur-[100px] rounded-full" />
      </div>

      {/* Global Channel Tabs */}
      <div className="bg-slate-100/50 dark:bg-slate-900/50 p-2 rounded-2xl flex flex-col md:flex-row gap-2 md:w-fit mx-auto shadow-inner border border-slate-200 dark:border-slate-800">
        {CHANNELS.map((channel) => {
          const isActive = activeChannel === channel.id
          return (
            <button
              key={channel.id}
              onClick={() => setActiveChannel(channel.id as any)}
              className={cn(
                'relative flex items-center justify-center gap-3 px-6 py-4 rounded-xl transition-all duration-300 w-full md:w-auto',
                isActive
                  ? 'bg-white dark:bg-slate-950 shadow-md border border-slate-200 dark:border-slate-800'
                  : 'hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 border border-transparent'
              )}
            >
              <channel.icon
                className={cn('w-5 h-5', isActive ? 'text-blue-600' : '')}
              />
              <div className="text-left">
                <p
                  className={cn(
                    'text-xs font-black uppercase tracking-widest',
                    isActive ? 'text-slate-900 dark:text-white' : ''
                  )}
                >
                  {channel.name}
                </p>
                <p className="text-[9px] font-medium opacity-60 italic">
                  {channel.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Main Workflow Timeline */}
      <div className="relative pt-4 md:pt-6">
        {/* Modern Vertical Line */}
        <div className="absolute left-[23px] lg:left-1/2 top-0 bottom-0 w-[2px] bg-gradient-to-b from-blue-500/30 via-indigo-500/20 to-transparent -translate-x-1/2 hidden md:block" />

        <div className="space-y-10 md:space-y-16">
          {TRIGGER_PRESETS.map((preset, index) => {
            const rule = findRule(preset.type, preset.defaultDelay)
            const isActive = rule?.is_active || false
            const isSavingThis = saving === preset.type + preset.defaultDelay

            return (
              <div
                key={index}
                className={cn(
                  'relative flex flex-col lg:flex-row items-center gap-6 md:gap-10 transition-all duration-700',
                  index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'
                )}
              >
                {/* Visual Connector Dot */}
                <div className="hidden lg:flex absolute left-1/2 top-8 w-10 h-10 -translate-x-1/2 rounded-full border-[5px] border-slate-50 dark:border-slate-950 shadow-xl z-20 items-center justify-center bg-white dark:bg-slate-900 overflow-hidden">
                  <div
                    className={cn(
                      'w-3 h-3 rounded-full transition-all duration-700',
                      isActive
                        ? 'bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.8)] scale-125'
                        : 'bg-slate-300 dark:bg-slate-700 scale-75'
                    )}
                  />
                </div>

                {/* Content Card */}
                <div className="w-full lg:w-[46%]">
                  <div
                    className={cn(
                      'bg-white dark:bg-slate-900 rounded-[1.5rem] md:rounded-[2.5rem] p-5 sm:p-6 md:p-10 shadow-2xl border transition-all duration-500',
                      isActive
                        ? 'border-blue-500/30 shadow-blue-500/10 ring-2 ring-blue-500/5'
                        : 'border-slate-200 dark:border-slate-800/80 opacity-60 grayscale-[0.5]'
                    )}
                  >
                    <div className="flex flex-row items-center justify-between gap-3 md:gap-4 mb-6 md:mb-10">
                      <div className="flex items-center gap-3 md:gap-6 flex-1 min-w-0">
                        <div
                          className={cn(
                            'w-10 h-10 md:w-16 md:h-16 shrink-0 rounded-[0.85rem] md:rounded-[1.25rem] flex items-center justify-center transition-all duration-500',
                            isActive
                              ? `bg-blue-600 text-white shadow-lg`
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          )}
                        >
                          <preset.icon className="w-5 h-5 md:w-8 md:h-8" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3
                            className={cn(
                              'text-sm sm:text-base md:text-2xl font-black uppercase tracking-tight mb-1 md:mb-1.5 leading-tight transition-colors truncate',
                              isActive
                                ? 'text-slate-950 dark:text-white'
                                : 'text-slate-500 dark:text-slate-500'
                            )}
                          >
                            {preset.title}
                          </h3>
                          <p className="text-[9px] md:text-sm font-medium text-slate-400 dark:text-slate-500 line-clamp-2 leading-tight">
                            {preset.description}
                          </p>
                        </div>
                      </div>

                      {/* Premium Toggle - High Contrast for very small screens */}
                      <button
                        onClick={() => handleToggleRule(preset, rule)}
                        disabled={isSavingThis}
                        className={cn(
                          'relative w-10 h-5 md:w-14 md:h-7 rounded-full transition-all duration-500 flex items-center shrink-0 p-0.5 md:p-1',
                          isActive
                            ? 'bg-blue-600 shadow-[0_0_15px_rgba(37,99,235,0.4)]'
                            : 'bg-slate-300 dark:bg-slate-700'
                        )}
                      >
                        <div
                          className={cn(
                            'w-4 h-4 md:w-5 md:h-5 rounded-full bg-white shadow-xl transition-all duration-500 transform flex items-center justify-center',
                            isActive
                              ? 'translate-x-5 md:translate-x-7'
                              : 'translate-x-0'
                          )}
                        >
                          {isSavingThis && (
                            <Loader2 className="w-2 h-2 text-blue-600 animate-spin" />
                          )}
                        </div>
                      </button>
                    </div>

                    <div className="space-y-4 md:space-y-6">
                      {/* Message Template Dropdown */}
                      <div className="relative">
                        <label className="text-[9px] md:text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest block mb-2 md:mb-3 ml-1">
                          Message Template
                        </label>
                        <div className="relative group">
                          <select
                            value={rule?.template_id || ''}
                            onChange={(e) =>
                              handleTemplateChange(preset, e.target.value)
                            }
                            disabled={!isActive || isSavingThis}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl md:rounded-2xl px-4 md:px-6 py-3.5 md:py-4.5 text-[10px] md:text-[11px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 appearance-none outline-none transition-all disabled:opacity-30"
                          >
                            <option value="">Select template...</option>
                            {templates
                              .filter((t) => t.channel === activeChannel)
                              .map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                          </select>
                          <ChevronRight className="absolute right-4 md:right-6 top-1/2 -translate-y-1/2 w-3.5 h-3.5 md:w-4 md:h-4 text-slate-400 pointer-events-none rotate-90" />
                        </div>
                      </div>

                      {/* Form Link Dropdown — Only show if this trigger supports forms AND channel is SMS or Email */}
                      {preset.allowedFormTypes.length > 0 &&
                        activeChannel !== 'call' && (
                          <div className="relative">
                            <label className="text-[9px] md:text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest block mb-2 md:mb-3 ml-1 flex items-center gap-1.5">
                              <FileText className="w-3 h-3" />
                              Attach Form{' '}
                              <span className="text-slate-300 dark:text-slate-700 normal-case font-medium">
                                (optional)
                              </span>
                            </label>
                            <div className="relative group">
                              <select
                                value={rule?.form_id || 'none'}
                                onChange={(e) =>
                                  handleFormChange(preset, e.target.value)
                                }
                                disabled={!isActive || isSavingThis}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl md:rounded-2xl px-4 md:px-6 py-3.5 md:py-4.5 text-[10px] md:text-[11px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 appearance-none outline-none transition-all disabled:opacity-30"
                              >
                                <option value="none">None (no form)</option>
                                {forms
                                  .filter(
                                    (f) =>
                                      f.is_active &&
                                      preset.allowedFormTypes.includes(
                                        f.form_type
                                      )
                                  )
                                  .map((f) => (
                                    <option key={f.form_id} value={f.form_id}>
                                      {f.name}
                                    </option>
                                  ))}
                              </select>
                              <ChevronRight className="absolute right-4 md:right-6 top-1/2 -translate-y-1/2 w-3.5 h-3.5 md:w-4 md:h-4 text-slate-400 pointer-events-none rotate-90" />
                            </div>
                            {rule?.form_id && (
                              <p className="mt-2 ml-1 text-[9px] text-emerald-500 font-bold uppercase tracking-wider flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                Form link will be appended to this message
                                automatically
                              </p>
                            )}
                          </div>
                        )}

                      {rule && rule.template_id && (
                        <div className="p-4 md:p-6 rounded-xl md:rounded-3xl bg-slate-50/50 dark:bg-white/[0.02] border border-blue-500/10 dark:border-white/5">
                          <div className="flex items-center gap-2 mb-2 md:mb-3">
                            <Zap className="w-2.5 h-2.5 md:w-3 md:h-3 text-blue-500 fill-current" />
                            <span className="text-[8px] md:text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                              Preview
                            </span>
                          </div>
                          <p className="text-[11px] md:text-[13px] font-medium text-slate-600 dark:text-slate-400 leading-relaxed italic line-clamp-2 md:line-clamp-none">
                            "
                            {templates.find(
                              (t) => t.id === Number(rule.template_id)
                            )?.body || 'Preparing...'}
                            "
                          </p>
                          {rule.form_id && (
                            <p className="mt-2 text-[10px] text-slate-400 italic">
                              + Form link: /f/view/?formId=
                              {rule.form_id.slice(0, 8)}...
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Responsive Label */}
                <div
                  className={cn(
                    'w-full lg:w-[46%] flex flex-row lg:flex-col justify-center items-center lg:items-start gap-3 md:gap-4',
                    isActive ? 'opacity-100' : 'opacity-30'
                  )}
                >
                  <div className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[8px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    Trigger
                  </div>
                  <div className="flex items-center gap-2 md:gap-4">
                    <Clock className="w-4 h-4 md:w-6 md:h-6 text-blue-500/70" />
                    <span className="text-xl md:text-4xl font-black text-slate-900 dark:text-white uppercase tabular-nums tracking-tighter">
                      {preset.defaultDelay === 0
                        ? 'Instant'
                        : preset.defaultDelay >= 1440
                          ? `${Math.floor(preset.defaultDelay / 1440)}D ${preset.isRelative ? 'Before' : 'After'}`
                          : preset.defaultDelay >= 60
                            ? `${Math.floor(preset.defaultDelay / 60)}H ${preset.isRelative ? 'Before' : 'After'}`
                            : `${preset.defaultDelay}M ${preset.isRelative ? 'Before' : 'After'}`}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Compact Footer */}
      {/* <div className="bg-slate-950 rounded-[1.5rem] md:rounded-[3rem] p-6 md:p-12 border border-slate-800/50 shadow-2xl">
        <div className="flex flex-col lg:flex-row items-center gap-6 md:gap-12 text-center lg:text-left">
          <div className="w-16 h-16 md:w-24 md:h-24 rounded-2xl md:rounded-3xl bg-white/5 flex items-center justify-center text-blue-400 ring-1 ring-white/10 shrink-0">
            <HelpCircle className="w-8 h-8 md:w-12 md:h-12" />
          </div>
          <div className="flex-1">
            <h4 className="text-lg md:text-2xl font-black text-white uppercase tracking-tight mb-2 md:mb-3">Autopilot Active</h4>
            <p className="text-slate-400 text-xs md:text-lg font-medium leading-relaxed italic max-w-2xl">
              Your AI Receptionist operates on autopilot. Every toggle enabled above applies instantly to all appointments.
            </p>
          </div>
          <button className="px-8 py-4 md:px-10 md:py-5 bg-white text-slate-950 rounded-xl md:rounded-2xl text-[10px] md:text-[11px] font-black uppercase tracking-widest hover:scale-105 transition-all w-full md:w-auto">
            Documentation
          </button>
        </div>
      </div> */}
    </div>
  )
}
