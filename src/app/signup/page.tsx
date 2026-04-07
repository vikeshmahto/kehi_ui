'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  User,
  Building2,
  Volume2,
  Calendar,
  Check,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Play,
  Square,
  Eye,
  EyeOff,
  Globe,
  Clock,
  Settings,
  Info,
  Search,
  X,
  Briefcase,
  Stethoscope,
  Scale,
  Dumbbell,
  Coffee,
  ShoppingBag,
  Car,
  GraduationCap,
  Scissors,
  UserCheck,
  MoreHorizontal,
  LayoutGrid,
} from 'lucide-react'
import {
  authService,
  aiConfigService,
  servicesService,
  twilioService,
} from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import { ThemeToggle } from '@/components/ThemeToggle'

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

export default function Page() {
  const router = useRouter()
  const { showToast } = useToast()
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token')
      const role = localStorage.getItem('user_role')
      if (token && role) {
        if (role === 'owner') {
          router.push('/dashboard/owner-page')
        } else if (role === 'staff') {
          router.push('/dashboard/staff-dashboard')
        } else {
          router.push('/dashboard')
        }
      }
    }
  }, [router])

  // Form Data State
  const [formData, setFormData] = useState({
    // Step 1: Agent Details (User Table)
    agentName: '',
    email: '', // agentEmail
    password: '',
    confirmPassword: '',

    // Step 2: Industry (New)
    industry: '',

    // Step 2: Business Details (Businesses Table)
    businessName: '',
    businessPhone: '',
    businessEmail: '',
    businessAddress: '',
    businessCity: '',
    businessState: '',
    businessZip: '',
    businessWebsite: '',
    businessTimezone: 'America/New_York',

    // Step 3: AI Configuration
    aiWelcomeGreeting: '',
    aiAfterHoursMessage: '',
    aiHolidayGreeting: '',
    aiTone: 'professional',
    aiPacing: 'medium',
    aiFormality: 'balanced',
    businessNamePronunciation: '',
    doctorNamesPronunciation: '',
    customTerms: '',
    aiVoiceId: 'jennifer',
    aiVoiceProvider: 'playht',

    // Step 4: Schedule
    weeklyHours: {
      monday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      tuesday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      wednesday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      thursday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      friday: { open: '09:00', close: '17:00', closed: false, breaks: [] },
      saturday: { open: '10:00', close: '14:00', closed: false, breaks: [] },
      sunday: { open: '', close: '', closed: true, breaks: [] },
    },
    holidays: [] as { id: string; date: string; name: string }[],
    bufferTime: 15,
    services: [
      {
        id: '1',
        name: 'General Consultation',
        description: 'Standard consultation',
        duration: 30,
        price: 100,
        active: true,
      },
    ],

    // Step 5: Phone Config
    twilioPhoneNumber: '',
  })

  // UI States
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isPlayingVoice, setIsPlayingVoice] = useState<string | null>(null)
  const [audioPlayer, setAudioPlayer] = useState<HTMLAudioElement | null>(null)

  // Email Verification States
  const [isEmailVerified, setIsEmailVerified] = useState(false)
  const [showOtpInput, setShowOtpInput] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [verificationToken, setVerificationToken] = useState('')
  const [resendTimer, setResendTimer] = useState(0)

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioPlayer) {
        audioPlayer.pause()
        audioPlayer.currentTime = 0
      }
    }
  }, [audioPlayer])

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendTimer])

  // Service Management State
  const [showServiceForm, setShowServiceForm] = useState(false)
  const [newService, setNewService] = useState({
    name: '',
    description: '',
    duration: 30,
  })

  const steps = [
    { number: 1, title: 'Account', icon: User },
    { number: 2, title: 'Industry', icon: LayoutGrid },
    { number: 3, title: 'Business', icon: Building2 },
    { number: 4, title: 'AI Config', icon: Volume2 },
    { number: 5, title: 'Schedule', icon: Calendar },
    { number: 6, title: 'Services', icon: Plus },
    { number: 7, title: 'Phone', icon: Check },
  ]

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))

    // Reset email verification if email changes
    if (field === 'email' && isEmailVerified) {
      setIsEmailVerified(false)
      setShowOtpInput(false)
      setOtp('')
      setOtpSent(false)
      setVerificationToken('')
    }
  }

  // Send OTP for email verification
  const handleSendVerificationCode = async () => {
    if (!formData.email) {
      showToast('Please enter your email address', 'error')
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      showToast('Please enter a valid email address', 'error')
      return
    }

    setSendingOtp(true)
    try {
      await authService.sendVerificationEmail(formData.email)
      setOtpSent(true)
      setShowOtpInput(true)
      setResendTimer(60) // 60 second cooldown
      showToast('Verification code sent to your email!', 'success')
    } catch (error: any) {
      console.error('Failed to send verification code:', error)
      const errorMessage =
        error.response?.data?.error || 'Failed to send verification code'
      showToast(errorMessage, 'error')
    } finally {
      setSendingOtp(false)
    }
  }

  // Verify OTP
  const handleVerifyEmail = async () => {
    if (!otp || otp.length !== 6) {
      showToast('Please enter the 6-digit verification code', 'error')
      return
    }

    setVerifyingOtp(true)
    try {
      const response = await authService.verifyEmail(formData.email, otp)
      setIsEmailVerified(true)
      setVerificationToken(response.verificationToken)
      showToast('Email verified successfully!', 'success')
      setShowOtpInput(false)
      setOtp('')
    } catch (error: any) {
      console.error('Failed to verify email:', error)
      const errorMessage =
        error.response?.data?.error || 'Invalid verification code'
      const attemptsRemaining = error.response?.data?.attemptsRemaining

      if (attemptsRemaining !== undefined) {
        showToast(
          `${errorMessage}. ${attemptsRemaining} attempts remaining.`,
          'error'
        )
      } else {
        showToast(errorMessage, 'error')
      }
    } finally {
      setVerifyingOtp(false)
    }
  }

  // Twilio Search State
  const [areaCode, setAreaCode] = useState('')
  const [availableNumbers, setAvailableNumbers] = useState<any[]>([])
  const [searchingNumbers, setSearchingNumbers] = useState(false)
  const [searchError, setSearchError] = useState('')

  const handleSearchNumbers = async () => {
    if (!areaCode || areaCode.length < 3) {
      setSearchError('Please enter a valid 3-digit area code.')
      return
    }

    setSearchingNumbers(true)
    setSearchError('')
    setAvailableNumbers([])

    try {
      const response = await twilioService.searchNumbers(areaCode)
      // Handle response safely - ensure numbers is an array
      const numbers = response?.numbers || []

      if (numbers.length === 0) {
        setSearchError(
          'No numbers found. Please try a different area code near your location.'
        )
        setAvailableNumbers([])
      } else {
        setAvailableNumbers(numbers)
      }
    } catch (err) {
      console.error('Search failed', err)
      setSearchError('Failed to search numbers. Please try again.')
    } finally {
      setSearchingNumbers(false)
    }
  }

  const handleSelectNumber = (number: string) => {
    handleInputChange('twilioPhoneNumber', number)
  }

  const nextStep = async () => {
    if (validateStep(currentStep)) {
      // Step 1: Check if email already exists
      if (currentStep === 1) {
        setLoading(true)
        try {
          const { exists } = await authService.checkEmail(formData.email)
          if (exists) {
            showToast(
              'This email is already registered. Please use a different email or sign in.',
              'error'
            )
            setLoading(false)
            return
          }
        } catch (error: any) {
          console.error('Email check failed:', error)
          // Proceed anyway if check fails, signup will catch it later?
          // Better to block if it's a real error, but maybe allow if it's just a network glitch?
          // Let's at least log it.
        } finally {
          setLoading(false)
        }
      }

      setCurrentStep((prev) => prev + 1)
    } else {
      showToast('Please fill in all required fields to continue', 'error')
    }
  }

  // Helper validation
  const validateStep = (step: number) => {
    switch (step) {
      case 1: // Account
        return !!(
          formData.agentName &&
          formData.email &&
          isEmailVerified &&
          formData.password &&
          formData.password.length >= 6 &&
          formData.password === formData.confirmPassword
        )
      case 2: // Industry
        return !!formData.industry
      case 3: // Business
        return !!formData.businessName
      case 4: // AI
        return !!(formData.aiWelcomeGreeting && formData.aiAfterHoursMessage)
      case 5: // Schedule
        return true
      case 6: // Services
        return (
          formData.services.length > 0 &&
          formData.services.every((s: any) => s.name.trim() !== '')
        )
      case 7: // Phone
        return !!formData.twilioPhoneNumber
      default:
        return false
    }
  }

  const addBreak = (day: string) => {
    setFormData((prev) => {
      const hours = { ...prev.weeklyHours } as any
      if (hours[day]) {
        hours[day] = {
          ...hours[day],
          breaks: [
            ...(hours[day].breaks || []),
            { start: '12:00', end: '13:00' },
          ],
        }
      }
      return { ...prev, weeklyHours: hours }
    })
  }

  const removeBreak = (day: string, index: number) => {
    setFormData((prev) => {
      const hours = { ...prev.weeklyHours } as any
      if (hours[day]) {
        hours[day] = {
          ...hours[day],
          breaks: (hours[day].breaks || []).filter(
            (_: any, i: number) => i !== index
          ),
        }
      }
      return { ...prev, weeklyHours: hours }
    })
  }

  const addService = () => {
    if (!newService.name) return
    const service = {
      id: Date.now().toString(),
      ...newService,
      price: 0,
      active: true,
    }
    setFormData((prev) => ({ ...prev, services: [...prev.services, service] }))
    setShowServiceForm(false)
    setNewService({ name: '', description: '', duration: 30 })
  }

  const removeService = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
    }))
  }

  // Schedule helpers

  const addHoliday = () => {
    setFormData((prev) => ({
      ...prev,
      holidays: [
        ...prev.holidays,
        { id: Date.now().toString(), date: '', name: '' },
      ],
    }))
  }

  const removeHoliday = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h.id !== id),
    }))
  }

  const handlePlayVoice = (voiceId: string) => {
    // Stop any currently playing audio
    if (audioPlayer) {
      audioPlayer.pause()
      audioPlayer.currentTime = 0
      setAudioPlayer(null)
    }

    // Stop any speech synthesis
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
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

    setIsPlayingVoice(voiceId)

    // Detect if running in Capacitor mobile app
    const isNativeMobile =
      typeof window !== 'undefined' &&
      (window as any).Capacitor?.isNativePlatform?.() === true

    console.log('Platform detection:', {
      isNativeMobile,
      hasCapacitor: typeof (window as any).Capacitor !== 'undefined',
      platform: (window as any).Capacitor?.getPlatform?.(),
    })

    // Use HTML5 Audio for native mobile apps, Speech Synthesis for web
    if (isNativeMobile) {
      console.log('Using HTML5 Audio for mobile app')

      if (!voiceData.previewUrl) {
        console.error('No preview URL for voice:', voiceId)
        showToast('Voice preview not available', 'error')
        setIsPlayingVoice(null)
        return
      }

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
    } else if (typeof window !== 'undefined' && window.speechSynthesis) {
      console.log('Using Web Speech Synthesis for browser')
      const text = `Hi, I'm ${voiceData.name}. I am a ${voiceData.description.toLowerCase()} AI assistant ready to help.`

      // Function to speak with proper voice selection
      const speakText = () => {
        const utterance = new SpeechSynthesisUtterance(text)

        // Voice settings for better quality
        const voiceSettings: Record<
          string,
          { rate: number; pitch: number; preferredNames: string[] }
        > = {
          jennifer: {
            rate: 0.95,
            pitch: 1.1,
            preferredNames: [
              'Google US English Female',
              'Microsoft Zira',
              'Samantha',
              'Google US English',
            ],
          },
          sarah: {
            rate: 1.05,
            pitch: 1.2,
            preferredNames: [
              'Google UK English Female',
              'Microsoft Susan',
              'Karen',
              'Google UK English',
            ],
          },
          michael: {
            rate: 0.9,
            pitch: 0.95,
            preferredNames: [
              'Google US English Male',
              'Microsoft David',
              'Daniel',
              'Google US English',
            ],
          },
          david: {
            rate: 0.85,
            pitch: 0.85,
            preferredNames: [
              'Google UK English Male',
              'Microsoft Mark',
              'Fred',
              'Google UK English',
            ],
          },
        }

        const settings = voiceSettings[voiceId] || {
          rate: 0.9,
          pitch: 1.0,
          preferredNames: [],
        }
        utterance.rate = settings.rate
        utterance.pitch = settings.pitch

        // Get available voices
        const systemVoices = window.speechSynthesis.getVoices()
        let selectedVoice = null

        console.log(
          'Available voices:',
          systemVoices.map((v) => v.name)
        )

        // Try to find matching voice by name
        for (const preferredName of settings.preferredNames) {
          selectedVoice = systemVoices.find((v) =>
            v.name.includes(preferredName)
          )
          if (selectedVoice) break
        }

        // Fallback to gender-based selection
        if (!selectedVoice) {
          const targetGender = voiceData.gender
          const genderVoices = systemVoices.filter((v) => {
            const voiceName = v.name.toLowerCase()
            if (targetGender === 'female') {
              return (
                voiceName.includes('female') ||
                voiceName.includes('zira') ||
                voiceName.includes('susan') ||
                (v.name.includes('Google') && !voiceName.includes('male'))
              )
            } else {
              return (
                (voiceName.includes('male') && !voiceName.includes('female')) ||
                voiceName.includes('david') ||
                voiceName.includes('mark')
              )
            }
          })

          if (genderVoices.length > 0) {
            const voiceIndex =
              voiceId === 'jennifer'
                ? 0
                : voiceId === 'sarah'
                  ? 1
                  : voiceId === 'michael'
                    ? 0
                    : 1
            selectedVoice = genderVoices[voiceIndex % genderVoices.length]
          }
        }

        // Use the first available voice if still nothing found
        if (!selectedVoice && systemVoices.length > 0) {
          selectedVoice = systemVoices[0]
        }

        if (selectedVoice) {
          utterance.voice = selectedVoice
          console.log('Using voice:', selectedVoice.name)
        } else {
          console.warn('No voice found, using default')
        }

        utterance.onend = () => {
          console.log('Speech ended')
          setIsPlayingVoice(null)
        }

        utterance.onerror = (e) => {
          console.error('Speech error:', e)
          setIsPlayingVoice(null)
        }

        console.log('Speaking:', text)
        window.speechSynthesis.speak(utterance)
      }

      // Load voices and speak
      const voices = window.speechSynthesis.getVoices()
      if (voices.length > 0) {
        console.log('Voices already loaded, speaking immediately')
        speakText()
      } else {
        console.log('Waiting for voices to load...')
        // Wait for voices to load
        window.speechSynthesis.onvoiceschanged = () => {
          console.log('Voices loaded via event')
          speakText()
        }
        // Fallback timeout
        setTimeout(() => {
          if (window.speechSynthesis.getVoices().length > 0) {
            console.log('Voices loaded via timeout')
            speakText()
          } else {
            console.error('No voices available after timeout')
            setIsPlayingVoice(null)
          }
        }, 100)
      }
    } else {
      console.error('Speech synthesis not available and not in mobile app')
      setIsPlayingVoice(null)
    }
  }

  const handleSubmit = async () => {
    // Validate final step before submitting
    if (!validateStep(currentStep)) {
      showToast('Please select a phone number to continue', 'error')
      return
    }

    setLoading(true)
    try {
      // Use selected Twilio phone number as the primary business phone
      const finalFormData = {
        ...formData,
        businessPhone: formData.twilioPhoneNumber,
      }
      const response = await authService.signup(finalFormData)

      if (typeof window !== 'undefined' && response.token) {
        // 1. Clear any stale session
        localStorage.clear()

        // 2. Store new session data
        localStorage.setItem('auth_token', response.token)

        const business = (response.business || {}) as any
        const normalizedBusiness = {
          ...business,
          id: business.id || business._id || business.business_id || '',
          name: business.name || business.business_name || 'System',
          email: business.email || formData.email,
        }
        localStorage.setItem(
          'business_info',
          JSON.stringify(normalizedBusiness)
        )

        if (response.role) {
          localStorage.setItem('user_role', response.role)
          // Set cookies for middleware/SSR support
          document.cookie = `user_role=${response.role}; path=/; max-age=86400`
          document.cookie = `auth_token=${response.token}; path=/; max-age=86400`
        }

        if (response.user) {
          localStorage.setItem('user_info', JSON.stringify(response.user))
        }

        showToast('Account created successfully! Redirecting...', 'success')

        // 3. Redirect to dashboard
        setTimeout(() => {
          router.push('/dashboard')
        }, 1500)
      } else {
        throw new Error('No token received from server after signup')
      }
    } catch (error: any) {
      // Check for specific backend errors
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Failed to create account'

      // Check if user already exists
      if (
        errorMsg.toLowerCase().includes('already exists') ||
        errorMsg.toLowerCase().includes('already registered') ||
        errorMsg.toLowerCase().includes('email already') ||
        errorMsg.toLowerCase().includes('user already')
      ) {
        showToast(
          'This email is already registered. Redirecting to sign in...',
          'error'
        )

        // Redirect to sign in page after a short delay
        setTimeout(() => {
          router.push('/signin')
        }, 2000)
      } else {
        showToast(errorMsg, 'error')

        // If critical error, alert user
        if (errorMsg.includes('Twilio Trial Limit')) {
          alert(errorMsg)
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-300">
      {/* Theme Toggle */}
      <div className="absolute top-4 sm:top-6 md:top-8 right-4 sm:right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Back to Home */}
      <Link
        href="/"
        className="absolute top-4 sm:top-6 md:top-8 left-4 sm:left-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Home
      </Link>

      {/* Decorative Elements */}
      <div className="absolute top-[-5%] left-[-5%] w-[30%] h-[30%] bg-blue-500/5 blur-[100px] rounded-full -z-10" />
      <div className="absolute bottom-[-5%] right-[-5%] w-[30%] h-[30%] bg-purple-500/5 blur-[100px] rounded-full -z-10" />

      <div className="max-w-4xl mx-auto relative">
        <div className="mb-10 text-center pt-4 sm:pt-8 md:pt-4">
          <h1 className="text-3xl md:text-4xl font-black text-slate-950 dark:text-white mb-4 uppercase tracking-tight">
            Create Your Account
          </h1>
          <p className="text-base md:text-lg text-slate-500 dark:text-slate-400 font-medium italic">
            Get started with your AI secretary in minutes
          </p>
        </div>

        {/* Improved Stepper */}
        <div className="mb-10 overflow-x-auto -mx-4 px-4 pb-2 scrollbar-hide">
          <div className="flex items-center justify-between relative min-w-[360px] sm:min-w-0">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-200 dark:bg-slate-800 -z-10 rounded-full" />
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-gradient-to-r from-blue-600 to-purple-600 -z-10 rounded-full transition-all duration-500 ease-in-out"
              style={{
                width: `${((currentStep - 1) / (steps.length - 1)) * 100}%`,
              }}
            />

            {steps.map((step) => {
              const Icon = step.icon
              const isActive = step.number === currentStep
              const isCompleted = step.number < currentStep

              return (
                <div
                  key={step.number}
                  className="flex flex-col items-center gap-2 bg-transparent px-2 flex-shrink-0"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 scale-110 ring-4 ring-blue-500/10'
                        : isCompleted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-6 h-6" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase tracking-widest hidden sm:block ${
                      isActive
                        ? 'text-blue-600'
                        : isCompleted
                          ? 'text-emerald-600'
                          : 'text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white dark:bg-slate-900/40 dark:backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 relative">
          {/* Step 1: Account Details */}
          {currentStep === 1 && (
            <div className="space-y-5 sm:space-y-6 animate-fadeIn">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-600 flex items-center justify-center">
                    <User className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  Account Details
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 ml-10 sm:ml-12">
                  Create your account to get started
                </p>
              </div>

              <div className="space-y-4 sm:space-y-5">
                {/* Full Name */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.agentName}
                    onChange={(e) =>
                      handleInputChange('agentName', e.target.value)
                    }
                    className="w-full px-3 py-2.5 sm:px-4 sm:py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all dark:text-white placeholder:text-slate-400 text-sm sm:text-base"
                    placeholder="John Doe"
                  />
                </div>

                {/* Email Address */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>

                  <div className="relative">
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        handleInputChange('email', e.target.value)
                      }
                      disabled={isEmailVerified}
                      className={`w-full px-3 py-2.5 sm:px-4 sm:py-3 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 outline-none transition-all dark:text-white placeholder:text-slate-400 text-sm sm:text-base ${
                        isEmailVerified
                          ? 'border-green-500 bg-green-50/50 dark:bg-green-900/10 pr-20 sm:pr-24'
                          : 'border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-blue-500/20'
                      }`}
                      placeholder="you@example.com"
                    />
                    {isEmailVerified && (
                      <div className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-green-500 text-white px-2 py-1 rounded-md text-[10px] sm:text-xs font-semibold">
                        <Check className="w-3 h-3" />
                        <span>Verified</span>
                      </div>
                    )}
                  </div>

                  {/* Email Verification Flow */}
                  {!isEmailVerified && formData.email && (
                    <div className="mt-3 space-y-3">
                      {/* Send Code Button */}
                      {!showOtpInput && (
                        <button
                          type="button"
                          onClick={handleSendVerificationCode}
                          disabled={sendingOtp}
                          className="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                        >
                          {sendingOtp ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Sending Code...
                            </>
                          ) : (
                            <>
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76"
                                />
                              </svg>
                              Send Verification Code
                            </>
                          )}
                        </button>
                      )}

                      {/* OTP Verification */}
                      {showOtpInput && (
                        <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3 sm:space-y-4">
                          <div className="text-center space-y-1">
                            <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                              Verification Code Sent
                            </p>
                            <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400">
                              Enter the 6-digit code sent to
                              <br className="sm:hidden" />
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {' '}
                                {formData.email}
                              </span>
                            </p>
                          </div>

                          {/* OTP Input Field */}
                          <div>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={otp}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, '')
                                setOtp(value.slice(0, 6))
                              }}
                              placeholder="Enter 6-digit code"
                              className="w-full px-4 py-3 text-center text-lg font-semibold tracking-[0.5em] bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all dark:text-white placeholder:text-slate-400 placeholder:tracking-normal"
                            />
                          </div>

                          {/* Verify Button */}
                          <button
                            type="button"
                            onClick={handleVerifyEmail}
                            disabled={otp.length !== 6 || verifyingOtp}
                            className="w-full px-4 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                          >
                            {verifyingOtp ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Verifying...
                              </>
                            ) : (
                              <>
                                <Check className="w-4 h-4" />
                                Verify Code
                              </>
                            )}
                          </button>

                          {/* Resend Link */}
                          <div className="text-center text-[10px] sm:text-xs">
                            <span className="text-slate-600 dark:text-slate-400">
                              Didn't receive the code?{' '}
                            </span>
                            {resendTimer > 0 ? (
                              <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                Resend in {resendTimer}s
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={handleSendVerificationCode}
                                disabled={sendingOtp}
                                className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold hover:underline transition-colors"
                              >
                                Resend Code
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Password Fields - Side by Side on Desktop */}
                <div className="grid sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) =>
                          handleInputChange('password', e.target.value)
                        }
                        className="w-full px-3 py-2.5 sm:px-4 sm:py-3 pr-10 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all dark:text-white placeholder:text-slate-400 text-sm sm:text-base"
                        placeholder="Min 6 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {formData.password && formData.password.length < 6 && (
                      <p className="text-[10px] text-red-600 dark:text-red-400">
                        Must be at least 6 characters
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={(e) =>
                          handleInputChange('confirmPassword', e.target.value)
                        }
                        className={`w-full px-3 py-2.5 sm:px-4 sm:py-3 pr-10 bg-white dark:bg-slate-800 border rounded-lg focus:ring-2 outline-none transition-all dark:text-white text-sm sm:text-base ${
                          formData.confirmPassword &&
                          formData.password !== formData.confirmPassword
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                            : 'border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-blue-500/20'
                        }`}
                        placeholder="Re-enter password"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {formData.confirmPassword &&
                      formData.password !== formData.confirmPassword && (
                        <p className="text-[10px] text-red-600 dark:text-red-400">
                          Passwords do not match
                        </p>
                      )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Choose Industry Type */}
          {currentStep === 2 && (
            <div className="space-y-8 animate-fadeIn">
              <div className="text-center space-y-2 mb-8">
                <h2 className="text-2xl font-black text-slate-950 dark:text-white flex items-center justify-center gap-3 uppercase tracking-tight">
                  <LayoutGrid className="w-6 h-6 text-blue-600" />
                  Choose Industry Type
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                  This helps us tailor your AI Receptionist and automations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    id: 'home_services',
                    name: 'Home Services',
                    icon: Briefcase,
                    desc: 'HVAC, Plumbing, Electrical, Cleaning',
                  },
                  {
                    id: 'healthcare',
                    name: 'Healthcare',
                    icon: Stethoscope,
                    desc: 'Medical, Dental, Therapy, Clinics',
                  },
                  {
                    id: 'legal',
                    name: 'Legal',
                    icon: Scale,
                    desc: 'Law Firms, Attorneys, Legal Services',
                  },
                  {
                    id: 'fitness',
                    name: 'Fitness',
                    icon: Dumbbell,
                    desc: 'Gyms, Yoga, Personal Trainers',
                  },
                  {
                    id: 'hospitality',
                    name: 'Hospitality',
                    icon: Coffee,
                    desc: 'Hotels, Restaurants, Travel',
                  },
                  {
                    id: 'retail',
                    name: 'Retail',
                    icon: ShoppingBag,
                    desc: 'Local Shops, E-commerce, Boutiques',
                  },
                  {
                    id: 'automotive',
                    name: 'Automotive',
                    icon: Car,
                    desc: 'Repair, Sales, Detailing',
                  },
                  {
                    id: 'education',
                    name: 'Education',
                    icon: GraduationCap,
                    desc: 'Private Schools, Tutors, Training',
                  },
                  {
                    id: 'beauty',
                    name: 'Beauty & Personal Care',
                    icon: Scissors,
                    desc: 'Salons, Spas, Barbers',
                  },
                  {
                    id: 'professional_services',
                    name: 'Professional Services',
                    icon: UserCheck,
                    desc: 'Consulting, Marketing, Accounting',
                  },
                  {
                    id: 'other',
                    name: 'Other',
                    icon: MoreHorizontal,
                    desc: 'Other unique business types',
                  },
                ].map((ind) => (
                  <div
                    key={ind.id}
                    onClick={() => handleInputChange('industry', ind.id)}
                    className={`p-5 rounded-[2rem] border-2 transition-all cursor-pointer group hover:scale-[1.02] active:scale-[0.98] ${
                      formData.industry === ind.id
                        ? 'border-blue-600 bg-blue-600/5 dark:bg-blue-600/10 shadow-xl shadow-blue-500/10 ring-4 ring-blue-500/5'
                        : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-blue-400/30'
                    }`}
                  >
                    <div className="flex flex-col items-center text-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                          formData.industry === ind.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-blue-500 group-hover:text-white'
                        }`}
                      >
                        <ind.icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3
                          className={`font-black uppercase tracking-tight text-xs ${formData.industry === ind.id ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}
                        >
                          {ind.name}
                        </h3>
                        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-relaxed opacity-70">
                          {ind.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Business Info */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-black text-slate-950 dark:text-white mb-8 flex items-center gap-3 uppercase tracking-tight">
                <Building2 className="w-6 h-6 text-blue-600" />
                Business Information
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) =>
                      handleInputChange('businessName', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                    placeholder="Acme Corp"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={formData.businessAddress}
                    onChange={(e) =>
                      handleInputChange('businessAddress', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={formData.businessCity}
                    onChange={(e) =>
                      handleInputChange('businessCity', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={formData.businessState}
                    onChange={(e) =>
                      handleInputChange('businessState', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    Zip Code
                  </label>
                  <input
                    type="text"
                    value={formData.businessZip}
                    onChange={(e) =>
                      handleInputChange('businessZip', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    Website (Optional)
                  </label>
                  <input
                    type="url"
                    value={formData.businessWebsite}
                    onChange={(e) =>
                      handleInputChange('businessWebsite', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 4: AI Config */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-2xl font-black text-slate-950 dark:text-white mb-8 flex items-center gap-3 uppercase tracking-tight">
                <Volume2 className="w-6 h-6 text-blue-600" />
                AI Configuration
              </h2>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    Welcome Greeting
                  </label>
                  <textarea
                    rows={3}
                    value={formData.aiWelcomeGreeting}
                    onChange={(e) =>
                      handleInputChange('aiWelcomeGreeting', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white placeholder:text-slate-400 font-medium"
                    placeholder="Hello, thanks for calling..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    After-Hours Message
                  </label>
                  <textarea
                    rows={2}
                    value={formData.aiAfterHoursMessage}
                    onChange={(e) =>
                      handleInputChange('aiAfterHoursMessage', e.target.value)
                    }
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white placeholder:text-slate-400 font-medium"
                    placeholder="We are currently closed..."
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                      Tone of Voice
                    </label>
                    <select
                      value={formData.aiTone}
                      onChange={(e) =>
                        handleInputChange('aiTone', e.target.value)
                      }
                      className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white font-medium uppercase text-xs tracking-widest"
                    >
                      <option value="professional">Professional</option>
                      <option value="friendly">Friendly</option>
                      <option value="empathetic">Empathetic</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                      AI Pacing
                    </label>
                    <select
                      value={formData.aiPacing}
                      onChange={(e) =>
                        handleInputChange('aiPacing', e.target.value)
                      }
                      className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white font-medium uppercase text-xs tracking-widest"
                    >
                      <option value="slow">Slow</option>
                      <option value="medium">Medium</option>
                      <option value="fast">Fast</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                    Select AI Voice
                  </label>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {AVAILABLE_VOICES.map((voice) => (
                      <div
                        key={voice.id}
                        onClick={() => handleInputChange('aiVoiceId', voice.id)}
                        className={`
                            relative p-5 rounded-2xl border transition-all hover:shadow-lg group
                            ${
                              formData.aiVoiceId === voice.id
                                ? 'border-blue-500 bg-blue-500/5 dark:bg-blue-500/10 ring-2 ring-blue-500/20'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500/30'
                            }
                          `}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span
                            className={`font-black uppercase tracking-tight ${formData.aiVoiceId === voice.id ? 'text-blue-600 dark:text-blue-400' : 'text-slate-950 dark:text-white'}`}
                          >
                            {voice.name}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleInputChange('aiVoiceId', voice.id)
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
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600">
                          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md italic">
                            {voice.gender}
                          </span>
                          <span>•</span>
                          <span>{voice.description}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-6">
              {/* Weekly Schedule */}
              <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl p-8 border border-slate-200 dark:border-slate-800 transition-all">
                <h2 className="text-xl font-black text-slate-950 dark:text-white mb-8 flex items-center gap-3 uppercase tracking-tight">
                  <Calendar className="w-6 h-6 text-blue-600" />
                  Weekly Schedule
                </h2>

                <div className="space-y-6">
                  {Object.entries(formData.weeklyHours).map(
                    ([day, times]: [string, any]) => (
                      <div
                        key={day}
                        className="border-b border-slate-100 dark:border-slate-800 pb-6 last:border-0"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
                          <div className="min-w-[120px]">
                            <p className="font-black text-slate-950 dark:text-white uppercase tracking-widest text-xs">
                              {day}
                            </p>
                          </div>

                          {times.closed ? (
                            <div className="flex-1">
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full italic">
                                Closed
                              </span>
                            </div>
                          ) : (
                            <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                              <input
                                type="time"
                                value={times.open}
                                onChange={(e) => {
                                  const newHours: any = {
                                    ...formData.weeklyHours,
                                  }
                                  newHours[day] = {
                                    ...times,
                                    open: e.target.value,
                                  }
                                  handleInputChange('weeklyHours', newHours)
                                }}
                                className="w-full sm:w-auto px-4 py-2 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 outline-none text-sm font-black dark:text-white"
                              />
                              <span className="text-slate-400 dark:text-slate-600 font-bold text-xs uppercase">
                                to
                              </span>
                              <input
                                type="time"
                                value={times.close}
                                onChange={(e) => {
                                  const newHours: any = {
                                    ...formData.weeklyHours,
                                  }
                                  newHours[day] = {
                                    ...times,
                                    close: e.target.value,
                                  }
                                  handleInputChange('weeklyHours', newHours)
                                }}
                                className="w-full sm:w-auto px-4 py-2 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 outline-none text-sm font-black dark:text-white"
                              />
                            </div>
                          )}

                          <button
                            onClick={() => {
                              const newHours: any = { ...formData.weeklyHours }
                              newHours[day] = {
                                ...times,
                                closed: !times.closed,
                              }
                              handleInputChange('weeklyHours', newHours)
                            }}
                            className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                              times.closed
                                ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border border-emerald-500/20'
                                : 'bg-red-500/10 text-red-600 hover:bg-red-500/20 border border-red-500/20'
                            }`}
                          >
                            {times.closed ? 'Open' : 'Close'}
                          </button>
                        </div>

                        {!times.closed && (
                          <div className="ml-0 sm:ml-[136px] space-y-4 mt-6 p-4 rounded-2xl bg-blue-500/5 dark:bg-blue-500/[0.02] border border-blue-500/10">
                            <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
                              Daily Breaks
                            </p>
                            {times.breaks?.map((brk: any, index: number) => (
                              <div
                                key={index}
                                className="flex flex-col sm:flex-row items-start sm:items-center gap-3"
                              >
                                <input
                                  type="time"
                                  value={brk.start}
                                  onChange={(e) => {
                                    const newHours: any = {
                                      ...formData.weeklyHours,
                                    }
                                    const newBreaks = [...times.breaks]
                                    newBreaks[index].start = e.target.value
                                    newHours[day] = {
                                      ...times,
                                      breaks: newBreaks,
                                    }
                                    handleInputChange('weeklyHours', newHours)
                                  }}
                                  className="w-full sm:w-auto px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold dark:text-white"
                                />
                                <span className="text-[10px] text-slate-400 dark:text-slate-600 font-black uppercase tracking-widest">
                                  to
                                </span>
                                <input
                                  type="time"
                                  value={brk.end}
                                  onChange={(e) => {
                                    const newHours: any = {
                                      ...formData.weeklyHours,
                                    }
                                    const newBreaks = [...times.breaks]
                                    newBreaks[index].end = e.target.value
                                    newHours[day] = {
                                      ...times,
                                      breaks: newBreaks,
                                    }
                                    handleInputChange('weeklyHours', newHours)
                                  }}
                                  className="w-full sm:w-auto px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold dark:text-white"
                                />
                                <button
                                  onClick={() => removeBreak(day, index)}
                                  className="w-full sm:w-auto p-2 bg-red-500/10 text-red-600 rounded-lg hover:bg-red-500/20 transition-all"
                                >
                                  <Trash2 className="w-4 h-4 mx-auto" />
                                </button>
                              </div>
                            ))}
                            <button
                              onClick={() => addBreak(day)}
                              className="flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                            >
                              <Plus className="w-4 h-4" />
                              Add Break
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Holidays */}
              <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl p-8 border border-slate-200 dark:border-slate-800 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                  <h2 className="text-xl font-black text-slate-950 dark:text-white uppercase tracking-tight">
                    Holidays
                  </h2>
                  <button
                    onClick={addHoliday}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg"
                  >
                    <Plus className="w-5 h-5" />
                    Add Holiday
                  </button>
                </div>

                <div className="space-y-4">
                  {formData.holidays.map((holiday: any) => (
                    <div
                      key={holiday.id}
                      className="flex flex-col sm:flex-row items-center gap-4 bg-white/50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800"
                    >
                      <input
                        type="date"
                        value={holiday.date}
                        onChange={(e) => {
                          const newHolidays = formData.holidays.map((h: any) =>
                            h.id === holiday.id
                              ? { ...h, date: e.target.value }
                              : h
                          )
                          handleInputChange('holidays', newHolidays)
                        }}
                        className="w-full sm:w-auto px-4 py-3 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 outline-none transition-all dark:text-white font-bold"
                      />
                      <input
                        type="text"
                        value={holiday.name}
                        onChange={(e) => {
                          const newHolidays = formData.holidays.map((h: any) =>
                            h.id === holiday.id
                              ? { ...h, name: e.target.value }
                              : h
                          )
                          handleInputChange('holidays', newHolidays)
                        }}
                        placeholder="Holiday Name"
                        className="w-full sm:flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 outline-none transition-all dark:text-white placeholder:text-slate-400 font-bold"
                      />
                      <button
                        onClick={() => removeHoliday(holiday.id)}
                        className="w-full sm:w-auto px-6 py-3 bg-red-500/10 text-red-600 rounded-xl hover:bg-red-500/20 transition-all border border-red-500/10"
                      >
                        <Trash2 className="w-5 h-5 mx-auto" />
                      </button>
                    </div>
                  ))}
                  {formData.holidays.length === 0 && (
                    <p className="text-slate-400 dark:text-slate-600 font-bold text-center py-8 uppercase tracking-widest text-[10px] border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-3xl">
                      No holidays added
                    </p>
                  )}
                </div>
              </div>

              {/* Buffer Time */}
              <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl p-8 border border-slate-200 dark:border-slate-800 transition-all">
                <h2 className="text-xl font-black text-slate-950 dark:text-white mb-2 uppercase tracking-tight">
                  Buffer Time
                </h2>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-8 italic">
                  Minutes between appointments
                </p>
                <select
                  value={formData.bufferTime}
                  onChange={(e) =>
                    handleInputChange('bufferTime', parseInt(e.target.value))
                  }
                  className="w-full max-w-xs px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 outline-none dark:text-white font-black uppercase text-xs tracking-widest"
                >
                  <option value={0}>0 minutes</option>
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                </select>
              </div>
            </div>
          )}

          {currentStep === 6 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-black text-slate-950 dark:text-white uppercase tracking-tight">
                  Active Services
                </h2>
                <button
                  onClick={() => setShowServiceForm(true)}
                  className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg"
                >
                  <Plus className="w-5 h-5" />
                  Add Service
                </button>
              </div>

              {showServiceForm && (
                <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border-2 border-blue-500/20 mb-8 animate-in fade-in slide-in-from-top-4 relative">
                  <button
                    onClick={() => setShowServiceForm(false)}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <h3 className="text-sm font-black text-slate-950 dark:text-white mb-6 uppercase tracking-widest">
                    Service Details
                  </h3>
                  <div className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">
                          Service Name
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          value={newService.name}
                          onChange={(e) =>
                            setNewService({
                              ...newService,
                              name: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 outline-none dark:text-white font-bold"
                          placeholder="Standard Consultation"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">
                          Duration (min)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={480}
                          value={newService.duration}
                          onChange={(e) =>
                            setNewService({
                              ...newService,
                              duration: parseInt(e.target.value),
                            })
                          }
                          className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 outline-none dark:text-white font-bold"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">
                        Description
                      </label>
                      <textarea
                        maxLength={250}
                        value={newService.description}
                        onChange={(e) =>
                          setNewService({
                            ...newService,
                            description: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 outline-none dark:text-white font-bold resize-none"
                        rows={2}
                        placeholder="Brief description of the service..."
                      />
                    </div>
                    <div className="flex gap-4">
                      <button
                        onClick={addService}
                        className="flex-1 px-10 py-3 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg flex items-center justify-center whitespace-nowrap"
                      >
                        Save Service
                      </button>
                      <button
                        onClick={() => setShowServiceForm(false)}
                        className="px-8 py-3 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                {formData.services.map((service: any) => (
                  <div
                    key={service.id}
                    className="bg-white/50 dark:bg-slate-900/50 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/30 transition-all group relative overflow-hidden"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-600 group-hover:scale-110 transition-transform">
                        <Settings className="w-6 h-6" />
                      </div>
                      <button
                        onClick={() => removeService(service.id)}
                        className="p-2 text-slate-400 hover:text-red-500 transition-colors flex-shrink-0"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                    <h3 className="font-black text-slate-950 dark:text-white uppercase tracking-tight mb-2 break-words line-clamp-2">
                      {service.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-4 line-clamp-2 italic break-words">
                      {service.description}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-400 bg-blue-500/5 dark:bg-blue-500/10 px-3 py-1.5 rounded-full w-fit">
                      <Clock className="w-3.5 h-3.5" />
                      {service.duration} minutes
                    </div>
                  </div>
                ))}
                {formData.services.length === 0 && !showServiceForm && (
                  <p className="col-span-full text-slate-400 dark:text-slate-600 font-bold text-center py-12 uppercase tracking-widest text-[10px] border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-[2.5rem]">
                    No services added yet
                  </p>
                )}
              </div>
            </div>
          )}
          {/* Step 7: Phone Setup */}
          {currentStep === 7 && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl md:text-2xl font-black text-slate-950 dark:text-white mb-6 md:mb-8 flex items-center gap-2 md:gap-3 uppercase tracking-tight">
                <Globe className="w-5 h-5 md:w-6 md:h-6 text-blue-600" />
                <span className="text-base md:text-xl lg:text-2xl">
                  Phone Number Setup
                </span>
              </h2>

              <div className="bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/20 rounded-2xl md:rounded-[2rem] p-4 md:p-6 lg:p-8 mb-6 md:mb-10">
                <div className="flex items-start gap-3 md:gap-4">
                  <div className="p-2 md:p-3 bg-blue-600 text-white rounded-xl md:rounded-2xl shadow-lg flex-shrink-0">
                    <Info className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                  <div>
                    <h3 className="text-xs md:text-sm font-black text-blue-900 dark:text-blue-300 uppercase tracking-tight mb-1 md:mb-2">
                      Twilio Requirement
                    </h3>
                    <p className="text-xs md:text-sm text-blue-700 dark:text-blue-400 font-medium italic">
                      You need a dedicated phone number for your AI secretary.
                      Search by area code below.
                    </p>
                  </div>
                </div>
              </div>

              {availableNumbers.length === 0 ? (
                <div className="space-y-4 md:space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                      Area Code
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                      <input
                        type="text"
                        maxLength={3}
                        value={areaCode}
                        onChange={(e) =>
                          setAreaCode(e.target.value.replace(/\D/g, ''))
                        }
                        className="w-full sm:flex-1 px-4 md:px-5 py-3 md:py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl md:rounded-2xl focus:border-blue-500 outline-none dark:text-white font-black text-lg md:text-xl tracking-widest placeholder:text-slate-300 text-center sm:text-left"
                        placeholder="e.g. 212"
                      />
                      <button
                        onClick={handleSearchNumbers}
                        disabled={searchingNumbers || areaCode.length < 3}
                        className="w-full sm:w-auto px-6 md:px-8 py-3 md:py-4 bg-blue-600 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 flex items-center gap-2 md:gap-3 justify-center whitespace-nowrap"
                      >
                        {searchingNumbers ? (
                          <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" />
                        ) : (
                          <Search className="w-4 h-4 md:w-5 md:h-5" />
                        )}
                        <span>Search</span>
                      </button>
                    </div>
                    {searchError && (
                      <p className="text-[10px] font-black uppercase text-red-500 mt-2 ml-1">
                        {searchError}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 md:space-y-6">
                  <div className="flex items-center justify-between mb-2 md:mb-4">
                    <h3 className="text-[10px] md:text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em]">
                      Available Numbers
                    </h3>
                    <button
                      onClick={() => {
                        setAvailableNumbers([])
                        setAreaCode('')
                      }}
                      className="text-[9px] md:text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest hover:underline"
                    >
                      New Search
                    </button>
                  </div>
                  <div className="grid gap-3 max-h-[400px] overflow-y-auto p-1">
                    {availableNumbers.map((num: any) => (
                      <div
                        key={num.phoneNumber}
                        onClick={() => handleSelectNumber(num.phoneNumber)}
                        className={`
                            p-4 md:p-5 rounded-xl md:rounded-2xl border-2 transition-all cursor-pointer group flex items-center justify-between gap-3
                            ${
                              formData.twilioPhoneNumber === num.phoneNumber
                                ? 'border-blue-600 bg-blue-600 text-white shadow-xl shadow-blue-600/20'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600/30 active:scale-[0.98]'
                            }
                          `}
                      >
                        <span
                          className={`text-base md:text-lg lg:text-xl font-black tracking-wider md:tracking-widest break-all ${formData.twilioPhoneNumber === num.phoneNumber ? 'text-white' : 'text-slate-950 dark:text-white'}`}
                        >
                          {num.phoneNumber}
                        </span>
                        <div
                          className={`w-5 h-5 md:w-6 md:h-6 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0 ${formData.twilioPhoneNumber === num.phoneNumber ? 'border-white bg-white text-blue-600' : 'border-slate-200 dark:border-slate-700'}`}
                        >
                          {formData.twilioPhoneNumber === num.phoneNumber && (
                            <Check className="w-3 h-3 md:w-4 md:h-4" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-4 mt-12 pt-8 border-t border-slate-100 dark:border-slate-800">
          {currentStep > 1 && (
            <button
              onClick={() => setCurrentStep(currentStep - 1)}
              className="w-full sm:w-auto px-6 py-4 sm:px-10 sm:py-5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-[2rem] font-black text-xs uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>
          )}
          <button
            onClick={currentStep === steps.length ? handleSubmit : nextStep}
            disabled={loading}
            className="ml-auto w-full sm:w-auto px-6 py-4 sm:px-10 sm:py-5 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3 whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving...
              </>
            ) : currentStep === steps.length ? (
              <>
                Create Account
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                Next Step
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {/* Improved Step Legend in Footer */}
        <p className="text-center text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600 mt-10">
          &copy; 2026 KEHi AI Intelligence Systems • Step {currentStep} of{' '}
          {steps.length}
        </p>

        {/* Login Link */}
        <div className="mt-8 text-center">
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
            Already have an account?{' '}
            <Link
              href="/login"
              className="text-blue-600 dark:text-blue-400 font-black hover:underline underline-offset-4 decoration-2"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
