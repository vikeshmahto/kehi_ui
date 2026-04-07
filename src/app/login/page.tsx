'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react'
import { authService } from '@/lib/api'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useToast } from '@/components/ui/ToastProvider'

import { Suspense } from 'react'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { showToast } = useToast()
  const isExpired = searchParams.get('expired') === 'true'
  const isResetSuccess = searchParams.get('reset') === 'success'
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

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
        return
      }
    }

    if (isExpired) {
      setError(
        'Session expired due to 30 minutes of inactivity (HIPAA compliance). Please log in again.'
      )
      showToast(
        'Your session has expired for security. Please log in again.',
        'warning',
        6000
      )
    }

    if (isResetSuccess) {
      setSuccess(
        'Password reset successful! You can now log in with your new password.'
      )
    }
  }, [isExpired, isResetSuccess, router])

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const response = await authService.login({
        email: formData.email,
        password: formData.password,
      })

      if (typeof window !== 'undefined') {
        localStorage.clear()
      }

      if (typeof window !== 'undefined' && response.token) {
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
          document.cookie = `user_role=${response.role}; path=/; max-age=86400`
          document.cookie = `auth_token=${response.token}; path=/; max-age=86400`
        }

        if (response.user) {
          localStorage.setItem('user_info', JSON.stringify(response.user))
        }

        // ── Post-Reset Guard ──────────────────────────────────────────────────
        // If the business was master-reset, setup_required is TRUE in the DB.
        // Route to profile setup before allowing dashboard access.
        if (normalizedBusiness.setup_required === true) {
          localStorage.setItem('post_reset', 'true')
          router.push('/dashboard/profile')
          return
        }

        if (response.role === 'owner') {
          router.push('/dashboard/owner-page/')
        } else {
          router.push('/dashboard')
        }
      } else {
        throw new Error('No token received from server')
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        'Login failed. Please check your credentials.'

      // Check for deleted account (recoverable)
      const errorCode = err.response?.data?.errorCode
      if (errorCode === 'ACCOUNT_DELETED_RECOVERABLE') {
        // Clear any stale tokens before redirecting
        localStorage.clear()
        sessionStorage.clear()

        // Redirect to recovery page with email pre-filled
        router.push(
          `/account-recovery?email=${encodeURIComponent(formData.email)}`
        )
        return
      }

      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 pt-0 pb-8 sm:pb-12 relative overflow-hidden transition-colors duration-300">
      {/* Theme Toggle */}
      <div className="absolute top-4 sm:top-6 right-4 sm:right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Back to Home */}
      <Link
        href="/"
        className="absolute top-4 sm:top-6 left-4 sm:left-6 z-50 text-slate-400 dark:text-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
      </Link>

      {/* Decorative Circles */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full animate-pulse -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full animate-pulse -z-10" />

      <div className="w-full max-w-md relative">
        {/* Logo/Branding */}
        <div className="text-center mt-5 mb-1 sm:mb-2">
          <div className="inline-flex items-center justify-center w-full h-16 sm:h-12 hover:scale-105 transition-transform duration-500">
            <img
              src="/logo kehi.png"
              alt="KEHi Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-white mb-2 uppercase tracking-tight">
            {' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
              Secretary
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium italic">
            Autonomous Intelligence Gateway
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl p-6 sm:p-10 border border-slate-200/50 dark:border-slate-800 relative">
          <h2 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white mb-6 sm:mb-8 text-center uppercase tracking-tight">
            Authentication Required
          </h2>

          {success && (
            <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-4 mb-8 animate-in fade-in slide-in-from-top-2 flex flex-col items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-blue-500 mb-1" />
              <p className="text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-wide text-center">
                {success}
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-4 mb-8 animate-in fade-in slide-in-from-top-2">
              <p className="text-red-600 dark:text-red-400 text-[10px] font-black uppercase tracking-wide text-center">
                {error}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1"
              >
                <Mail className="w-3 h-3 text-blue-500" />
                Email
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                placeholder="identity@nexus.com"
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label
                htmlFor="password"
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1"
              >
                <Lock className="w-3 h-3 text-blue-500" />
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Forgot Password Link */}
            <div className="flex justify-end -mt-2">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl font-black text-base sm:text-lg shadow-xl shadow-blue-500/10 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2 sm:gap-3 uppercase tracking-widest"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" />
                  <span className="text-sm sm:text-base">Processing...</span>
                </>
              ) : (
                <span className="text-sm sm:text-base">Initialize Session</span>
              )}
            </button>
          </form>

          {/* Sign Up Link */}
          <div className="mt-10 pt-8 border-t border-slate-100 dark:border-slate-800 text-center">
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-4">
              New to the ecosystem?
            </p>
            <Link
              href="/signup"
              className="inline-block w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl font-black text-sm sm:text-base shadow-xl shadow-blue-500/20 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all uppercase tracking-widest"
            >
              Create Business Account
            </Link>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 dark:text-slate-600 mt-6 sm:mt-10 px-4">
          &copy; 2026 KEHi AI Intelligence Systems
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
