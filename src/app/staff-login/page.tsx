'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Briefcase,
  Mail,
  Lock,
  Loader2,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldAlert,
} from 'lucide-react'
import { apiClient } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import { ThemeToggle } from '@/components/ThemeToggle'
import Link from 'next/link'

import { Suspense } from 'react'

// Force dynamic rendering for this page (required for useSearchParams in Next.js 15)
export const dynamic = 'force-dynamic'

function StaffLoginForm() {
  const searchParams = useSearchParams()
  const isExpired = searchParams.get('expired') === 'true'
  const isResetSuccess = searchParams.get('reset') === 'success'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const { showToast } = useToast()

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
      showToast(
        'Session expired due to 30 minutes of inactivity (HIPAA compliance). Please log in again.',
        'error'
      )
      showToast(
        'Your session has expired for security. Please log in again.',
        'warning',
        6000
      )
    }

    if (isResetSuccess) {
      showToast(
        'Password reset successful! You can now log in with your new password.',
        'success'
      )
    }
  }, [isExpired, isResetSuccess, showToast, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await apiClient.post('/staff/login', { email, password })

      // Store auth token and user info
      localStorage.setItem('auth_token', response.data.token)
      localStorage.setItem(
        'business_info',
        JSON.stringify(response.data.business)
      )
      localStorage.setItem('user_role', 'staff')
      localStorage.setItem('user_info', JSON.stringify(response.data.user))

      showToast('Welcome back!', 'success')
      router.push('/dashboard')
    } catch (err: any) {
      showToast(
        err.response?.data?.error ||
          'Login failed. Please check your credentials.',
        'error'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden transition-colors duration-300">
      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Back to Home */}
      <Link
        href="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Return to Nexus
      </Link>

      {/* Decorative Circles */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full animate-pulse -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full animate-pulse -z-10" />

      <div className="w-full max-w-md relative">
        {/* Logo/Branding */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-gradient-to-br from-blue-600 to-purple-600 mb-6 shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-500">
            <Briefcase className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black text-slate-950 dark:text-white mb-2 uppercase tracking-tight">
            Staff{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
              Access
            </span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">
            Team Member Authentication Portal
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-10 border border-slate-200/50 dark:border-slate-800 relative">
          <h2 className="text-2xl font-black text-slate-950 dark:text-white mb-8 text-center uppercase tracking-tight">
            Staff Authentication
          </h2>

          <form onSubmit={handleLogin} className="space-y-6">
            {/* Email */}
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1"
              >
                <Mail className="w-3 h-3 text-blue-500" />
                Staff Email
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                placeholder="staff@company.com"
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label
                htmlFor="password"
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 ml-1"
              >
                <Lock className="w-3 h-3 text-blue-500" />
                Access Credentials
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400 font-medium"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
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
                href="/staff-forgot-password"
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl font-black text-lg shadow-xl shadow-blue-500/10 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-3 uppercase tracking-widest"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Authenticating...
                </>
              ) : (
                'Authorize Access'
              )}
            </button>
          </form>

          {/* Help Text */}
          <div className="mt-10 pt-8 border-t border-slate-100 dark:border-slate-800 text-center">
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
              First time logging in?{' '}
              <a
                href="/staff/accept-invite"
                className="text-blue-600 dark:text-blue-400 font-black hover:underline underline-offset-4 decoration-2"
              >
                Activate Account
              </a>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
            Not a staff member?{' '}
            <Link
              href="/login"
              className="text-blue-600 dark:text-blue-400 font-black hover:underline underline-offset-4 decoration-2"
            >
              Agent/Owner Login
            </Link>
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600 mt-10">
          &copy; 2026 KEHi AI Intelligence Systems
        </p>
      </div>
    </div>
  )
}

export default function StaffLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      }
    >
      <StaffLoginForm />
    </Suspense>
  )
}
