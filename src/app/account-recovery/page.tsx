'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Mail,
  Lock,
  RefreshCcw,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
  Shield,
} from 'lucide-react'
import { authService } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import { ThemeToggle } from '@/components/ThemeToggle'

type Step = 'credentials' | 'otp' | 'success'

function AccountRecoveryContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { showToast } = useToast()

  const [step, setStep] = useState<Step>('credentials')
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [otpExpiresIn, setOtpExpiresIn] = useState(300) // 5 minutes
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(
    null
  )
  const [recoveredUser, setRecoveredUser] = useState<any>(null)

  const otpInputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    // Pre-fill email from query params if available
    const emailParam = searchParams.get('email')
    if (emailParam) {
      setFormData((prev) => ({ ...prev, email: emailParam }))
    }
  }, [searchParams])

  // Countdown timer for OTP expiration
  useEffect(() => {
    if (step === 'otp' && otpExpiresIn > 0) {
      const timer = setInterval(() => {
        setOtpExpiresIn((prev) => prev - 1)
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [step, otpExpiresIn])

  // Step 1: Send OTP
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.email || !formData.password) {
      showToast('Please enter both email and password', 'error')
      return
    }

    setLoading(true)
    try {
      const response = await authService.initiateRecoveryOtp(
        formData.email,
        formData.password
      )
      setOtpExpiresIn(response.expiresIn)
      setStep('otp')
      showToast('Verification code sent!', 'success')
      setTimeout(() => otpInputs.current[0]?.focus(), 100)
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Failed to send verification code'
      showToast(errorMsg, 'error')
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Verify OTP and Recover Account
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()

    const otpCode = otp.join('')
    if (otpCode.length !== 6) {
      showToast('Please enter all 6 digits', 'error')
      return
    }

    setLoading(true)
    try {
      const response = await authService.verifyRecoveryOtp(
        formData.email,
        otpCode
      )

      // Store auth data
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', response.token)
        if (response.business?.id) {
          localStorage.setItem('active_business_id', response.business.id)
        }
      }

      setRecoveredUser(response.user)
      setStep('success')
      showToast('Account recovered successfully!', 'success')

      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push('/dashboard')
      }, 2000)
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Invalid verification code'
      showToast(errorMsg, 'error')

      if (error.response?.data?.attemptsRemaining !== undefined) {
        setAttemptsRemaining(error.response.data.attemptsRemaining)
      }
    } finally {
      setLoading(false)
    }
  }

  // Handle OTP input
  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      // Handle paste
      const pastedData = value.slice(0, 6).split('')
      const newOtp = [...otp]
      pastedData.forEach((char, i) => {
        if (index + i < 6) {
          newOtp[index + i] = char
        }
      })
      setOtp(newOtp)
      const nextIndex = Math.min(index + pastedData.length, 5)
      otpInputs.current[nextIndex]?.focus()
      return
    }

    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)

    // Auto-focus next input
    if (value && index < 5) {
      otpInputs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputs.current[index - 1]?.focus()
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 pt-0 pb-8 sm:pb-12 relative overflow-hidden transition-colors duration-300">
      {/* Theme Toggle */}
      <div className="absolute top-4 sm:top-6 right-4 sm:right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Back to Login */}
      <Link
        href="/login"
        className="absolute top-4 sm:top-6 left-4 sm:left-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back
      </Link>

      {/* Decorative Elements */}
      <div className="absolute top-[-5%] left-[-5%] w-[30%] h-[30%] bg-blue-500/5 blur-[100px] rounded-full -z-10" />
      <div className="absolute bottom-[-5%] right-[-5%] w-[30%] h-[30%] bg-purple-500/5 blur-[100px] rounded-full -z-10" />

      <div className="w-full max-w-md">
        {step === 'credentials' && (
          <div className="bg-white dark:bg-slate-900/40 dark:backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 relative">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="inline-block p-4 bg-blue-500/10 dark:bg-blue-500/20 rounded-3xl mb-4">
                <RefreshCcw className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h1 className="text-3xl font-black text-slate-950 dark:text-white mb-3 uppercase tracking-tight">
                Recover Account
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                Your account is scheduled for deletion. Verify your identity to
                recover it.
              </p>
            </div>

            {/* Info Banner */}
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded-2xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 dark:text-amber-200 font-medium">
                  You can recover your account by entering your credentials.
                  We'll send a verification code to your email.
                </p>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    className="w-full pl-12 pr-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                    placeholder="your@email.com"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                    placeholder="Enter your password"
                    disabled={loading}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    disabled={loading}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-4 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Sending Code...
                  </>
                ) : (
                  <>
                    <Shield className="w-5 h-5" />
                    Send Verification Code
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {step === 'otp' && (
          <div className="bg-white dark:bg-slate-900/40 dark:backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 relative">
            <div className="text-center mb-8">
              <div className="inline-block p-4 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-3xl mb-4">
                <Shield className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h1 className="text-3xl font-black text-slate-950 dark:text-white mb-3 uppercase tracking-tight">
                Enter Verification Code
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-2">
                We sent a 6-digit code to <strong>{formData.email}</strong>
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-mono font-semibold">
                Expires in: {formatTime(otpExpiresIn)}
              </p>
            </div>

            {attemptsRemaining !== null && attemptsRemaining <= 2 && (
              <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-2xl p-4 mb-6">
                <p className="text-xs text-red-900 dark:text-red-200 font-medium text-center">
                  ⚠️ {attemptsRemaining}{' '}
                  {attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining
                </p>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 mb-3 text-center">
                  Verification Code
                </label>
                <div className="flex justify-center gap-2">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpInputs.current[index] = el
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) =>
                        handleOtpChange(
                          index,
                          e.target.value.replace(/[^0-9]/g, '')
                        )
                      }
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className="w-12 h-14 text-center text-2xl font-bold border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white transition-all"
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.join('').length !== 6}
                className="w-full px-6 py-4 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Recovering Account...
                  </>
                ) : (
                  'Verify & Recover'
                )}
              </button>

              <div className="text-center space-x-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials')
                    setOtp(['', '', '', '', '', ''])
                    setAttemptsRemaining(null)
                  }}
                  className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium"
                >
                  Change Email
                </button>
                <span className="text-slate-400">•</span>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading}
                  className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium disabled:opacity-50"
                >
                  Resend Code
                </button>
              </div>
            </form>
          </div>
        )}

        {step === 'success' && (
          <div className="bg-white dark:bg-slate-900/40 dark:backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 relative text-center">
            <div className="inline-block p-4 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-3xl mb-4">
              <CheckCircle className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-3xl font-black text-slate-950 dark:text-white mb-3 uppercase tracking-tight">
              Account Recovered!
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6 leading-relaxed">
              Welcome back{recoveredUser?.name ? `, ${recoveredUser.name}` : ''}
              ! Your account has been successfully recovered.
            </p>
            <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 rounded-2xl p-4 mb-6">
              <p className="text-xs text-emerald-900 dark:text-emerald-200 font-medium">
                Redirecting you to the dashboard...
              </p>
            </div>
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto" />
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600 mt-8">
          &copy; 2026 KEHi AI Intelligence Systems
        </p>
      </div>
    </div>
  )
}

export default function AccountRecoveryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <AccountRecoveryContent />
    </Suspense>
  )
}
