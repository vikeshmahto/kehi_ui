'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Clock,
  Save,
  Loader2,
  CheckCircle,
  Upload,
  Volume2,
  Calendar,
  Plus,
  Trash2,
  Edit2,
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  Eye,
  EyeOff,
  Globe,
  X,
  Lock,
} from 'lucide-react'
import {
  businessService,
  scheduleService,
  aiConfigService,
  servicesService,
  Service as ApiService,
} from '@/lib/api'

interface Service {
  id: string
  name: string
  description: string
  duration: number
  active: boolean
}

const INDUSTRIES = [
  'Home Services',
  'Healthcare',
  'Legal',
  'Fitness',
  'Hospitality',
  'Retail',
  'Automotive',
  'Education',
  'Beauty & Personal Care',
  'Professional Services',
  // 'Other',
]

export default function BusinessProfilePage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [businessId, setBusinessId] = useState<string | null>(null)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [originalIndustry, setOriginalIndustry] = useState<string>('')
  const [postReset, setPostReset] = useState(false)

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
    industryType: '',
  })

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
  })

  // Step 3: Schedule
  const [schedule, setSchedule] = useState({
    monday: {
      open: '09:00',
      close: '17:00',
      closed: false,
      breaks: [{ start: '12:00', end: '13:00' }],
    },
    tuesday: {
      open: '09:00',
      close: '17:00',
      closed: false,
      breaks: [{ start: '12:00', end: '13:00' }],
    },
    wednesday: {
      open: '09:00',
      close: '17:00',
      closed: false,
      breaks: [{ start: '12:00', end: '13:00' }],
    },
    thursday: {
      open: '09:00',
      close: '17:00',
      closed: false,
      breaks: [{ start: '12:00', end: '13:00' }],
    },
    friday: {
      open: '09:00',
      close: '17:00',
      closed: false,
      breaks: [{ start: '12:00', end: '13:00' }],
    },
    saturday: { open: '10:00', close: '14:00', closed: false, breaks: [] },
    sunday: { open: '00:00', close: '00:00', closed: true, breaks: [] },
  })
  const [holidays, setHolidays] = useState([
    { id: '1', date: '2026-12-25', name: 'Christmas Day' },
    { id: '2', date: '2026-01-01', name: "New Year's Day" },
  ])
  const [bufferTime, setBufferTime] = useState(15)

  // Step 4: Services
  const [services, setServices] = useState<Service[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: 30,
  })
  const [saving, setSaving] = useState(false)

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
  })

  // Password visibility toggles
  const [showPasswords, setShowPasswords] = useState({
    twilioAuthToken: false,
    vapiKey: false,
    smtpPass: false,
  })

  const steps = [
    { number: 1, title: 'Business Details', icon: Building2 },
    { number: 2, title: 'AI Configuration', icon: Volume2 },
    { number: 3, title: 'Schedule', icon: Calendar },
    { number: 4, title: 'Services', icon: Plus },
  ]

  const filteredSteps = steps

  // Load all data on mount
  // Detect post-reset flag from master-reset page
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      localStorage.getItem('post_reset') === 'true'
    ) {
      setPostReset(true)
    }
  }, [])

  useEffect(() => {
    const role = localStorage.getItem('user_role')
    setUserRole(role)

    const loadAllData = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info')
        if (storedInfo) {
          const business = JSON.parse(storedInfo)
          const bizId = business.id || business._id || business.business_id
          setBusinessId(bizId)

          if (!bizId) {
            console.error('No business ID found:', business)
            return
          }

          // Load Business Profile
          const profileResponse = await businessService.getProfile(bizId)
          const profileData =
            (profileResponse as any)?.data ||
            (profileResponse as any)?.business ||
            profileResponse ||
            {}

          let address = profileData.address_json || profileData.address || {}
          if (typeof address === 'string') {
            try {
              // Try to parse if it's a JSON string
              const parsed = JSON.parse(address)
              address =
                typeof parsed === 'object' ? parsed : { street: address }
            } catch (e) {
              // If parse fails, assume it's just the street address string
              address = { street: address }
            }
          }

          setProfile((prev) => {
            // Helper to convert industry from database format to display format
            const normalizeIndustry = (industry: string) => {
              if (!industry) return ''
              // Match against INDUSTRIES array case-insensitively
              const match = INDUSTRIES.find(
                (ind) => ind.toLowerCase() === industry.toLowerCase()
              )
              return match || industry
            }

            const loaded = {
              businessName: profileData.name || profileData.business_name || '',
              email: profileData.email || '',
              phone: profileData.phone || profileData.phone_number || '',
              address: address.street || address.street_address || '',
              city: address.city || '',
              state: address.state || '',
              zip: address.zip || address.zip_code || '',
              timezone: profileData.timezone || 'America/Los_Angeles',
              website: profileData.website || '',
              industryType: normalizeIndustry(profileData.industry || ''),
            }

            // Post-reset: clear everything except the protected fields
            if (localStorage.getItem('post_reset') === 'true') {
              return {
                businessName: '',
                email: loaded.email, // protected
                phone: loaded.phone, // protected
                address: '',
                city: '',
                state: '',
                zip: '',
                timezone: 'America/New_York',
                website: '',
                industryType: '',
              }
            }
            return loaded
          })

          // Set original industry with same normalization
          const normalizeIndustry = (industry: string) => {
            if (!industry) return ''
            const match = INDUSTRIES.find(
              (ind) => ind.toLowerCase() === industry.toLowerCase()
            )
            return match || industry
          }

          setOriginalIndustry(
            localStorage.getItem('post_reset') === 'true'
              ? ''
              : normalizeIndustry(profileData.industry || '')
          )

          // Load AI Configuration
          try {
            const aiResponse = await aiConfigService.get(bizId)
            const aiData =
              (aiResponse as any)?.data ||
              (aiResponse as any)?.ai_settings ||
              aiResponse ||
              {}
            const greetings = aiData.greetings || {}
            const persona = aiData.persona || {}
            const pronunciation = aiData.pronunciation || {}
            const deptGreetings = aiData.department_greetings || {}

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
            })

            // Load Integrations
            const smtp = profileData.smtp_config || {}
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
            })
          } catch (err) {
            console.error('Failed to load AI config:', err)
          }

          // Load Schedule
          try {
            const scheduleResponse = await scheduleService.get(bizId)
            const scheduleData =
              (scheduleResponse as any)?.data ||
              (scheduleResponse as any)?.schedule ||
              scheduleResponse ||
              {}
            const weeklyHours = scheduleData.weekly_hours || {}
            const holidaysList = scheduleData.holidays || []
            const settings = scheduleData.settings || {}

            if (Object.keys(weeklyHours).length > 0) {
              const normalizedSchedule = { ...weeklyHours }
              Object.keys(normalizedSchedule).forEach((day) => {
                if (!normalizedSchedule[day as keyof typeof schedule].breaks) {
                  ;(
                    normalizedSchedule[day as keyof typeof schedule] as any
                  ).breaks = []
                }
              })
              setSchedule(normalizedSchedule as any)
            }
            if (Array.isArray(holidaysList) && holidaysList.length > 0) {
              setHolidays(holidaysList)
            }
            if (settings.buffer_time_minutes) {
              setBufferTime(settings.buffer_time_minutes)
            }
          } catch (err) {
            console.error('Failed to load schedule:', err)
          }

          // Load Services
          try {
            const servicesResponse = await servicesService.list(bizId)
            const servicesData = Array.isArray(servicesResponse)
              ? servicesResponse
              : (servicesResponse as any)?.data ||
                (servicesResponse as any)?.services ||
                []
            if (Array.isArray(servicesData)) {
              setServices(
                servicesData.map((s: any, idx: number) => ({
                  id: s.service_id || s.id || s._id || `temp-${idx}`,
                  name: s.name || 'Unnamed Service',
                  description: s.description || '',
                  duration: s.duration_minutes || s.duration || 30,
                  active: s.active !== false,
                }))
              )
            }
          } catch (err) {
            console.error('Failed to load services:', err)
          }
        }
      } catch (err) {
        console.error('Failed to load data:', err)
      } finally {
        setIsLoading(false)
      }
    }
    loadAllData()
  }, [])

  // Save handlers for each step
  // Validation function for Step 1: Business Details
  const validateBusinessDetails = () => {
    const validationErrors: string[] = []

    if (!profile.businessName?.trim()) {
      validationErrors.push('Business name is required')
    }

    if (!profile.email?.trim()) {
      validationErrors.push('Email is required')
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
      validationErrors.push('Email format is invalid')
    }

    if (!profile.phone?.trim()) {
      validationErrors.push('Phone number is required')
    } else if (
      !/^[\d\s\+\-\(\)]+$/.test(profile.phone) ||
      profile.phone.replace(/\D/g, '').length < 10
    ) {
      validationErrors.push('Phone number must be at least 10 digits')
    }

    if (!profile.address?.trim()) {
      validationErrors.push('Street address is required')
    }

    if (!profile.city?.trim()) {
      validationErrors.push('City is required')
    }

    if (!profile.state?.trim()) {
      validationErrors.push('State is required')
    }

    // if (!profile.zip?.trim()) {
    //   validationErrors.push('ZIP code is required')
    // } else if (!/^\d{5}(-\d{4})?$/.test(profile.zip.trim())) {
    //   validationErrors.push(
    //     'ZIP code must be 5 digits (e.g., 12345 or 12345-6789)'
    //   )
    // }

    if (!profile.timezone?.trim()) {
      validationErrors.push('Timezone is required')
    }

    if (profile.website?.trim() && !/^https?:\/\/.+/.test(profile.website)) {
      validationErrors.push('Website must start with http:// or https://')
    }

    if (validationErrors.length > 0) {
      setError(validationErrors.join('. '))
      return false
    }

    setError(null)
    return true
  }

  const handleSaveBusinessDetails = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.')
      return
    }

    // ✅ VALIDATION
    const validationErrors: string[] = []

    if (!profile.businessName?.trim()) {
      validationErrors.push('Business name is required')
    }

    if (!profile.email?.trim()) {
      validationErrors.push('Email is required')
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
      validationErrors.push('Email format is invalid')
    }

    if (!profile.phone?.trim()) {
      validationErrors.push('Phone number is required')
    } else if (
      !/^[\d\s\+\-\(\)]+$/.test(profile.phone) ||
      profile.phone.replace(/\D/g, '').length < 10
    ) {
      validationErrors.push('Phone number must be at least 10 digits')
    }

    if (!profile.address?.trim()) {
      validationErrors.push('Street address is required')
    }

    if (!profile.city?.trim()) {
      validationErrors.push('City is required')
    }

    if (!profile.state?.trim()) {
      validationErrors.push('State is required')
    }

    // if (!profile.zip?.trim()) {
    //   validationErrors.push('ZIP code is required')
    // } else if (!/^\d{5}(-\d{4})?$/.test(profile.zip.trim())) {
    //   validationErrors.push(
    //     'ZIP code must be 5 digits (e.g., 12345 or 12345-6789)'
    //   )
    // }

    if (!profile.timezone?.trim()) {
      validationErrors.push('Timezone is required')
    }

    if (profile.website?.trim() && !/^https?:\/\/.+/.test(profile.website)) {
      validationErrors.push('Website must start with http:// or https://')
    }

    if (validationErrors.length > 0) {
      setError(validationErrors.join('. '))
      return
    }

    setLoading(true)
    setSuccess(false)
    setError(null)

    // Warning for industry change
    if (profile.industryType !== originalIndustry && originalIndustry !== '') {
      const confirmed = window.confirm(
        'WARNING: Changing your industry will reset the AI receptionist and regenerate workflows and automations. Are you sure you want to proceed?'
      )
      if (!confirmed) {
        setLoading(false)
        return
      }
    }

    try {
      const addressData = {
        street: profile.address,
        city: profile.city,
        state: profile.state,
        zip: profile.zip,
      }

      await businessService.updateProfile(businessId, {
        name: profile.businessName,
        email: profile.email,
        phone: profile.phone,
        website: profile.website,
        timezone: profile.timezone,
        address: addressData,
        address_json: addressData,
        industry: profile.industryType,
        ...addressData,
      } as any)

      const storedInfo = localStorage.getItem('business_info')
      if (storedInfo) {
        const business = JSON.parse(storedInfo)
        business.name = profile.businessName
        // Clear the setup_required flag so the dashboard layout stops redirecting
        business.setup_required = false
        localStorage.setItem('business_info', JSON.stringify(business))
      }

      // Clear post-reset lock (both localStorage flags) so navigation is fully unlocked
      localStorage.removeItem('post_reset')
      setPostReset(false)

      setSuccess(true)

      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      console.error('Save Error:', err)
      setError(err.response?.data?.message || 'Failed to save profile.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveAIConfig = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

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
      })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      console.error('Save Error:', err)
      setError(err.response?.data?.message || 'Failed to save AI configuration')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSchedule = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.')
      return
    }

    setLoading(true)
    setSuccess(false)
    setError(null)

    try {
      await scheduleService.update(businessId, {
        weekly_hours: schedule,
        holidays: holidays,
        settings: { buffer_time_minutes: bufferTime },
      })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      console.error('Save Error:', err)
      setError(err.response?.data?.message || 'Failed to save schedule.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveIntegrations = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.')
      return
    }

    setLoading(true)
    setSuccess(false)
    setError(null)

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
          secure: integrations.smtpSecure,
        },
      } as any)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      console.error('Save Error:', err)
      setError(err.response?.data?.message || 'Failed to save integrations.')
    } finally {
      setLoading(false)
    }
  }

  // Auto-Populate Handler
  const [autoPopulateUrl, setAutoPopulateUrl] = useState('')
  const [scraping, setScraping] = useState(false)

  const handleAutoPopulate = async () => {
    if (!businessId) return
    if (!autoPopulateUrl) {
      setError('Please enter a website URL')
      return
    }

    setScraping(true)
    setError(null)
    setSuccess(false)

    try {
      const result = await businessService.autoPopulate(
        businessId,
        autoPopulateUrl
      )
      if (result.success) {
        // Update local state with scraped data
        const biz = result.business as any

        let address = biz.address_json || biz.address || {}
        if (typeof address === 'string') {
          try {
            address = JSON.parse(address)
          } catch (e) {
            address = { street: address }
          }
        }

        setProfile((prev) => ({
          ...prev,
          // Only overwrite if we got data back, though scraping service usually fills gaps
          website: biz.website_url || autoPopulateUrl,
          // We can also potentially fill phone/email if scraped
          phone: result.scraped_data.detected_phones?.[0] || prev.phone,
          email: result.scraped_data.detected_emails?.[0] || prev.email,
        }))

        setSuccess(true) // Show success message
        // Don't auto-save immediately? The user should review.
        // Although the backend ALREADY saved it to DB.
        // So we just reflect it here.
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (err: any) {
      console.error('Auto-Populate Failed:', err)
      setError(err.response?.data?.error || 'Failed to scrape website')
    } finally {
      setScraping(false)
    }
  }

  // Service handlers
  const handleAddService = async () => {
    if (!businessId) return
    setSaving(true)

    try {
      const created = await servicesService.create(businessId, {
        name: formData.name,
        description: formData.description,
        duration_minutes: formData.duration,
        active: true,
      })

      const newService: Service = {
        id: created.service_id || created.id,
        name: created.name,
        description: created.description || '',
        duration: created.duration_minutes,
        active: created.active,
      }
      setServices([...services, newService])
    } catch (err) {
      console.error('Failed to add service:', err)
      const newService: Service = {
        id: Date.now().toString(),
        name: formData.name,
        description: formData.description,
        duration: formData.duration,
        active: true,
      }
      setServices([...services, newService])
    } finally {
      setFormData({ name: '', description: '', duration: 30 })
      setAdding(false)
      setSaving(false)
    }
  }

  const handleEditService = (id: string) => {
    const service = services.find((s) => s.id === id)
    if (service) {
      setFormData({
        name: service.name,
        description: service.description,
        duration: service.duration,
      })
      setEditing(id)
    }
  }

  const handleSaveEditService = async () => {
    if (!editing) return
    setSaving(true)

    try {
      await servicesService.update(editing, {
        name: formData.name,
        description: formData.description,
        duration_minutes: formData.duration,
      })

      setServices(
        services.map((s) =>
          s.id === editing
            ? {
                ...s,
                name: formData.name,
                description: formData.description,
                duration: formData.duration,
              }
            : s
        )
      )
    } catch (err) {
      console.error('Failed to update service:', err)
      setServices(
        services.map((s) =>
          s.id === editing
            ? {
                ...s,
                name: formData.name,
                description: formData.description,
                duration: formData.duration,
              }
            : s
        )
      )
    } finally {
      setEditing(null)
      setFormData({ name: '', description: '', duration: 30 })
      setSaving(false)
    }
  }

  const handleDeleteService = async (id: string) => {
    if (!confirm('Are you sure you want to delete this service?')) return

    try {
      await servicesService.delete(id)
      setServices(services.filter((s) => s.id !== id))
    } catch (err) {
      console.error('Failed to delete service:', err)
      setServices(services.filter((s) => s.id !== id))
    }
  }

  const handleToggleActiveService = async (id: string) => {
    const service = services.find((s) => s.id === id)
    if (!service) return

    try {
      await servicesService.update(id, { active: !service.active })
      setServices(
        services.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
      )
    } catch (err) {
      console.error('Failed to toggle service:', err)
      setServices(
        services.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
      )
    }
  }

  // Schedule helpers
  const addBreak = (day: string) => {
    setSchedule({
      ...schedule,
      [day]: {
        ...schedule[day as keyof typeof schedule],
        breaks: [
          ...schedule[day as keyof typeof schedule].breaks,
          { start: '12:00', end: '13:00' },
        ],
      },
    })
  }

  const removeBreak = (day: string, index: number) => {
    const daySchedule = schedule[day as keyof typeof schedule]
    setSchedule({
      ...schedule,
      [day]: {
        ...daySchedule,
        breaks: daySchedule.breaks.filter((_, i) => i !== index),
      },
    })
  }

  const addHoliday = () => {
    setHolidays([
      ...holidays,
      { id: Date.now().toString(), date: '', name: '' },
    ])
  }

  const removeHoliday = (id: string) => {
    setHolidays(holidays.filter((h) => h.id !== id))
  }

  const handleAiConfigChange = (field: string, value: string) => {
    setAiConfig((prev) => ({ ...prev, [field]: value }))
  }

  const handleDepartmentChange = (dept: string, value: string) => {
    setAiConfig((prev) => ({
      ...prev,
      departmentGreetings: {
        ...prev.departmentGreetings,
        [dept]: value,
      },
    }))
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fadeIn pb-20">
      {/* Navigation lock overlay – covers sidebar when postReset is active */}
      {postReset && (
        <div
          className="fixed inset-y-0 left-0 w-64 z-50 bg-transparent"
          onClick={(e) => e.stopPropagation()}
          title="Complete your business profile first"
        />
      )}

      {/* Post-Reset setup banner */}
      {postReset && (
        <div className="sticky top-safe z-40 bg-amber-500 text-white px-6 py-4 rounded-2xl shadow-xl shadow-amber-500/30 flex items-center gap-4 border border-amber-400">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-black uppercase tracking-wide">
              Setup Required — Complete Your Business Profile
            </p>
            <p className="text-xs font-medium text-amber-100 mt-0.5">
              Your configuration was reset. Fill in your business details and
              click Save to unlock the full dashboard.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-white/20 rounded-xl px-3 py-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span className="text-xs font-black">LOCKED</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">
            Business Profile
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">
            Configure your AI Secretary specifically for your needs
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white/50 dark:bg-slate-800/50 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
          <span className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">
            Configuration Active
          </span>
        </div>
      </div>

      {/* Step Navigation */}
      <div className="bg-white/70 dark:bg-slate-900/40 backdrop-blur-xl rounded-3xl p-3 md:p-6 border border-slate-200/50 dark:border-slate-800 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between min-w-max">
          {filteredSteps.map((step, index) => {
            const Icon = step.icon
            const isActive = currentStep === step.number
            const isCompleted = currentStep > step.number

            return (
              <div key={step.number} className="flex items-center flex-1">
                <button
                  onClick={() => setCurrentStep(step.number)}
                  className={`flex items-center gap-3 transition-all ${isActive ? 'scale-105' : 'hover:opacity-75'}`}
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black transition-all duration-500 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/40 ring-4 ring-blue-500/20'
                        : isCompleted
                          ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <Icon
                        className={`w-6 h-6 ${isActive ? 'text-white' : ''}`}
                      />
                    )}
                  </div>
                  <div className="hidden md:block text-left">
                    <p
                      className={`text-sm font-black tracking-tight ${isActive ? 'text-slate-900 dark:text-white' : isCompleted ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-600'}`}
                    >
                      {step.title}
                    </p>
                  </div>
                </button>
                {index < filteredSteps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 md:mx-6 rounded-full transition-all duration-700 ${isCompleted ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' : 'bg-slate-100 dark:bg-slate-800'}`}
                  />
                )}
              </div>
            )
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
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-5 md:p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
              <Building2 className="w-40 h-40 rotate-12" />
            </div>

            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-8 flex items-center gap-3 tracking-tight">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-blue-500" />
              </div>
              BUSINESS DETAILS
            </h2>

            {/* Auto-Populate Section */}
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 mb-6">
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Globe className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-gray-900 mb-1">
                    Import from Website
                  </h3>
                  <p className="text-xs text-blue-700 mb-3">
                    Enter your business URL to automatically fill details like
                    phone, email, and description.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 w-full">
                    <input
                      type="url"
                      placeholder="https://example.com"
                      value={autoPopulateUrl}
                      onChange={(e) => setAutoPopulateUrl(e.target.value)}
                      className="flex-1 px-3 py-2 text-sm border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none text-black"
                    />
                    <button
                      onClick={handleAutoPopulate}
                      disabled={scraping || !autoPopulateUrl}
                      className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      {scraping ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        'Fetch'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={profile.businessName}
                    onChange={(e) =>
                      setProfile({ ...profile, businessName: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Industry Type
                  </label>
                  <select
                    value={profile.industryType}
                    onChange={(e) =>
                      setProfile({ ...profile, industryType: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                  >
                    <option value="">Choose Industry Type</option>
                    {INDUSTRIES.map((industry) => (
                      <option key={industry} value={industry}>
                        {industry}
                      </option>
                    ))}
                  </select>
                  {profile.industryType !== originalIndustry &&
                    originalIndustry !== '' && (
                      <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-xs font-bold text-amber-800 dark:text-amber-200 leading-relaxed uppercase tracking-tight">
                          IMPORTANT: Changing your industry will reset the AI
                          receptionist and regenerate workflows and automations.
                          This action cannot be easily undone.
                        </p>
                      </div>
                    )}
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Email
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) =>
                        !postReset &&
                        setProfile({ ...profile, email: e.target.value })
                      }
                      readOnly={postReset}
                      className={`w-full px-4 py-3 border rounded-2xl outline-none transition-all dark:text-white font-bold placeholder:text-slate-400 pr-10 ${
                        postReset
                          ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-70'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                      }`}
                    />
                    {postReset && (
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  {postReset && (
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                      Protected — cannot be changed after reset
                    </p>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Phone Number
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) =>
                        !postReset &&
                        setProfile({ ...profile, phone: e.target.value })
                      }
                      readOnly={postReset}
                      className={`w-full px-4 py-3 border rounded-2xl outline-none transition-all dark:text-white font-bold placeholder:text-slate-400 pr-10 ${
                        postReset
                          ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-70'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                      }`}
                    />
                    {postReset && (
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  {postReset && (
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                      Protected — cannot be changed after reset
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Website
                  </label>
                  <input
                    type="url"
                    value={profile.website}
                    onChange={(e) =>
                      setProfile({ ...profile, website: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                  Street Address
                </label>
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) =>
                    setProfile({ ...profile, address: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    City
                  </label>
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) =>
                      setProfile({ ...profile, city: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    State
                  </label>
                  <input
                    type="text"
                    value={profile.state}
                    onChange={(e) =>
                      setProfile({ ...profile, state: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    ZIP Code
                  </label>
                  <input
                    type="text"
                    value={profile.zip}
                    onChange={(e) =>
                      setProfile({ ...profile, zip: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                  Timezone
                </label>
                <select
                  value={profile.timezone}
                  onChange={(e) =>
                    setProfile({ ...profile, timezone: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                >
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center mt-10 gap-4">
            <div className="hidden sm:block"></div>
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <button
                onClick={handleSaveBusinessDetails}
                disabled={loading}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all shadow-lg hover:shadow-emerald-500/20 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Progress
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  if (validateBusinessDetails()) {
                    setCurrentStep(2)
                  }
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all hover:scale-105"
              >
                Continue
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <div className="space-y-8 animate-fadeIn">
          {/* Greetings Section */}
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-8 flex items-center gap-3 tracking-tight">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Phone className="w-6 h-6 text-blue-500" />
              </div>
              GREETING MESSAGES
            </h2>

            <div className="space-y-8">
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Welcome Greeting (Business Hours)
                </label>
                <textarea
                  value={aiConfig.welcomeGreeting}
                  onChange={(e) =>
                    handleAiConfigChange('welcomeGreeting', e.target.value)
                  }
                  rows={3}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400 resize-none"
                  placeholder="Thank you for calling..."
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  After-Hours Greeting
                </label>
                <textarea
                  value={aiConfig.afterHoursGreeting}
                  onChange={(e) =>
                    handleAiConfigChange('afterHoursGreeting', e.target.value)
                  }
                  rows={3}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400 resize-none"
                  placeholder="We are currently closed..."
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Holiday Greeting
                </label>
                <textarea
                  value={aiConfig.holidayGreeting}
                  onChange={(e) =>
                    handleAiConfigChange('holidayGreeting', e.target.value)
                  }
                  rows={2}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400 resize-none"
                  placeholder="Our office is closed for the holiday..."
                />
              </div>
            </div>
          </div>

          {/* Voice Persona Section */}
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-8 flex items-center gap-3 tracking-tight">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <Volume2 className="w-6 h-6 text-purple-500" />
              </div>
              VOICE PERSONA
            </h2>

            <div className="grid md:grid-cols-3 gap-8">
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Tone
                </label>
                <select
                  value={aiConfig.tone}
                  onChange={(e) => handleAiConfigChange('tone', e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                >
                  <option value="formal">Formal</option>
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="casual">Casual</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Speaking Pace
                </label>
                <select
                  value={aiConfig.pacing}
                  onChange={(e) =>
                    handleAiConfigChange('pacing', e.target.value)
                  }
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                >
                  <option value="slow">Slow</option>
                  <option value="medium">Medium</option>
                  <option value="fast">Fast</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Formality Level
                </label>
                <select
                  value={aiConfig.formality}
                  onChange={(e) =>
                    handleAiConfigChange('formality', e.target.value)
                  }
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                >
                  <option value="veryFormal">Very Formal</option>
                  <option value="balanced">Balanced</option>
                  <option value="casual">Casual</option>
                </select>
              </div>
            </div>
          </div>

          {/* Pronunciation Guide */}
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-8 tracking-tight uppercase">
              Pronunciation Guide
            </h2>

            <div className="space-y-8">
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Business Name Pronunciation
                </label>
                <input
                  type="text"
                  value={aiConfig.businessNamePronunciation}
                  onChange={(e) =>
                    handleAiConfigChange(
                      'businessNamePronunciation',
                      e.target.value
                    )
                  }
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                  placeholder="e.g., A-B-C Dental Clinic"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Doctor/Staff Names Pronunciation
                </label>
                <textarea
                  value={aiConfig.doctorNamesPronunciation}
                  onChange={(e) =>
                    handleAiConfigChange(
                      'doctorNamesPronunciation',
                      e.target.value
                    )
                  }
                  rows={4}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400 resize-none"
                  placeholder="One per line: Dr. John Doe: Doctor John Doe"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-widest">
                  Medical/Technical Terms
                </label>
                <textarea
                  value={aiConfig.customTerms}
                  onChange={(e) =>
                    handleAiConfigChange('customTerms', e.target.value)
                  }
                  rows={4}
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400 resize-none"
                  placeholder="term: pronunciation (one per line)"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-between items-center mt-10 gap-4">
            <button
              onClick={() => setCurrentStep(1)}
              className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all font-bold"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <button
                onClick={handleSaveAIConfig}
                disabled={loading}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all shadow-lg hover:shadow-emerald-500/20 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Progress
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  // Step 2 (AI Config) - Optional fields, always allow continue
                  setError(null)
                  setCurrentStep(3)
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all hover:scale-105"
              >
                Continue
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <div className="space-y-8 animate-fadeIn">
          {/* Weekly Schedule */}
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-8 flex items-center gap-3 tracking-tight">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-500" />
              </div>
              WEEKLY BUSINESS HOURS
            </h2>

            <div className="space-y-6">
              {[
                'monday',
                'tuesday',
                'wednesday',
                'thursday',
                'friday',
                'saturday',
                'sunday',
              ].map((day) => {
                const times = schedule[day as keyof typeof schedule]
                if (!times) return null

                return (
                  <div
                    key={day}
                    className="group border-b border-slate-100 dark:border-slate-800/50 pb-8 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/10 -mx-4 px-4 rounded-3xl transition-all"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                      <div className="min-w-[140px]">
                        <p className="font-black text-slate-900 dark:text-white capitalize text-lg tracking-tight">
                          {day}
                        </p>
                      </div>

                      {times.closed ? (
                        <div className="flex-1 flex items-center">
                          <span className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700/50">
                            CLOSED
                          </span>
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-wrap items-center gap-4">
                          <input
                            type="time"
                            value={times.open}
                            onChange={(e) =>
                              setSchedule({
                                ...schedule,
                                [day]: { ...times, open: e.target.value },
                              })
                            }
                            className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold text-sm"
                          />
                          <span className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">
                            to
                          </span>
                          <input
                            type="time"
                            value={times.close}
                            onChange={(e) =>
                              setSchedule({
                                ...schedule,
                                [day]: { ...times, close: e.target.value },
                              })
                            }
                            className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold text-sm"
                          />
                        </div>
                      )}

                      <button
                        onClick={() =>
                          setSchedule({
                            ...schedule,
                            [day]: { ...times, closed: !times.closed },
                          })
                        }
                        className={`px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all border ${
                          times.closed
                            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50 hover:bg-emerald-100'
                            : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-800/50 hover:bg-red-100'
                        }`}
                      >
                        {times.closed ? 'OPEN DAY' : 'CLOSE DAY'}
                      </button>
                    </div>

                    {!times.closed && (
                      <div className="mt-8 lg:ml-[164px] p-6 bg-slate-50 dark:bg-slate-800/30 rounded-3xl border border-slate-100 dark:border-slate-800/50">
                        <div className="flex items-center justify-between mb-6">
                          <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            Break Times
                          </p>
                          <button
                            onClick={() => addBreak(day)}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 transition-all border border-blue-100 dark:border-blue-800/30"
                          >
                            <Plus className="w-4 h-4" />
                            Add Break
                          </button>
                        </div>

                        <div className="space-y-3">
                          {times.breaks?.map((brk: any, index: number) => (
                            <div
                              key={index}
                              className="flex items-center gap-4 animate-fadeIn"
                            >
                              <input
                                type="time"
                                value={brk.start}
                                onChange={(e) => {
                                  const newBreaks = [...times.breaks]
                                  newBreaks[index].start = e.target.value
                                  setSchedule({
                                    ...schedule,
                                    [day]: { ...times, breaks: newBreaks },
                                  })
                                }}
                                className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                              />
                              <span className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">
                                to
                              </span>
                              <input
                                type="time"
                                value={brk.end}
                                onChange={(e) => {
                                  const newBreaks = [...times.breaks]
                                  newBreaks[index].end = e.target.value
                                  setSchedule({
                                    ...schedule,
                                    [day]: { ...times, breaks: newBreaks },
                                  })
                                }}
                                className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                              />
                              <button
                                onClick={() => removeBreak(day, index)}
                                className="p-2.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 transition-all border border-red-100 dark:border-red-800/50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Holidays */}
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-7 mb-8">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
                Holidays
              </h2>
              <button
                onClick={addHoliday}
                className="mt-2 sm:mt-0 w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 transition-all border border-blue-100 dark:border-blue-800/30"
              >
                <Plus className="w-5 h-5" />
                Add Holiday
              </button>
            </div>

            <div className="space-y-4">
              {holidays.map((holiday) => (
                <div
                  key={holiday.id}
                  className="flex flex-col sm:flex-row items-center gap-4 animate-fadeIn"
                >
                  <input
                    type="date"
                    value={holiday.date}
                    onChange={(e) =>
                      setHolidays(
                        holidays.map((h) =>
                          h.id === holiday.id
                            ? { ...h, date: e.target.value }
                            : h
                        )
                      )
                    }
                    className="w-full sm:w-auto px-5 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                  />
                  <input
                    type="text"
                    value={holiday.name}
                    onChange={(e) =>
                      setHolidays(
                        holidays.map((h) =>
                          h.id === holiday.id
                            ? { ...h, name: e.target.value }
                            : h
                        )
                      )
                    }
                    placeholder="Holiday name (e.g., Christmas)"
                    className="flex-1 w-full px-3 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold placeholder:text-slate-400"
                  />
                  <button
                    onClick={() => removeHoliday(holiday.id)}
                    className="p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-2xl hover:bg-red-100 transition-all border border-red-100 dark:border-red-800/50"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
              {holidays.length === 0 && (
                <div className="py-10 text-center border-2 border-dashed border-slate-100 dark:border-slate-800/50 rounded-[2rem]">
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.3em]">
                    No custom holidays added
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Buffer Time */}
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">
              Buffer Time
            </h2>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-8 italic">
              Preparation time between appointments
            </p>
            <div className="max-w-xs">
              <select
                value={bufferTime}
                onChange={(e) => setBufferTime(parseInt(e.target.value))}
                className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
              >
                <option value={0}>No buffer</option>
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-between items-center mt-10 gap-4">
            <button
              onClick={() => setCurrentStep(2)}
              className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all font-bold"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <button
                onClick={handleSaveSchedule}
                disabled={loading}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all shadow-lg hover:shadow-emerald-500/20 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Progress
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  // Step 3 (Schedule) - Optional, always allow continue
                  setError(null)
                  setCurrentStep(4)
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all hover:scale-105"
              >
                Continue
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 4 && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-8 border border-slate-200/50 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
              <div className="flex-1">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">
                  Services Management
                </h2>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 italic">
                  Manage the services your AI secretary can book
                </p>
              </div>
              <button
                onClick={() => setAdding(true)}
                className="flex items-center justify-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all hover:scale-105 whitespace-nowrap"
              >
                <Plus className="w-5 h-5" />
                Add Service
              </button>
            </div>

            {/* Modal removed effectively by Portal logic above, ensuring it's not double rendered */}

            {/* Services Grid */}
            <div className="grid md:grid-cols-2 gap-6">
              {services.map((service, index) => (
                <div
                  key={service.id || `service-${index}`}
                  className={`group relative bg-white dark:bg-slate-800/20 rounded-[2rem] p-6 shadow-sm hover:shadow-xl transition-all border ${
                    !service.active
                      ? 'opacity-50 border-slate-100 dark:border-slate-800/50'
                      : 'border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500/50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1 tracking-tight">
                        {service.name}
                      </h3>
                      <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest line-clamp-1">
                        {service.description}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${
                        service.active
                          ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {service.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-8">
                    <div className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-blue-100 dark:border-blue-800/30">
                      {service.duration} min
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => handleEditService(service.id)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all border border-slate-200 dark:border-slate-700"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleToggleActiveService(service.id)}
                      className={`flex-1 px-4 py-2 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all border ${
                        service.active
                          ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/50 hover:bg-amber-100'
                          : 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50 hover:bg-emerald-100'
                      }`}
                    >
                      {service.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleDeleteService(service.id)}
                      className="p-2.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 transition-all border border-red-100 dark:border-red-800/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {services.length === 0 && (
              <div className="text-center py-20 border-2 border-dashed border-slate-100 dark:border-slate-800/50 rounded-[2.5rem]">
                <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Building2 className="w-8 h-8 text-slate-300 dark:text-slate-700" />
                </div>
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-2">
                  No services yet.
                </p>
                <p className="text-xs font-bold text-slate-400 dark:text-slate-600 uppercase tracking-widest mb-6 italic">
                  Add your first service to get started
                </p>
                <button
                  onClick={() => setAdding(true)}
                  className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-500/20"
                >
                  Add Service
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-between items-center mt-10 gap-4">
            <button
              onClick={() => setCurrentStep(3)}
              className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all font-bold"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>
            <button
              onClick={async () => {
                try {
                  // Clear setup_required flag in localStorage
                  const storedInfo = localStorage.getItem('business_info')
                  if (storedInfo) {
                    const business = JSON.parse(storedInfo)
                    business.setup_required = false
                    localStorage.setItem(
                      'business_info',
                      JSON.stringify(business)
                    )
                  }

                  // Clear post-reset lock flags
                  localStorage.removeItem('post_reset')
                  setPostReset(false)

                  // Try to clear setup_required flag in backend (non-blocking)
                  if (businessId) {
                    try {
                      await businessService.updateProfile(businessId, {
                        setup_required: false,
                      } as any)
                      console.log('✅ Backend setup_required flag cleared')
                    } catch (err: any) {
                      // Don't block the user if backend fails
                      console.warn(
                        '⚠️ Failed to clear setup_required flag in backend:',
                        err?.response?.data || err?.message
                      )
                      console.log('ℹ️ Proceeding with frontend-only flag clear')
                    }
                  }

                  // Always redirect to dashboard (even if backend update failed)
                  router.push('/dashboard')
                } catch (err) {
                  console.error('Error finishing configuration:', err)
                  // Still redirect even if there's an error
                  router.push('/dashboard')
                }
              }}
              className="w-full sm:w-auto flex items-center justify-center gap-4 px-12 py-4 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-500/30 hover:bg-emerald-600 transition-all hover:scale-105"
            >
              Finish Configuration
              <CheckCircle className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Add/Edit Form Modal - Portal */}
      {(adding || editing) &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-scaleIn max-h-[85vh] overflow-y-auto m-4 relative">
              <button
                onClick={() => {
                  setAdding(false)
                  setEditing(null)
                  setFormData({ name: '', description: '', duration: 30 })
                }}
                className="absolute top-4 right-4 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 uppercase tracking-tight">
                {adding ? 'Add New Service' : 'Edit Service'}
              </h3>

              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Service Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                    placeholder="General Checkup"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={3}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold resize-none"
                    placeholder="Brief description of the service"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">
                    Duration (minutes)
                  </label>
                  <select
                    value={formData.duration}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        duration: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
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

              <div className="flex gap-4 mt-8">
                <button
                  onClick={() => {
                    setAdding(false)
                    setEditing(null)
                    setFormData({ name: '', description: '', duration: 30 })
                  }}
                  className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={adding ? handleAddService : handleSaveEditService}
                  disabled={!formData.name}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl font-bold uppercase tracking-widest text-[10px] hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {adding ? 'Add Service' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
