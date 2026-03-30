'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Lock,
  CheckCircle,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react'
import { authService } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import { ThemeToggle } from '@/components/ThemeToggle'

function VerifyRecoveryContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { showToast } = useToast()

  const [token, setToken] = useState('')
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tokenValid, setTokenValid] = useState(true)

  useEffect(() => {
    // Get token from URL
    const tokenParam = searchParams.get('token')
    if (!tokenParam) {
      setTokenValid(false)
      showToast('Invalid recovery link', 'error')
    } else {
      setToken(tokenParam)
    }
  }, [searchParams, showToast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.newPassword || !formData.confirmPassword) {
      showToast('Please enter both password fields', 'error')
      return
    }

    if (formData.newPassword.length < 6) {
      showToast('Password must be at least 6 characters', 'error')
      return
    }

    if (formData.newPassword !== formData.confirmPassword) {
      showToast('Passwords do not match', 'error')
      return
    }

    setLoading(true)
    try {
      console.log('[Recovery] Starting account recovery with token')
      const result = await authService.verifyRecovery(
        token,
        formData.newPassword
      )
      console.log('[Recovery] Backend response received:', {
        hasToken: !!result.token,
        hasUser: !!result.user,
      })

      // Clear any existing session
      if (typeof window !== 'undefined') {
        console.log('[Recovery] Clearing old session data')
        localStorage.clear()
        sessionStorage.clear()
      }

      // Store new auth data
      if (typeof window !== 'undefined' && result.token) {
        console.log('[Recovery] Setting new token and user data')
        localStorage.setItem('auth_token', result.token)

        // Store business info (same as login flow)
        if (result.business) {
          const business = result.business as any
          const normalizedBusiness = {
            ...business,
            id: business.id || business._id || business.business_id || '',
            name: business.name || business.business_name || 'System',
            email: business.email || result.user?.email || '',
          }
          localStorage.setItem(
            'business_info',
            JSON.stringify(normalizedBusiness)
          )
          console.log(
            '[Recovery] Business info stored:',
            normalizedBusiness.name
          )
        }

        if (result.user) {
          localStorage.setItem('user_info', JSON.stringify(result.user))
          if (result.user.role) {
            localStorage.setItem('user_role', result.user.role)
            document.cookie = `user_role=${result.user.role}; path=/; max-age=86400`
            document.cookie = `auth_token=${result.token}; path=/; max-age=86400`
          }
        }

        // Verify token was stored
        const storedToken = localStorage.getItem('auth_token')
        console.log(
          '[Recovery] Token stored successfully:',
          storedToken?.substring(0, 20) + '...'
        )
      }

      showToast('Account recovered successfully! Redirecting...', 'success')

      // Force full page reload to ensure new token is used
      // Redirect based on role, similar to login flow
      setTimeout(() => {
        console.log('[Recovery] Redirecting to dashboard now')
        const dashboardUrl =
          result.role === 'owner' ? '/dashboard/owner-page/' : '/dashboard'
        window.location.href = dashboardUrl
      }, 1500)
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Failed to recover account'
      showToast(errorMsg, 'error')

      // If token is invalid or expired, show error state
      if (
        errorMsg.includes('Invalid') ||
        errorMsg.includes('expired') ||
        errorMsg.includes('Expired')
      ) {
        setTokenValid(false)
      }
    } finally {
      setLoading(false)
    }
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 pt-0 pb-8 sm:pb-12 relative overflow-hidden transition-colors duration-300">
        <div className="absolute top-4 sm:top-6 right-4 sm:right-6 z-50">
          <ThemeToggle />
        </div>

        <div className="absolute top-[-5%] left-[-5%] w-[30%] h-[30%] bg-red-500/5 blur-[100px] rounded-full -z-10" />

        <div className="w-full max-w-md">
          <div className="bg-white dark:bg-slate-900/40 dark:backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 relative text-center">
            <div className="inline-block p-4 bg-red-500/10 dark:bg-red-500/20 rounded-3xl mb-4">
              <AlertCircle className="w-12 h-12 text-red-600 dark:text-red-400" />
            </div>
            <h1 className="text-3xl font-black text-slate-950 dark:text-white mb-3 uppercase tracking-tight">
              Invalid Link
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6 leading-relaxed">
              This recovery link is invalid or has expired. Recovery links are
              only valid for 24 hours.
            </p>
            <Link
              href="/account-recovery"
              className="inline-flex items-center gap-2 px-6 py-3 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all"
            >
              Request New Link
            </Link>
          </div>
        </div>
      </div>
    )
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
      <div className="absolute top-[-5%] left-[-5%] w-[30%] h-[30%] bg-emerald-500/5 blur-[100px] rounded-full -z-10" />
      <div className="absolute bottom-[-5%] right-[-5%] w-[30%] h-[30%] bg-blue-500/5 blur-[100px] rounded-full -z-10" />

      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-slate-900/40 dark:backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 md:p-12 border border-slate-200 dark:border-slate-800 relative">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-block p-4 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-3xl mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-3xl font-black text-slate-950 dark:text-white mb-3 uppercase tracking-tight">
              Set New Password
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
              Create a new password to complete account recovery
            </p>
          </div>

          {/* Info Banner */}
          <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/30 rounded-2xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-blue-900 dark:text-blue-200 font-medium">
                After recovery, you'll be logged in automatically and can access
                all your previous data.
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.newPassword}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                  placeholder="Min 6 characters"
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

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  className={`w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-800/50 border rounded-2xl focus:ring-4 outline-none transition-all dark:text-white font-medium ${
                    formData.confirmPassword &&
                    formData.newPassword !== formData.confirmPassword
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10'
                      : 'border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:ring-emerald-500/10'
                  }`}
                  placeholder="Confirm password"
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  disabled={loading}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {formData.confirmPassword &&
                formData.newPassword !== formData.confirmPassword && (
                  <p className="text-xs text-red-500 font-bold ml-1 mt-1">
                    Passwords do not match
                  </p>
                )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-6 py-4 bg-emerald-600 text-white rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Recovering Account...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Recover My Account
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600 mt-8">
          &copy; 2026 KEHi AI Intelligence Systems
        </p>
      </div>
    </div>
  )
}

export default function VerifyRecoveryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <VerifyRecoveryContent />
    </Suspense>
  )
}
